import { modes } from "./catalog";
import { weight, type Data, type Log, type Session } from "./schema";
export const round = (n: number) => +n.toFixed(2);
export const distance = (l: Log) =>
  Number(l.values["ft per trip"] || 0) * Number(l.values.trips || 0);
export const load = (l: Log) =>
  Number(
    l.values["added plates lb"] ||
      l.values["lb per implement"] ||
      weight(l.values),
  );
export function external(l: Log) {
  const v = l.values;
  if (l.mode === undefined || l.mode === 4 || l.mode === 7) return null;
  if (l.mode === 5 || l.mode === 8) return 0;
  if (l.mode === 3 && v["added plates lb"] !== undefined)
    return v["empty sled lb"] ? load(l) + Number(v["empty sled lb"]) : null;
  return load(l) * (l.implements ?? 1);
}
export const description = (l: Log) => {
  if (l.mode === undefined) return "Legacy · resistance unspecified";
  const v = l.values,
    total = external(l);
  return [
    modes[l.mode],
    total !== null && total > 0
      ? round(total) +
        " lb " +
        (l.mode === 3 && !v["empty sled lb"] ? "added" : "combined")
      : "",
    l.mode === 3 && !v["empty sled lb"] ? "Base resistance unknown" : "",
    l.mode === 4 ? "Selection only · effective resistance unknown" : "",
    distance(l)
      ? round(distance(l)) + " ft total" + (l.estimated ? " (estimated)" : "")
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
};
export function progression(l: Log, target: string) {
  const v = l.values,
    upper = Number(target.match(/\d+/g)?.at(-1));
  const reps = Number(v.reps || Math.min(+v["left reps"], +v["right reps"]));
  if (
    !upper ||
    !reps ||
    !v.RIR ||
    +v.RIR < 3 ||
    v.technique !== "Controlled" ||
    reps < upper ||
    !load(l) ||
    ![0, 1, 2, 3, 4, 6].includes(l.mode ?? -1)
  )
    return "";
  return "Upper target reached with control and reserve. A small increase is optional next time.";
}
export function functional(d: Data, sessions: Session[]) {
  const ids = new Set(sessions.map((s) => s.id)),
    sled = new Set<string>();
  let sledFt = 0,
    carryFt = 0,
    longest = 0,
    seconds = 0,
    plates: number | null = null,
    estimated = false;
  const exercises = new Map(d.exercises.map((e) => [e.id, e]));
  for (const l of d.sets) {
    if (!ids.has(l.session)) continue;
    const e = exercises.get(l.exercise)!,
      v = l.values;
    if (e.category === "Sled") {
      sled.add(l.session);
      sledFt += distance(l);
      estimated ||= !!l.estimated;
      if (v["added plates lb"])
        plates = Math.max(plates ?? 0, +v["added plates lb"]);
    }
    if (e.category === "Carry") {
      carryFt += distance(l);
      longest = Math.max(longest, distance(l));
    }
    if (l.method === 8)
      seconds += (+v["work sec"] + +v["recovery sec"]) * +v.cycles;
    else if (
      ["Sled", "Carry", "Conditioning"].includes(e.category ?? "") ||
      e.id === "19"
    )
      seconds += Number(v["duration sec"] || 0) + 60 * Number(v.min || 0);
  }
  return {
    sledFt: round(sledFt),
    estimated,
    sessions: sled.size,
    plates,
    carryFt: round(carryFt),
    longest: round(longest),
    minutes: round(seconds / 60),
    circuits: sessions.filter(
      (s) => s.circuit && s.circuit.completed >= s.circuit.target,
    ).length,
  };
}
