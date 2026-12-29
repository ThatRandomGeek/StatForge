import { configure } from "./bodyweight";
import type { Data, Exercise } from "./schema";
export const party = [
  "",
  "Dwarf Warrior",
  "Half-Orc Barbarian",
  "Elf Ranger",
  "",
  "Tiefling Fighter",
  "Human Monk",
];
export function hero(routine?: string) {
  return routine?.startsWith("quest-") ? party[Number(routine.slice(-1))] : "";
}
export const bands = ["Green", "Blue", "Red"];
export const bandId = (color: string) => "loop-" + color.toLowerCase();
export const isBand = (id: string) => id.startsWith("loop-");
export function excluded(d: Data, e: Exercise) {
  return (
    d.exclusions.includes(e.id) ||
    (d.noLunges &&
      (["11", "clunge"].includes(e.id) || /lung(e|ing)/i.test(e.name)))
  );
}
const bandList = [
  [
    "apart",
    "Band pull-apart",
    "Upper back",
    "Shoulders",
    "Hold a slack-free loop at chest level. Pull hands apart and return slowly.",
    "Shrugging or snapping back.",
  ],
  [
    "curl",
    "Band biceps curl",
    "Biceps",
    "Forearms",
    "Stand securely on the loop and curl with elbows by your sides.",
    "Rocking or lifting a foot.",
  ],
  [
    "row",
    "Standing band row",
    "Back",
    "Biceps",
    "With a rated mid-height anchor checked, step back and draw elbows to ribs.",
    "Leaning back or using an unsecured anchor.",
  ],
  [
    "extend",
    "Band triceps extension",
    "Triceps",
    "Shoulders",
    "Hold one end low behind your back and extend the other hand upward. Switch arms.",
    "Pulling near the face or arching.",
  ],
  [
    "bridge",
    "Band glute bridge",
    "Glutes",
    "Hamstrings",
    "Lie with feet planted. Hold loop across hips under palms. Lift hips gently.",
    "Overarching the back.",
  ],
  [
    "warm",
    "Band shoulder warm-up",
    "Shoulders",
    "Upper back",
    "Hold light tension between hands. Keep elbows tucked and rotate forearms outward.",
    "Forcing range.",
  ],
  [
    "stretch",
    "Band-assisted calf mobility",
    "Calves",
    "Hamstrings",
    "Sit tall, loop around a securely shod midfoot and draw toes toward you gently.",
    "Pulling into pain or letting the loop slip.",
  ],
];
const week = [
  "",
  "0:1:5 clat onerow cablecurl face:1 farmer:2:easy suitcase:2:easy situp side-full 7:1:5",
  "0:1:5 push:2:light belt through ccurl loop-bridge:1:12:? 12 7:1:5",
  "0:1:5 cpress fly triceps pallof:1 chop:1 15 situp 18:1:10 7:1:5",
  "",
  "0:1:5 cshoulder onepress lateral face:1 jammer:1:12:? 15 situp farmer:1:easy ballcarry:1:easy 7:1:5",
  "0:1:5 push:1:light farmer:1:easy ballcarry:1:easy onerow:1:10 pallof:1:10 15:1 12:1 7:1:5",
];
export function installAdventure(d: Data) {
  for (const color of bands) {
    const id = bandId(color);
    if (!d.equipment.some((g) => g.id === id))
      d.equipment.push({
        id,
        name: color + " long-loop band",
        available: true,
        gyms: ["bartolo"],
      });
  }
  for (const [key, name, primary, secondary, cue, mistake] of bandList) {
    const id = "loop-" + key;
    if (!d.exercises.some((e) => e.id === id))
      d.exercises.push({
        id,
        name,
        primary,
        secondary,
        cue,
        mistake,
        gear: bandId("Green"),
        mode: 8,
        category: "Band",
        type: key === "extend" ? 2 : key === "stretch" ? 1 : 0,
        method: key === "stretch" ? 1 : 0,
        alternative: "Unloaded comfortable movement or rest",
      });
  }
  if (d.routines.length === 21) appendWeek(d, week, "quest-");
  if (d.campaign !== "original") d.campaign = "adventure";
  d.version = "0.1.6";
}
export const chart = [
  [12, 6],
  [16, 8],
  [20, 10],
  [24, 12],
  [28, 14],
  [32, 16],
  [40, 20],
  [48, 24],
  [56, 28],
  [64, 32],
  [72, 36],
  [85, 43],
  [97, 49],
  [110, 55],
  [122, 61],
  [135, 68],
] as const;
export const pinProfile = "HD1900-v1";
export const pinSource = "HOIST HD1900 weight chart";
export function stack(pin: number) {
  if (!Number.isInteger(pin) || pin < 1 || pin > 16) throw Error("Invalid pin");
  const [selected, approximate] = chart[pin - 1];
  return { pin, selected, approximate };
}
export const bandKeys = [
  "color",
  "configuration",
  "anchor",
  "manufacturer",
  "range",
];

function appendWeek(d: Data, week: string[], prefix: string) {
  week.forEach((day, n) => {
    const routine = prefix + n;
    d.routines.push({
      id: routine,
      minutes: day ? 60 : 0,
      name: day
        ? [
            "",
            "The Iron Caravan",
            "The Siege Engine",
            "The Pathfinder",
            "",
            "The Battle Forge",
            "The Gauntlet",
          ][n]
        : "Rest day",
      rest: !day,
      circuit:
        n === 6
          ? {
              target: 3,
              id: prefix + "rounds",
              completed: 0,
              between: 15,
              roundRest: 60,
            }
          : undefined,
    });
    if (day)
      for (const spec of day.split(" ")) {
        const [exercise, count = "2", target = "12–15", optional] =
          spec.split(":");
        d.routineExercises.push({
          ...configure({
            id: routine + "-" + exercise,
            exercise,
            count: +count,
            target,
          }),
          routine,
          circuit: n === 6 && !["0", "7"].includes(exercise),
          optional: !!optional,
          perSide:
            exercise === "suitcase" && prefix === "quest-v7-"
              ? true
              : undefined,
          distance:
            exercise === "push"
              ? "30"
              : ["farmer", "suitcase", "ballcarry"].includes(exercise)
                ? "60"
                : undefined,
          estimated:
            !(prefix === "quest-v7-" && n === 2) &&
            ["push", "farmer", "suitcase", "ballcarry"].includes(exercise),
          duration: ["farmer", "suitcase", "ballcarry"].includes(exercise)
            ? "20"
            : undefined,
        });
      }
  });
}

// Versioned defaults leave older targets, edits and session references intact.
export function installRefinement(d: Data) {
  if (!d.exercises.some((e) => e.id === "dbcalf"))
    d.exercises.push({
      id: "dbcalf",
      name: "Standing dumbbell calf raise",
      gear: "1",
      pair: true,
      type: 0,
      mode: 0,
      method: 0,
      category: "Strength",
      primary: "Calves",
      secondary: "Grip",
      cue: "On a level floor, raise both heels slowly. Pause on the balls of your feet and lower with control. Start unloaded if balance is uncertain.",
      mistake: "Bouncing or rolling your ankles outward.",
      alternative: "Unloaded calf raise",
    });
  if (d.routines.length === 28)
    appendWeek(
      d,
      [
        "",
        "0:1:5 clat:3 onerow:3 cablecurl:3 face:3 farmer:2:easy suitcase:3:easy situp:3 side-full:3 7:1:5",
        "0:1:5 push:3:light legcurl:3 legext:3 dbcalf:3 farmer:3:easy 12:3 7:1:5–10",
        "0:1:5 cpress:3 fly:3 triceps:3 pallof:3 chop:3 15:3 situp:3 18:1:10 7:1:5",
        "",
        "0:1:5 cshoulder:3 onepress:3 lateral:3 face:3 15:3 situp:3 farmer:1:easy ballcarry:1:easy 7:1:5",
        week[6],
      ],
      "quest-v7-",
    );
  d.version = "0.1.7";
}
