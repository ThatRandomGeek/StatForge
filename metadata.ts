import type { Data } from "./schema";
// Sidecar change tracking keeps legacy record payloads byte-for-byte exportable.
let prior = new Map<string, string>();
export function stamp(d: Data, reset = false) {
  const now = Date.now(),
    next = new Map<string, string>();
  if (reset) prior = new Map();
  const track = (key: string, value: unknown) => {
    const hash = JSON.stringify(value);
    const old = d.metadata[key];
    next.set(key, hash);
    if (!old || old.deleted || (prior.has(key) && prior.get(key) !== hash))
      d.metadata[key] = {
        createdAt: old?.createdAt ?? now,
        updatedAt: now,
        status: "local",
      };
  };
  const { metadata, ...state } = d;
  const settings: Record<string, unknown> = {};
  for (const [table, rows] of Object.entries(state)) {
    if (Array.isArray(rows)) {
      for (const r of rows) {
        if (typeof r === "string") {
          settings[table] = rows;
          continue;
        }
        if ("recoveries" in r)
          for (const record of r.recoveries ?? [])
            track("recoveries/" + record.id, record);
        track(table + "/" + r.id, r);
        if ("items" in r) for (const i of r.items) track("items/" + i.id, i);
        if ("circuit" in r && typeof r.circuit === "object") {
          track("circuits/" + r.circuit.id, r.circuit);
          for (const id of r.circuit.roundIds ?? [])
            track("rounds/" + id, { id, circuit: r.circuit.id });
        }
        if ("interval" in r && r.interval) track("intervals/" + r.interval, r);
      }
    } else settings[table] = rows;
  }
  track("settings/local", settings);
  for (const key of prior.keys())
    if (!next.has(key) && metadata[key])
      metadata[key] = {
        ...metadata[key],
        deleted: true,
        updatedAt: now,
        status: "local",
      };
  prior = next;
}
