type Row = Record<string, unknown>;
export function valid(ok: unknown): asserts ok {
  if (!ok) throw new Error("Unsupported export");
}
export function row(value: unknown): Row {
  valid(value && typeof value === "object" && !Array.isArray(value));
  return value as Row;
}
export function string(value: unknown) {
  valid(typeof value === "string");
  return value;
}
export function optional(value: unknown) {
  if (value == null) return undefined;
  valid(typeof value === "string" || Number.isSafeInteger(value));
  return String(value);
}
function time(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (value && typeof value === "object") {
    const date = row(value).$date;
    if (date && typeof date === "object") return string(row(date).$numberLong);
    valid(date != null);
    return optional(date);
  }
  return optional(value);
}
export function metadata(r: Row) {
  return {
    id: optional(r.id),
    url: optional(r.url ?? r.source_url ?? r.sourceUrl),
    created: time(r.create_time ?? r.createTime ?? r.createdAt),
    updated: time(r.update_time ?? r.updateTime ?? r.updatedAt),
  };
}
export function select(
  items: unknown,
  id: string | undefined,
  key: (r: Row) => string | undefined,
) {
  valid(Array.isArray(items));
  const matches = items.map(row).filter((r) =>
    id === undefined || key(r) === id
  );
  if (!matches.length) throw new Error("Conversation not found");
  if (matches.length !== 1) throw new Error("Specify a unique --id");
  return matches[0];
}
