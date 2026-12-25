import assert from "node:assert/strict";
import { grok } from "./grok.ts";
import { chatgpt } from "./chatgpt.ts";
import { fence } from "./conversation.ts";
const SHARE = new URL("./fixtures/share.html", import.meta.url).href;
async function run(...args: string[]) {
  const result = await new Deno.Command(Deno.execPath(), {
    args: ["run", "-A", "main.ts", ...args],
  }).output();
  const decoder = new TextDecoder();
  return {
    code: result.code,
    out: decoder.decode(result.stdout),
    err: decoder.decode(result.stderr),
  };
}
async function success(...args: string[]) {
  const r = await run(...args);
  assert.equal(r.code, 0, r.err);
  return r.out;
}
Deno.test("Grok scroll order, deduplication, math and raw HTML", async () => {
  const out = await success(SHARE);
  assert.deepEqual(out.match(/^## .+$/gm), ["## User", "## Grok"]);
  assert.match(out, /Hi \$x\$[\s\S]*Reply/);
  assert.doesNotMatch(out, /noise|duplicate/);
  assert.match(await success(SHARE, "--html"), /data-no-copy="">noise/);
});
Deno.test("share links, code, title and source", async () => {
  const out = await success(SHARE);
  for (
    const part of [
      "# Delta",
      "URL=" + SHARE,
      "```\nδ\n```",
      "[Doc](https://example.org/)",
    ]
  ) assert.ok(out.includes(part), out);
});
Deno.test("one ChatGPT tree matches sample on stdout and disk", async () => {
  const args = ["--chatgpt", "fixtures/chatgpt.json", "--id", "A"];
  const file = await Deno.makeTempFile();
  try {
    const out = await success(...args);
    assert.equal(out, await Deno.readTextFile("sample.md"));
    assert.equal(await success(...args, "-o", file), "");
    assert.deepEqual(await Deno.readFile(file), new TextEncoder().encode(out));
  } finally {
    await Deno.remove(file);
  }
});
Deno.test("private Grok", async () => {
  assert.equal(
    await success("--grok", "fixtures/grok.json"),
    "# Greeting\n\nProvider=Grok | ID=G\n\n## User\n\nID=p\n\nHi\n\n## Grok\n\nID=t | Parent=p\n\nHello\n",
  );
});
for (const flag of ["--chatgpt", "--grok"]) {
  Deno.test(
    flag + " rejects invalid or ambiguous input before writing",
    async () => {
      const src = await Deno.makeTempFile(), dest = await Deno.makeTempFile();
      try {
        await Deno.writeTextFile(dest, "keep");
        const item = flag === "--grok"
          ? { conversation: { id: "B" } }
          : { id: "B" };
        const json = (items: unknown[]) =>
          JSON.stringify(flag === "--grok" ? { conversations: items } : items);
        for (
          const [input, msg, ...args] of [
            ["{", "Invalid JSON"],
            ["{}", "Unsupported export"],
            [json([item]), "Conversation not found", "--id", "A"],
            [json([item, item]), "Specify a unique --id", "--id", "B"],
            [json([item, item]), "Specify a unique --id"],
          ]
        ) {
          await Deno.writeTextFile(src, input);
          const r = await run(flag, src, ...args, "-o", dest);
          assert.notEqual(r.code, 0);
          assert.equal(r.out, "");
          assert.ok(r.err.includes(msg), r.err);
          assert.equal(await Deno.readTextFile(dest), "keep");
        }
      } finally {
        await Deno.remove(src);
        await Deno.remove(dest);
      }
    },
  );
}

Deno.test("Grok extended JSON dates preserve exact milliseconds", () => {
  const c = grok({
    conversations: [{
      conversation: {
        createTime: { $date: { $numberLong: "1738000000000" } },
        updateTime: { $date: 1738000000001 },
      },
      responses: [{
        response: {
          sender: "human",
          message: "Hi",
          createTime: { $date: "2025-01-01" },
        },
      }],
    }],
  });
  assert.equal(c.created, "1738000000000");
  assert.equal(c.updated, "1738000000001");
  assert.equal(c.messages[0].created, "2025-01-01");
});
Deno.test("unknown array parts leave surrounding text intact", () => {
  const c = chatgpt({
    mapping: {
      q: {
        parent: null,
        children: [],
        message: {
          author: { role: "user" },
          content: { parts: ["first", ["x"], "last"] },
        },
      },
    },
  });
  assert.equal(c.messages[0].body, "first\n[unsupported content]\nlast");
});
Deno.test("share metadata and nested fence match local rendering", async () => {
  const out = await success(SHARE);
  for (
    const field of [
      "ID=thread",
      "ID=reply",
      "Parent=question",
      "Created=123",
      fence("```\ninner\n```"),
    ]
  ) assert.ok(out.includes(field), out);
});
