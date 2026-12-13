import { openDB } from "idb";
export const id = () => crypto.randomUUID();
export const types = [
  "Strength",
  "Timed",
  "Unilateral",
  "Treadmill",
  "StairMaster",
];
export type Entry = {
  id: string;
  exercise: string;
  count: number;
  target: string;
  skip?: boolean;
  draft?: Values;
};
export type Values = Record<string, string>;
export type Log = {
  id: string;
  session: string;
  item: string;
  exercise: string;
  values: Values;
};
export type Session = {
  id: string;
  name: string;
  start: number;
  elapsed: number;
  running: number;
  end: number;
  items: Entry[];
  rest: number;
};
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
  sessions: [] as Session[],
  sets: [] as Log[],
  cardio: [] as Log[],
  measurements: [] as { id: string; date: number; kg: number }[],
  records: [] as {
    id: string;
    exercise: string;
    log: string;
    weight: number;
  }[],
  seconds: 90,
};
export type Data = typeof seed;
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
    return (await database).get("state", "v1").then((v) => v ?? seed);
  },
  async save(data) {
    await (await database).put("state", data, "v1");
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
    ],
  ];
  for (const s of d.sessions.filter((s) => s.end)) {
    const prefix = [
      s.id,
      s.name,
      new Date(s.start).toISOString(),
      String(Math.floor(s.elapsed / 1000)),
    ];
    rows.push([...prefix, "", "", "", ""]);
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
          .join(" | "),
        d.equipment.find((g) => g.id === e.gear)!.name,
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
