import { metadata, optional, row, select, string, valid } from "./archive.ts";
import type { Conversation } from "./conversation.ts";
function identity(c: Record<string, unknown>) {
  return optional(c.conversationId ?? c.id);
}
export function grok(data: unknown, id?: string): Conversation {
  const item = select(
    row(data).conversations,
    id,
    (r) => identity(row(r.conversation)),
  );
  const c = row(item.conversation);
  valid(Array.isArray(item.responses));
  const messages = item.responses.map((entry) => {
    const r = row(row(entry).response);
    const sender = string(r.sender);
    const speaker = /^(human|user)$/i.test(sender)
      ? "User"
      : /^(assistant|grok)$/i.test(sender)
      ? "Grok"
      : sender;
    return {
      ...metadata(r),
      id: optional(r.responseId ?? r.id),
      parent: optional(r.parentResponseId ?? r.parentId),
      speaker,
      body: string(r.message),
    };
  });
  return {
    ...metadata(c),
    id: identity(c),
    provider: "Grok",
    title: optional(c.title),
    messages,
  };
}
