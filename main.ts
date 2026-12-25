import { parseArgs } from "cli";
import { markdown } from "./conversation.ts";
import { chatgpt } from "./chatgpt.ts";
import { grok } from "./grok.ts";

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new Error("Invalid JSON", { cause });
  }
}
async function main() {
  const usage =
    "usage: colloquy (<share-url> [--headed] [--html] | (--grok FILE | --chatgpt FILE) [--id ID]) [-o FILE]";
  const args = parseArgs(Deno.args, {
    string: ["o", "id", "grok", "chatgpt"],
    boolean: ["headed", "html"],
    collect: ["id", "chatgpt", "grok", "o"],
    unknown(arg) {
      if (!arg.startsWith("-")) return true;
      throw new Error(usage);
    },
  });
  const { grok: g, chatgpt: c, id, o } = args;
  if (
    g.length + c.length + args._.length !== 1 || id.length > 1 ||
    o.length > 1 || [...g, ...c, ...id, ...o].includes("")
  ) throw new Error(usage);
  const path = g[0] ?? c[0];
  let text: string;
  if (path) {
    if (args.headed || args.html) throw new Error(usage);
    if (o.length) {
      const src = await Deno.stat(path);
      try {
        const dest = await Deno.stat(o[0]);
        if (src.ino !== null && src.ino === dest.ino && src.dev === dest.dev) {
          throw new Error("Output must differ from input");
        }
      } catch (e) {
        if (!(e instanceof Deno.errors.NotFound)) throw e;
      }
    }
    const provider = g.length ? grok : chatgpt;
    text = markdown(provider(parse(await Deno.readTextFile(path)), id[0]));
  } else {
    if (id.length || typeof args._[0] !== "string") throw new Error(usage);
    const { share } = await import("./share.ts");
    const result = await share(
      args._[0],
      args.headed,
      args.html,
      Deno.env.get("CHROMIUM_PATH"),
    );
    text = typeof result === "string" ? result : markdown(result);
  }
  if (o.length) await Deno.writeTextFile(o[0], text + "\n", { mode: 0o600 });
  else console.log(text);
}
if (import.meta.main) {
  try {
    await main();
  } catch (e) {
    console.error(e instanceof Error ? e.message : "Export failed");
    Deno.exitCode = 1;
  }
}
