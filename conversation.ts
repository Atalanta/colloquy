type Metadata = {
  id?: string;
  url?: string;
  created?: string;
  updated?: string;
};
export type Message = Metadata & {
  speaker: string;
  node?: string;
  parent?: string;
  body: string;
};
export type Conversation = Metadata & {
  title?: string;
  provider: string;
  current?: string;
  messages: Message[];
};

function fields(record: Metadata) {
  return {
    ID: record.id,
    URL: record.url,
    Created: record.created,
    Updated: record.updated,
  };
}
function line(values: Record<string, string | undefined>) {
  return Object.entries(values).filter(([, v]) => v !== undefined).map((
    [k, v],
  ) => k + "=" + v).join(" | ");
}
export function markdown(c: Conversation) {
  const sections = [
    "# " + (c.title || c.provider),
    line({ Provider: c.provider, ...fields(c), Current: c.current }),
  ];
  for (const m of c.messages) {
    sections.push(
      "## " + m.speaker,
      line({ ...fields(m), Node: m.node, Parent: m.parent }),
      m.body,
    );
  }
  return sections.filter(Boolean).join("\n\n");
}
export function fence(code: string) {
  const delimiter = (code.match(/`{3,}/g) ?? []).reduce(
    (d, s) => s.length >= d.length ? s + "`" : d,
    "```",
  );
  return delimiter + "\n" + code + (code.endsWith("\n") ? "" : "\n") +
    delimiter;
}
