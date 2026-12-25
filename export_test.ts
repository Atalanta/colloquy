import assert from "node:assert/strict";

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
