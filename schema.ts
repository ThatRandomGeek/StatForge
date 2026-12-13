import { z } from "zod";
const key = z.string().min(1),
  text = z.string(),
  num = z.number().nonnegative(),
  time = num.max(8640000000000000);
const values = z.record(key, text);
const item = z.object({
  id: key,
  exercise: key,
  count: num.int(),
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
});
const exercise = z.object({
  id: key,
  name: text,
  gear: key,
  type: num.int().max(4),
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
  version: z.enum(["0.1.0", "0.1.1"]).default("0.1.1"),
  increment: z.number().positive().default(5),
  auto: z.boolean().default(true),
  buzz: z.boolean().default(false),
  seconds: num,
  equipment: z.array(z.object({ id: key, name: text, available: z.boolean() })),
  exercises: z.array(exercise),
  routines: z
    .array(
      z.object({ id: key, name: text, rest: z.boolean(), minutes: z.number() }),
    )
    .length(7),
  routineExercises: z.array(item.extend({ routine: key })),
  sessions: z.array(
    z.object({
      id: key,
      name: text,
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
  records: z.array(z.object({ id: key, exercise: key, log: key, weight: num })),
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
  d.version = "0.1.1";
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
    const fields = fieldsFor(exercise);
    const keys = Object.keys(v).map((k) => k.replace(/^kg/, "lb"));
    check(
      new Set(keys).size === keys.length &&
        keys.every((k) => fields.includes(k)),
    );
    check(
      Object.values(v).every((value) => Number.isFinite(+value) && +value >= 0),
    );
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
    const v = l.values;
    checkValues(e, v);
    for (const k of type === 0
      ? ["reps"]
      : type === 2
        ? ["left reps", "right reps"]
        : ["min"])
      check(+v[k] > 0 && (k === "min" || Number.isInteger(+v[k])));
  }
  const sets = unique(d.sets);
  check(new Set(d.records.map((r) => r.log)).size === d.records.length);
  for (const r of d.records) check(sets.get(r.log)?.exercise === r.exercise);
  return d;
}

export function fieldsFor(e: Exercise) {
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
