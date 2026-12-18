import { lateralHold } from "./bodyweight";
import type { Data, Entry, Log, Session } from "./schema";
import { tracking } from "./catalog";

export const logsFor = (d: Data, i: Entry) =>
  [...d.sets, ...d.cardio].filter((l) => l.item === i.id);
export function progress(d: Data, i: Entry, logs: Log[] = logsFor(d, i)) {
  const e = d.exercises.find((e) => e.id === i.exercise)!;
  const sides =
    e.id === "anti" ||
    (e.category === "Carry" && e.type === 2) ||
    !!(i.seconds && lateralHold(e.id));
  const count = Math.max(1, i.count);
  const split = i.seconds && lateralHold(e.id) ? i.sideTargets : undefined;
  const target = split
    ? split.left + split.right
    : sides && (i.perSide || i.seconds || e.id === "anti")
      ? count * 2
      : count;
  const left = logs.filter((l) => l.values.side === "Left").length;
  const right = logs.filter((l) => l.values.side === "Right").length;
  const both = sides && (target > 1 || !!split);
  // Side-specific work only earns credit toward that side's quota.
  // An odd combined target allows one effort on either side.
  const quota = Math.floor(target / 2);
  const credited = split
    ? Math.min(left, split.left) + Math.min(right, split.right)
    : both
      ? Math.min(left, quota) +
        Math.min(right, quota) +
        (target % 2 && Math.max(left, right) > quota ? 1 : 0)
      : Math.min(logs.length, target);
  const enough = credited >= target;
  const status = i.replaced
    ? "Substituted"
    : i.skip
      ? "Skipped"
      : enough
        ? "Completed"
        : logs.length
          ? "In progress"
          : "Not started";
  const unit = [1, 2, 3, 8].includes(tracking(e))
    ? "efforts"
    : e.type >= 3
      ? "sessions"
      : "sets";
  return {
    credited,
    status,
    done: status === "Completed",
    resolved: enough || !!i.skip || !!i.replaced,
    target,
    left,
    right,
    both,
    unit,
    nextSide: split
      ? split.left - left >= split.right - right
        ? "Left"
        : "Right"
      : left <= right
        ? "Left"
        : "Right",
  };
}
export function recount(d: Data, s: Session) {
  const c = s.circuit;
  if (!c) return;
  c.completed = (c.roundIds ?? []).filter((_, index) => {
    const stations = s.items.filter((i) => i.round === index && !i.replaced);
    return stations.length && stations.every((i) => progress(d, i).done);
  }).length;
}
export function addRound(s: Session) {
  const c = s.circuit!,
    round = c.roundIds!.length;
  const template = s.items.filter((i) => i.round === round - 1 && !i.replaced);
  if (!template.length) return;
  c.roundIds!.push(crypto.randomUUID());
  const items = template.map((i) => ({
    ...i,
    id: crypto.randomUUID(),
    round,
    sideTargets: undefined,
    skip: false,
    draft: undefined,
    work: undefined,
  }));
  s.items.push(...items);
  return items[0];
}
export function order(s: Session) {
  if (!s.circuit) return;
  s.items.sort(
    (a, b) =>
      (a.round ?? (a.exercise === "0" ? -1 : Infinity)) -
      (b.round ?? (b.exercise === "0" ? -1 : Infinity)),
  );
}
export function prepare(d: Data, s: Session) {
  if (s.circuit) {
    const c = s.circuit;
    c.roundIds ??= [crypto.randomUUID()];
    while (c.roundIds.length < c.target && c.roundIds.length < 100) {
      if (!addRound(s)) break;
    }
    order(s);
    recount(d, s);
  }
  s.cursor = s.items.find((i) => !progress(d, i).resolved)?.id ?? "review";
}
export function adjacent(d: Data, s: Session, i: Entry) {
  const index = s.items.indexOf(i);
  const sequence = [...s.items.slice(index + 1), ...s.items.slice(0, index)];
  return sequence.find((x) => !progress(d, x).resolved);
}
export function advance(d: Data, s: Session, i: Entry, logged: boolean) {
  const next = adjacent(d, s, i);
  recount(d, s);
  const boundary = i.circuit && i.round !== next?.round;
  if (boundary && logged && d.auto && s.circuit)
    s.rest = Date.now() + 1000 * s.circuit.roundRest;
  s.cursor = next?.id ?? "review";
  s.recoveryFrom = logged && next && s.rest > Date.now() ? i.id : undefined;
  s.notice = i.id;
}
export function pauseWork(i: Entry) {
  if (i.work?.since) {
    i.work.elapsed += Date.now() - i.work.since;
    i.work.since = 0;
  }
}
