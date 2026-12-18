import { installBody, plank, lateralHold, bodyBest } from "./bodyweight";
import { prepare } from "./completion";
import {
  finalizeForge,
  upgradeGym,
  install,
  tracking,
  isBall,
} from "./catalog";
import { z } from "zod";
const key = z.string().min(1),
  text = z.string(),
  num = z.number().nonnegative(),
  time = num.max(8640000000000000);
const values = z.record(key, text);
const circuit = z.object({
  id: key,
  target: num.int().positive(),
  between: num,
  roundRest: num,
  completed: num.int(),
  roundIds: z.array(key).optional(),
});
const image = text
  .regex(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/)
  .optional();
const item = z.object({
  sourceId: key.optional(),
  routine: key.optional(),
  seconds: z.boolean().optional(),
  sideTargets: z.object({ left: num.int(), right: num.int() }).optional(),
  perSide: z.boolean().optional(),
  replaced: key.optional(),
  substituteOf: key.optional(),
  work: z.object({ since: time, elapsed: num }).optional(),
  mode: num.int().max(8).optional(),
  id: key,
  exercise: key,
  count: num.int(),
  circuit: z.boolean().optional(),
  round: num.int().optional(),
  optional: z.boolean().optional(),
  duration: text.optional(),
  distance: text.optional(),
  estimated: z.boolean().optional(),
  load: text.optional(),
  target: text,
  skip: z.boolean().optional(),
  draft: values.optional(),
});
const log = z.object({
  id: key,
  session: key,
  item: key,
  exercise: key,
  values,
  gear: key.optional(),
  gym: key.optional(),
  mode: num.int().max(8).optional(),
  method: num.int().max(8).optional(),
  implements: num.int().positive().optional(),
  interval: key.optional(),
  estimated: z.boolean().optional(),
  round: key.optional(),
});
const exercise = z.object({
  id: key,
  name: text,
  gear: key,
  type: num.int().max(4),
  category: text.optional(),
  mode: num.int().max(8).optional(),
  method: num.int().max(8).optional(),
  alternative: text.optional(),
  difficulty: text.optional(),
  primary: text.optional(),
  secondary: text.optional(),
  cue: text.optional(),
  mistake: text.optional(),
  archived: z.boolean().optional(),
  image: text
    .regex(/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/)
    .optional(),
  pair: z.boolean().optional(),
});
const schema = z.object({
  forgeRevision: z.literal(1).optional(),
  version: z
    .enum(["0.1.0", "0.1.1", "0.1.2", "0.1.3", "0.1.4"])
    .default("0.1.1"),
  increment: z.number().positive().default(5),
  auto: z.boolean().default(true),
  buzz: z.boolean().default(false),
  seconds: num,
  campaign: z.enum(["forge", "original"]).default("forge"),
  gym: key.default("bartolo"),
  gyms: z.array(z.object({ id: key, name: key })).default([]),
  gearAliases: z.record(key, key).default({}),
  metadata: z
    .record(
      key,
      z.object({
        createdAt: time,
        updatedAt: time,
        status: z.enum(["local", "pending", "synced"]),
        deleted: z.boolean().optional(),
      }),
    )
    .default({}),
  equipment: z.array(
    z.object({
      id: key,
      name: text,
      available: z.boolean(),
      excluded: z.boolean().optional(),
      category: text.optional(),
      gyms: z.array(key).optional(),
      image,
      disabled: z.boolean().optional(),
      unverified: z.boolean().optional(),
    }),
  ),
  exercises: z.array(exercise),
  routines: z
    .array(
      z.object({
        id: key,
        name: text,
        circuit: circuit.optional(),
        rest: z.boolean(),
        minutes: z.number(),
      }),
    )
    .min(7),
  routineExercises: z.array(item.extend({ routine: key })),
  sessions: z.array(
    z.object({
      id: key,
      name: text,
      circuit: circuit.optional(),
      gym: key.optional(),
      routine: key.optional(),
      cursor: key.optional(),
      restPaused: num.optional(),
      notice: key.optional(),
      recoveryFrom: key.optional(),
      guided: z.boolean().optional(),
      start: time,
      end: time,
      elapsed: z.number(),
      running: time,
      rest: time,
      items: z.array(item),
      notes: text.optional(),
    }),
  ),
  sets: z.array(log),
  cardio: z.array(log),
  measurements: z.array(
    z
      .object({
        id: key,
        date: time,
        kg: num.optional(),
        lb: num.optional(),
        waist: num.optional(),
        notes: text.optional(),
      })
      .refine((m) => m.lb || m.kg || m.waist),
  ),
  records: z.array(
    z.object({
      id: key,
      exercise: key,
      log: key,
      weight: num,
      scope: key.optional(),
      performance: z
        .object({
          amount: num.positive(),
          unit: z.enum(["s", "reps"]),
          side: text.optional(),
        })
        .optional(),
      selection: num.optional(),
    }),
  ),
});
export type Data = z.infer<typeof schema>;
export type Exercise = z.infer<typeof exercise>;
export type Entry = z.infer<typeof item>;
export type Session = Data["sessions"][number];
export type Log = z.infer<typeof log>;
export const pounds = 1 / 0.45359237;
export function weight(v: Log["values"]) {
  return (
    Number(v.lb || v["lb per dumbbell"] || 0) +
    Number(v.kg || v["kg per dumbbell"] || 0) * pounds
  );
}
export function migrate(raw: unknown): Data {
  const d = schema.parse(raw);
  const previous = d.version !== "0.1.4";
  if (["0.1.0", "0.1.1"].includes(d.version) && d.routines.length !== 7)
    throw Error("Unexpected campaign count");
  if (d.version !== "0.1.3" && d.version !== "0.1.4") {
    install(d);
    upgradeGym(d);
    d.version = "0.1.3";
  }
  if (d.version !== "0.1.4") {
    installBody(d);
    d.version = "0.1.4";
  }
  if (previous || !d.forgeRevision) finalizeForge(d);
  if (d.routines.length !== 14) throw Error("Incomplete campaigns");
  for (const s of d.sessions)
    for (const i of s.items) {
      const draft = i.draft;
      if (!draft) continue;
      for (const k of ["kg", "kg per dumbbell"])
        if (k in draft) {
          draft[k.replace("kg", "lb")] = draft[k]
            ? String(+draft[k] * pounds)
            : "";
          delete draft[k];
        }
    }
  for (const s of d.sessions)
    if (!s.end && !s.guided) {
      s.guided = true;
      prepare(d, s);
    }
  return d;
}
export function validate(raw: unknown) {
  const d = migrate(raw);
  function check(ok: unknown) {
    if (!ok) throw Error("Invalid or duplicate records");
  }
  function unique<T extends { id: string }>(rows: T[]) {
    const map = new Map(rows.map((r) => [r.id, r]));
    check(map.size === rows.length);
    return map;
  }
  const gear = unique(d.equipment),
    ex = unique(d.exercises),
    plans = unique(d.routines);
  unique(d.sessions);
  const gyms = unique(d.gyms);
  check(gyms.has(d.gym));
  for (const g of d.equipment) check(g.gyms?.every((id) => gyms.has(id)));
  const circuits = [...d.sessions, ...d.routines].flatMap((r) =>
    r.circuit ? [r.circuit] : [],
  );
  unique(circuits);
  const rounds = circuits.flatMap((c) => c.roundIds ?? []);
  check(new Set(rounds).size === rounds.length);
  const intervals = d.sets.flatMap((l) => (l.interval ? [l.interval] : []));
  check(new Set(intervals).size === intervals.length);
  for (const s of d.sessions) {
    check(!s.gym || gyms.has(s.gym));
    check(
      !s.cursor ||
        s.cursor === "review" ||
        s.items.some((i) => i.id === s.cursor),
    );
    for (const i of s.items)
      if (i.replaced) check(s.items.some((x) => x.id === i.replaced));
    if (s.circuit)
      check(s.circuit.completed <= (s.circuit.roundIds?.length ?? 0));
  }
  unique(d.measurements);
  unique(d.records);
  unique([...d.routineExercises, ...d.sessions.flatMap((s) => s.items)]);
  unique([...d.sets, ...d.cardio]);
  check(d.sessions.filter((s) => !s.end).length <= 1);
  check(ex.has("16") && gear.has("1"));
  for (const x of ex.values()) check(gear.has(x.gear));
  for (const i of d.routineExercises)
    check(plans.has(i.routine) && ex.has(i.exercise));
  const items = new Map(
    d.sessions.flatMap((s) => s.items.map((i) => [i.id, { i, s }] as const)),
  );
  function checkValues(exercise: Exercise, v: Log["values"]) {
    const fields = [
      ...fieldsFor(exercise),
      ...(plank(exercise.id) ? ["duration sec", "side"] : []),
      ...extraFields,
      "stack selection",
      "lb",
      "lb per dumbbell",
    ];
    const keys = Object.keys(v).map((k) => k.replace(/^kg/, "lb"));
    check(
      new Set(keys).size === keys.length &&
        keys.every((k) => fields.includes(k)),
    );
    for (const [k, n] of Object.entries(v)) {
      if (k === "notes") continue;
      if (k === "side") {
        check(["Left", "Right", ""].includes(n));
        continue;
      }
      if (k === "technique") {
        check(["Controlled", "Needs practice", ""].includes(n));
        continue;
      }
      check(Number.isFinite(+n) && +n >= 0);
      if (["RIR", "RPE"].includes(k)) check(+n <= 10);
    }
  }
  for (const { i, s } of items.values()) {
    check(ex.has(i.exercise));
    check(s.elapsed >= 0 && (!s.end || !s.running));
    if (i.draft) checkValues(ex.get(i.exercise)!, i.draft);
  }
  const cardio = new Set(d.cardio);
  for (const l of [...d.sets, ...d.cardio]) {
    const ref = items.get(l.item);
    check(ref && ref.s.id === l.session && ref.i.exercise === l.exercise);
    const e = ex.get(l.exercise)!;
    const type = e.type;
    check(type >= 3 === cardio.has(l));
    if (l.method !== undefined) {
      check(
        l.method === tracking(e) &&
          l.mode !== undefined &&
          l.gear === e.gear &&
          !!l.gym,
      );
      check((l.method === 8) === !!l.interval);
      if (l.values.implements) check(+l.values.implements === l.implements);
    }
    check(!l.gear || gear.has(l.gear));
    check(!l.gym || gyms.has(l.gym));
    check(!l.round || ref?.s.circuit?.roundIds?.includes(l.round));
    const v = l.values;
    checkValues(e, v);
    if (ref?.i.seconds) {
      check(
        plank(e.id) &&
          +v["duration sec"] > 0 &&
          (!lateralHold(e.id) || !!v.side),
      );
      continue;
    }
    if (l.method !== undefined && [1, 2, 3, 8].includes(l.method)) {
      for (const k of requiredFields(e))
        check(
          k === "side"
            ? !!v[k]
            : !!v[k] &&
                (+v[k] > 0 ||
                  ["added plates lb", "lb per implement", "lb"].includes(k)),
        );
      for (const k of ["trips", "implements", "cycles"])
        if (v[k]) check(Number.isInteger(+v[k]));
      continue;
    }
    for (const k of type === 0
      ? ["reps"]
      : type === 2
        ? ["left reps", "right reps"]
        : ["min"])
      check(+v[k] > 0 && (k === "min" || Number.isInteger(+v[k])));
  }
  const sets = unique(d.sets);
  check(new Set(d.records.map((r) => r.log)).size === d.records.length);
  for (const r of d.records) {
    const l = sets.get(r.log);
    check(l?.exercise === r.exercise);
    if (r.performance && l) {
      const perf = bodyBest(l);
      check(
        perf?.amount === r.performance.amount &&
          perf.unit === r.performance.unit &&
          perf.side === r.performance.side,
      );
    }
  }
  return d;
}

export const extraFields = ["RIR", "RPE", "notes", "technique", "rest sec"];
export function requiredFields(e: Exercise) {
  return fieldsFor(e).filter(
    (k) =>
      !(isBall(e.id) && k.includes("lb")) &&
      ![
        "empty sled lb",
        "km/h",
        "incline %",
        "km",
        "level",
        "floors",
        "rest sec",
      ].includes(k),
  );
}
export function fieldsFor(e: Exercise, i?: Entry) {
  if (i?.seconds && plank(e.id))
    return lateralHold(e.id) ? ["duration sec", "side"] : ["duration sec"];
  const method = tracking(e);
  if (method === 8) return ["work sec", "recovery sec", "cycles"];
  if (method >= 1 && method <= 3) {
    const fields =
      e.category === "Sled"
        ? ["added plates lb", "empty sled lb"]
        : e.category === "Carry"
          ? [
              "lb per implement",
              "implements",
              ...(e.type === 2 ? ["side"] : []),
            ]
          : ["lb"];
    return [
      ...fields,
      ...(method !== 1 ? ["ft per trip", "trips"] : []),
      ...(method !== 2 ? ["duration sec"] : []),
      "rest sec",
    ];
  }

  return e.type === 3
    ? ["min", "km/h", "incline %", "km"]
    : e.type === 4
      ? ["min", "level", "floors"]
      : e.type === 1
        ? ["min"]
        : [
            ...(e.type === 2 ? ["left reps", "right reps"] : ["reps"]),
            e.gear === "1" ? "lb per dumbbell" : "lb",
          ];
}
