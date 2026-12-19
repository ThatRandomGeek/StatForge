import { distance, external } from "./metrics";
import { modes, methods } from "./catalog";
import { stamp } from "./metadata";
import { migrate, type Data } from "./schema";
export type { Data, Entry, Log, Session } from "./schema";
import { openDB } from "idb";
export const id = () => crypto.randomUUID();
export const types = [
  "Strength",
  "Timed",
  "Unilateral",
  "Treadmill",
  "StairMaster",
];
import type { Entry } from "./schema";
const equipment = [
  "Bodyweight",
  "Dumbbells",
  "Barbell",
  "Treadmill",
  "StairMaster",
].map((name, i) => ({ id: String(i), name, available: false }));
const exercises = [
  "Treadmill warm-up",
  "Dumbbell bench press",
  "Incline dumbbell press",
  "Dumbbell fly",
  "Close-grip dumbbell press",
  "Overhead triceps extension",
  "Treadmill or StairMaster",
  "Cool-down",
  "One-arm dumbbell row",
  "Biceps curl",
  "Goblet squat",
  "Reverse lunge",
  "Plank",
  "Shoulder press",
  "Lateral raise",
  "Push-up",
  "StairMaster",
  "Barbell row",
  "Treadmill",
  "Jumping jacks",
  "Dead bug",
  "Rear delt fly",
].map((name, i) => ({
  name,
  id: String(i),
  type: [3, 0, 0, 0, 0, 0, 3, 1, 2, 0, 0, 2, 1, 0, 0, 0, 4, 0, 3, 1, 2, 0][i],
  gear: String(
    [3, 1, 1, 1, 1, 1, 3, 0, 1, 1, 1, 0, 0, 1, 1, 0, 4, 2, 3, 0, 0, 1][i],
  ),
}));
export const entry = (exercise: string, count = 1, target = "10"): Entry => ({
  id: id(),
  exercise,
  count,
  target,
});
const routines = [
  "Chest and Triceps",
  "Back and Biceps",
  "Legs and Core",
  "Cardio and Core",
  "Long Rest",
  "Shoulders and Upper Body",
  "Cardio and Conditioning",
].map((name, day) => ({ id: String(day), name, rest: day === 4, minutes: 60 }));
const plans = [
  "0:1:5 1:3:8–12 2:3:10 3:2:12–15 4:2:10 5:2:12 6:1:15 7:1:5",
  "8:4:10 21:3:12 9:4:10 18:1:20",
  "10:4:10 11:3:10 12:3:1 20:3:12 18:1:15",
  "18:1:35 12:3:1 20:4:12 7:1:5",
  "",
  "13:4:10 14:4:12 15:3:10 21:3:10 18:1:12",
  "18:1:30 19:5:2 16:1:15",
];
const routineExercises = plans.flatMap((p, i) =>
  (p ? p.split(" ") : []).map((s) => {
    const [e, n, t] = s.split(":");
    return { ...entry(e, +n, t), routine: String(i) };
  }),
);
const seed = {
  equipment,
  exercises,
  routines,
  routineExercises,
  sessions: [],
  sets: [],
  cardio: [],
  measurements: [],
  records: [],
  seconds: 60,
};
export interface StorageAdapter {
  load(): Promise<Data>;
  save(data: Data): Promise<void>;
}
const database = openDB("statforge", 1, {
  upgrade(db) {
    db.createObjectStore("state");
  },
});
export const local: StorageAdapter = {
  async load() {
    return (await database).get("state", "v1").then((v) => {
      const d = migrate(v ?? seed);
      stamp(d, true);
      return d;
    });
  },
  async save(data) {
    stamp(data);
    const db = await database;
    const tx = db.transaction("state", "readwrite");
    // IDB clones synchronously. Request commit before a reload can close this page.
    const write = tx.store.put(data, "v1");
    tx.commit?.();
    await Promise.all([write, tx.done]);
  },
};
export function download(d: Data, json: boolean) {
  const quote = (s: unknown) =>
    '"' +
    String(s)
      .replace(/^[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const rows = [
    [
      "Session ID",
      "Workout",
      "Started",
      "Duration seconds",
      "Exercise",
      "Log ID",
      "Set details",
      "Equipment",
      "Exercise ID",
      "Equipment ID",
      "Gym ID",
      "Method",
      "Resistance",
      "Implements",
      "Known external lb",
      "Total ft",
      "Estimated",
      "Circuit ID",
      "Round ID",
      "Interval ID",
      "Rounds completed",
      "Workout notes",
    ],
  ];
  for (const s of d.sessions.filter((s) => s.end)) {
    const prefix = [
      s.id,
      s.name,
      new Date(s.start).toISOString(),
      String(Math.floor(s.elapsed / 1000)),
    ];
    rows.push([
      ...prefix,
      ...Array(13).fill(""),
      s.circuit?.id ?? "",
      "",
      "",
      String(s.circuit?.completed ?? ""),
      s.notes ?? "",
    ]);
    for (const r of s.recoveries ?? [])
      if (r.actual !== undefined)
        rows.push([
          ...prefix,
          "Rest · " + r.kind,
          r.id,
          "planned sec=" +
            r.planned +
            " | extended sec=" +
            r.extended +
            " | actual sec=" +
            r.actual +
            " | skipped=" +
            r.skipped,
          ...Array(15).fill(""),
        ]);
    for (const l of [...d.sets, ...d.cardio].filter(
      (l) => l.session === s.id,
    )) {
      const e = d.exercises.find((e) => e.id === l.exercise)!;
      rows.push([
        ...prefix,
        e.name,
        l.id,
        Object.entries(l.values)
          .map(([k, v]) => k + "=" + v)
          .join(" | ") + (l.stacks ? " | " + JSON.stringify(l.stacks) : ""),
        d.equipment.find((g) => g.id === (l.gear ?? e.gear))!.name,
        e.id,
        l.gear ?? e.gear,
        l.gym ?? "",
        l.method === undefined ? "Legacy" : methods[l.method],
        l.mode === undefined ? "Unspecified" : modes[l.mode],
        String(l.implements ?? ""),
        String(external(l) ?? ""),
        String(distance(l) || ""),
        String(l.estimated ?? ""),
        s.circuit?.id ?? "",
        l.round ?? "",
        l.interval ?? "",
        "",
        "",
      ]);
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        json
          ? JSON.stringify(d, null, 2)
          : rows.map((r) => r.map(quote).join(",")).join("\r\n"),
      ],
      { type: json ? "application/json" : "text/csv" },
    ),
  );
  a.download = "statforge." + (json ? "json" : "csv");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
