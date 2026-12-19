import { isBand } from "./adventure";
import { configKey } from "./cable";
import { modes, isBall } from "./catalog";
import { weight, type Data, type Log, type Session } from "./schema";
export const round = (n: number) => +n.toFixed(2);
export const distance = (l: Log) =>
  Number(l.values["ft per trip"] || 0) * Number(l.values.trips || 0);
export const load = (l: Log) =>
  Number(
    l.values["stack selection"] ||
      l.values["added plates lb"] ||
      l.values["lb per implement"] ||
      weight(l.values),
  );
export function external(l: Log) {
  if (isBand(l.exercise)) return null;
  const v = l.values;
  if (isBall(l.exercise) && !v.lb && !v["lb per implement"]) return null;
  if (l.mode === 4 && l.actual) return l.actual.lb;
  if (l.mode === undefined || l.mode === 4 || l.mode === 7) return null;
  if (l.mode === 5 || l.mode === 8) return 0;
  if (l.mode === 3 && v["added plates lb"] !== undefined)
    return v["empty sled lb"] ? load(l) + Number(v["empty sled lb"]) : null;
  return load(l) * (l.implements ?? 1);
}
export const description = (l: Log) => {
  if (l.stacks)
    return [l.stacks.first, l.stacks.second]
      .filter(Boolean)
      .map(
        (x) =>
          "Pin " +
          x!.pin +
          " · " +
          x!.selected +
          " lb stack · ≈ " +
          x!.approximate +
          " lb",
      )
      .join(" / ");
  if (l.mode === undefined) return "Legacy · resistance unspecified";
  const v = l.values,
    total = external(l);
  return [
    modes[l.mode],
    isBall(l.exercise) && total === null ? "Ball weight unknown" : "",
    total !== null && total > 0
      ? round(total) +
        " lb " +
        (l.mode === 3 && !v["empty sled lb"] ? "added" : "combined")
      : "",
    l.mode === 3 && !v["empty sled lb"] ? "Base resistance unknown" : "",
    l.mode === 4 && !l.actual
      ? "Selection only · effective resistance unknown"
      : "",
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
    +v.RPE > 7 ||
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

// Compare like-for-like efforts, never inferred machine loads or legacy entries.
export function progressNote(d: Data, l: Log) {
  const v = l.values;
  if (
    l.mode === undefined ||
    v.technique === "Needs practice" ||
    (v.RIR && +v.RIR < 3) ||
    (v.RPE && +v.RPE > 7)
  )
    return "";
  const last = [...(l.method === 6 ? d.cardio : d.sets)]
    .reverse()
    .find(
      (p) =>
        p.session !== l.session &&
        p.exercise === l.exercise &&
        p.gym === l.gym &&
        p.gear === l.gear &&
        JSON.stringify(configKey(p)) === JSON.stringify(configKey(l)) &&
        p.method === l.method &&
        p.mode === l.mode &&
        p.implements === l.implements &&
        p.values.side === v.side,
    );
  if (!last) return "";
  if (
    v.technique === "Controlled" &&
    last.values.technique === "Needs practice"
  )
    return "Improved control recorded.";
  if (distance(l) > distance(last))
    return "Longer route than your previous effort.";
  const duration = (x: Log) =>
    Number(x.values["duration sec"] || 0) + Number(x.values.min || 0) * 60;
  if (v.RPE && duration(l) > duration(last))
    return "Longer duration at a comfortable effort.";
  if (
    v.technique === "Controlled" &&
    v.RIR &&
    load(l) === load(last) &&
    +v.reps > +last.values.reps
  )
    return "More controlled reps at the same load.";
  return "";
}
