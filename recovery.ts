import type { Data, Session, Entry } from "./schema";
type Kind = "set" | "transition" | "round" | "manual";
export const pending = (s: Session) =>
  s.recoveries?.at(-1)?.actual === undefined ? s.recoveries?.at(-1) : undefined;
export function endRest(s: Session, skipped = true) {
  const r = pending(s);
  if (r) {
    const remaining = (s.restPaused ?? Math.max(0, s.rest - Date.now())) / 1000;
    r.actual = Math.max(
      0,
      Math.round((r.planned + r.extended - remaining) * 1000) / 1000,
    );
    r.skipped = skipped && remaining > 0;
  }
  if (s.afterRest) s.cursor = s.afterRest;
  delete s.afterRest;
  delete s.restPaused;
  delete s.resumeRecovery;
  delete s.recoveryFrom;
  s.rest = 0;
}
export function beginRest(s: Session, i: Entry, kind: Kind, seconds: number) {
  endRest(s);
  if (seconds <= 0) return;
  const started = Date.now();
  (s.recoveries ??= []).push({
    id: crypto.randomUUID(),
    item: i.id,
    kind,
    planned: seconds,
    extended: 0,
    started,
  });
  s.rest = started + seconds * 1000;
}
export function recovery(d: Data, s: Session, i: Entry, next?: Entry) {
  endRest(s);
  if (
    !d.auto ||
    !next ||
    next.exercise === "7" ||
    (next.circuit && !i.circuit) ||
    i.exercise === "recovery" ||
    next.exercise === "recovery" ||
    i.exercise === "0"
  )
    return;
  if (i.circuit && s.circuit) {
    if (next.round === undefined) return;
    const boundary = i.round !== next.round;
    beginRest(
      s,
      i,
      boundary ? "round" : "transition",
      boundary ? s.circuit.roundRest : s.circuit.between,
    );
    if (s.rest && i !== next) {
      s.afterRest = next.id;
      s.cursor = i.id;
    }
  } else if (d.exercises.find((e) => e.id === i.exercise)!.type < 3)
    beginRest(s, i, "set", d.seconds);
  if (s.rest && i !== next) s.recoveryFrom = i.id;
}

let audio: AudioContext | undefined,
  until = 0;
export function unlock() {
  try {
    const Audio =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Audio) return;
    audio ??= new Audio();
    if (audio.state !== "running") void audio.resume().catch(() => {});
  } catch {
    /* Silent fallback for browsers blocking Web Audio. */
  }
}
export function alertTimer(
  d: Data,
  kind: Kind | "work" | "tick",
  test = false,
) {
  if (document.hidden) return;
  window.dispatchEvent(new CustomEvent("statforge-timer", { detail: kind }));
  if (kind !== "tick" && d.buzz) navigator.vibrate?.(200);
  if (
    (!d.sound && !test) ||
    !audio ||
    audio.state !== "running" ||
    audio.currentTime < until
  )
    return;
  const total =
    kind === "round" ? 3 : kind === "work" || kind === "tick" ? 1 : 2;
  for (let i = 0; i < total; i++) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime + i * 0.23;
    const end = at + (kind === "work" ? 0.5 : kind === "tick" ? 0.05 : 0.13);
    osc.frequency.value = kind === "tick" ? 520 : 820;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(d.volume * 0.3, at + 0.01);
    gain.gain.linearRampToValueAtTime(0, end);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(end);
    until = end;
  }
}
const ticks = new WeakMap<object, number>();
export function checkTimers(d: Data, s: Session, now = Date.now()) {
  function count(key: object, ms: number) {
    const n = Math.ceil(ms / 1000);
    if (d.countdown && n > 0 && n <= 3 && ticks.get(key) !== n) {
      ticks.set(key, n);
      alertTimer(d, "tick");
    }
  }
  if (s.rest) {
    if (now >= s.rest) {
      const kind = pending(s)?.kind ?? "set",
        fresh = now - s.rest < 1500;
      endRest(s, false);
      if (fresh) alertTimer(d, kind);
      return true;
    }
    count(pending(s) ?? s, s.rest - now);
  }
  const w = s.items.find((i) => i.id === s.cursor)?.work;
  if (w?.since && w.goal && !w.alerted) {
    const left = w.goal * 1000 - w.elapsed - (now - w.since);
    if (left <= 0) {
      w.alerted = true;
      if (left > -1500) alertTimer(d, "work");
      return true;
    }
    count(w, left);
  }
  return false;
}
