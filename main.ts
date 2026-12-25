import { parseArgs } from "cli";
import { markdown } from "./conversation.ts";

async function main() {
  const usage = "usage: colloquy <share-url> [--headed] [--html] [-o FILE]";
  const args = parseArgs(Deno.args, {
    string: ["o"],
    boolean: ["headed", "html"],
    collect: ["o"],
    unknown(arg) {
      if (!arg.startsWith("-")) return true;
      throw new Error(usage);
    },
  });
  const { o } = args;
  if (
    args._.length !== 1 || typeof args._[0] !== "string" || o.length > 1 ||
    o.includes("")
  ) throw new Error(usage);
  const { share } = await import("./share.ts");
  const result = await share(
    args._[0],
    args.headed,
    args.html,
    Deno.env.get("CHROMIUM_PATH"),
  );
  const text = typeof result === "string" ? result : markdown(result);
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
