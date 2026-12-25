import { metadata, optional, row, select, string, valid } from "./archive.ts";
import { type Conversation, fence, type Message } from "./conversation.ts";
function body(value: unknown) {
  const content = row(value);
  const missing = "[unsupported content]";
  const parts = content.parts ?? [content.text];
  valid(Array.isArray(parts));
  const text = parts.map((p) => {
    if (typeof p === "string") return p;
    if (
      p && typeof p === "object" && !Array.isArray(p) &&
      typeof row(p).text === "string"
    ) {
      return string(row(p).text);
    }
    return missing;
  }).join("\n");
  return content.content_type === "code" ? fence(text) : text;
}
function message(node: Record<string, unknown>): Message {
  if (node.message === null) return { speaker: "Structure", body: "" };
  const m = row(node.message);
  const author = row(m.author);
  const role = string(author.role);
  const label = role === "user"
    ? "User"
    : role === "assistant"
    ? "ChatGPT"
    : role;
  const speaker = author.name
    ? label + " (" + string(author.name) + ")"
    : label;
  return { ...metadata(m), speaker, body: body(m.content) };
}
function identity(c: Record<string, unknown>) {
  return optional(c.conversation_id ?? c.id);
}
export function chatgpt(data: unknown, id?: string): Conversation {
  const c = select(Array.isArray(data) ? data : [data], id, identity);
  const nodes = new Map(
    Object.entries(row(c.mapping)).map(([k, v]) => [k, row(v)]),
  );
  const pending = Array.from(nodes.keys()).filter((k) =>
    nodes.get(k)?.parent == null
  ).reverse();
  const messages: Message[] = [];
  const seen = new Set<string>();
  while (pending.length) {
    const key = pending.pop()!;
    const n = nodes.get(key);
    valid(n && !seen.has(key) && Array.isArray(n.children));
    seen.add(key);
    messages.push({ ...message(n), node: key, parent: optional(n.parent) });
    for (const child of n.children.toReversed()) {
      valid(nodes.get(string(child))?.parent === key);
      pending.push(child);
    }
  }
  valid(seen.size && seen.size === nodes.size);
  return {
    ...metadata(c),
    provider: "ChatGPT",
    title: optional(c.title),
    id: identity(c),
    current: optional(c.current_node),
    messages,
  };
}
