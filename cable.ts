import type { Data, Exercise, Log } from "./schema";
import { configure } from "./bodyweight";

export const attachments: Record<string, string> = {
  handle: "Single-hand handles",
  rope: "Triceps rope",
  bars: "Straight bar",
  longbar: "Long lat pulldown bar",
  ankle: "Ankle straps",
  vbar: "V-shaped handle",
};
export const machine = "HOIST HD1900";
export const setupKeys = [
  "attachment",
  "pulley",
  "position",
  "setup",
  "cables",
  "unit",
];
export type Profile = {
  machine: string;
  cables: string;
  unit: string;
  verified: boolean;
  source: string;
  table: Record<string, number>;
};
// Future entries must describe measured total lb for an exact selection. Never interpolate.
export const profiles: Profile[] = [];
export function conversion(gear: string, v: Log["values"]) {
  const p = profiles.find(
    (p) =>
      p.machine === gear &&
      p.cables === v.cables &&
      p.unit === v.unit &&
      p.verified &&
      p.source,
  );
  const lb = p?.table[v["stack selection"]];
  return lb !== undefined && p ? { lb, source: p.source } : undefined;
}
type Cable = {
  exercise: Exercise;
  attachments: string[];
  height: string;
  start: string;
  pattern: string;
  pair: boolean;
};
export const cables: Record<string, Cable> = {};
function add(
  id: string,
  name: string,
  pattern: string,
  primary: string,
  secondary: string,
  kit: string,
  height: string,
  start: string,
  cue: string,
  mistake: string,
  alternative: string,
  style = "single",
) {
  const hold = id === "anti";
  cables[id] = {
    exercise: {
      id,
      name,
      gear: "dual",
      type: style === "side" ? 2 : 0,
      mode: 4,
      method: hold ? 1 : 0,
      category: primary === "Core" ? "Core" : "Strength",
      primary,
      secondary,
      cue: cue + " Return slowly under control.",
      mistake,
      alternative,
      difficulty: [
        "hack",
        "morning",
        "upright",
        "cdead",
        "clunge",
        "through",
      ].includes(id)
        ? "Intermediate"
        : "Beginner",
    },
    attachments: kit.split(" "),
    height,
    start:
      start +
      " " +
      (["glutekick", "donkey", "ccurl", "abduct", "adduct"].includes(id)
        ? "Plant the supporting foot with a soft knee. Keep hips level."
        : ["clat", "vlat"].includes(id)
          ? "Stay seated with both heels supported."
          : [
                "cpress",
                "fly",
                "cext",
                "frontdel",
                "onepress",
                "cshoulder",
                "face",
                "onerow",
                "vrow",
                "triceps",
              ].includes(id)
            ? "Stagger your feet and brace without leaning into the rep."
            : id === "clunge"
              ? "Keep feet on separate tracks. Skip if uncomfortable."
              : [
                    "hack",
                    "csquat",
                    "through",
                    "cdead",
                    "morning",
                    "bent",
                  ].includes(id)
                ? "Set feet about shoulder-width apart and keep heels grounded."
                : "Plant feet about hip-width apart with soft knees."),
    pattern,
    pair: style === "pair",
  };
}
// Movement directions from the HD-1900 manual, PDF page 37. Attachment choices are suggestions.
add(
  "frontdel",
  "Cable front deltoid raise",
  "raise",
  "Shoulders",
  "Core",
  "handle",
  "Low",
  "Face away with the handle by your thigh.",
  "Raise the arm forward to shoulder level.",
  "Leaning back.",
  "Cable lateral raise",
  "side",
);
add(
  "lateral",
  "Cable lateral raise",
  "raise",
  "Shoulders",
  "Upper back",
  "handle",
  "Low",
  "Stand side-on with the far hand across your hips.",
  "Lead out with a soft elbow to shoulder height.",
  "Shrugging.",
  "Lateral raise",
  "side",
);
add(
  "clat",
  "Cable lat pulldown",
  "pull",
  "Back",
  "Biceps",
  "longbar bars",
  "High",
  "Sit securely facing the column with legs forward and arms extended.",
  "Draw the bar toward the upper chest, elbows down.",
  "Pulling behind the head.",
  "Lat pulldown",
);
add(
  "cext",
  "Cable overhead triceps extension",
  "extend",
  "Triceps",
  "Core",
  "rope bars",
  "High",
  "Face away in a split stance with hands above and behind your head.",
  "Keep upper arms steady and extend elbows forward overhead.",
  "Flaring ribs.",
  "Rope triceps pushdown",
);
add(
  "upright",
  "Cable upright row",
  "raise",
  "Shoulders",
  "Biceps",
  "bars rope",
  "Low",
  "Face the column with hands in front of thighs.",
  "Lead with elbows to a comfortable lower chest height. Stop below shoulder level.",
  "Forcing a high pull through discomfort.",
  "Cable lateral raise",
);
add(
  "cablecurl",
  "Cable biceps curl",
  "curl",
  "Biceps",
  "Forearms",
  "bars rope",
  "Low",
  "Face the column with elbows at your sides.",
  "Curl toward shoulders with still upper arms.",
  "Rocking backward.",
  "Biceps curl",
);
add(
  "bent",
  "Cable bent-over row",
  "row",
  "Back",
  "Biceps",
  "bars vbar",
  "Low",
  "Face the pulley, hinge with a neutral spine and reach down.",
  "Row to lower ribs with torso still.",
  "Rounding the spine.",
  "Seated cable row",
);
add(
  "triceps",
  "Rope triceps pushdown",
  "extend",
  "Triceps",
  "Forearms",
  "rope bars",
  "High",
  "Face the machine with elbows tucked and bent.",
  "Extend elbows until hands reach thighs.",
  "Using body weight.",
  "Overhead triceps extension",
);
add(
  "cpress",
  "Standing cable chest press",
  "press",
  "Chest",
  "Triceps",
  "handle",
  "Mid-height",
  "Face away in a split stance, handles beside the chest.",
  "Press both hands forward at chest level.",
  "Letting elbows drift behind shoulders.",
  "Incline push-up",
  "pair",
);
add(
  "rear",
  "Cable rear deltoid fly",
  "raise",
  "Shoulders",
  "Upper back",
  "handle",
  "Mid-height",
  "Stand side-on, outside hand across chest.",
  "Sweep the arm outward in a horizontal arc.",
  "Twisting the torso.",
  "Cable face pull",
  "side",
);
add(
  "cshoulder",
  "Standing cable shoulder press",
  "press",
  "Shoulders",
  "Triceps",
  "handle",
  "Mid-height",
  "Face away with staggered feet and hands near shoulders.",
  "Press diagonally up and forward.",
  "Arching the back.",
  "Shoulder press",
  "pair",
);
add(
  "fly",
  "Cable chest fly",
  "fly",
  "Chest",
  "Shoulders",
  "handle",
  "Mid-height",
  "Stand between columns with arms open and elbows soft.",
  "Sweep handles together at chest level.",
  "Stretching too far behind the torso.",
  "Dumbbell fly",
  "pair",
);
add(
  "glutekick",
  "Cable glute kick",
  "hip",
  "Glutes",
  "Hamstrings",
  "ankle",
  "Low",
  "Face the post, hold a fixed support and hinge slightly.",
  "Extend a nearly straight leg back with hips square.",
  "Arching the lumbar spine.",
  "Bird dog",
  "side",
);
add(
  "hack",
  "Cable hack squat",
  "squat",
  "Quads",
  "Glutes",
  "bars",
  "Low",
  "Face away, low bar behind thighs. Keep clear of the moving stack.",
  "Bend hips and knees with heels grounded, then stand.",
  "Letting the cable pull you backward.",
  "Belt squat",
);
add(
  "donkey",
  "Cable donkey kick",
  "hip",
  "Glutes",
  "Hamstrings",
  "ankle",
  "Low",
  "Face the post with hands supported and working knee drawn forward.",
  "Drive the foot back from a bent knee, straightening the leg.",
  "Rotating the pelvis.",
  "Cable glute kick",
  "side",
);
add(
  "toe",
  "Cable toe raise",
  "calf",
  "Calves",
  "Core",
  "bars",
  "Low",
  "Face the pulley with the bar in front of thighs and feet flat.",
  "Rise onto the balls of both feet, lifting heels as shown on the placard.",
  "Bouncing or rolling ankles out.",
  "Unloaded heel raise",
);
add(
  "ccurl",
  "Standing cable leg curl",
  "curl",
  "Hamstrings",
  "Calves",
  "ankle",
  "Low",
  "Face the post and brace against a fixed support.",
  "Keep the thigh still and curl heel toward seat.",
  "Swinging the knee forward.",
  "Lying leg curl",
  "side",
);
add(
  "cdead",
  "Cable deadlift",
  "hinge",
  "Glutes",
  "Hamstrings",
  "bars vbar",
  "Low",
  "Face the column with hips back, knees bent and arms long.",
  "Drive through feet and extend hips to stand tall.",
  "Rounding the back or leaning past vertical.",
  "Belt squat",
);
add(
  "abduct",
  "Cable hip abduction",
  "hip",
  "Glutes",
  "Core",
  "ankle",
  "Low",
  "Stand side-on, cuff on far ankle, hand on support.",
  "Move the leg out to the side with toes forward.",
  "Tilting the trunk.",
  "Bird dog",
  "side",
);
add(
  "adduct",
  "Cable hip adduction",
  "hip",
  "Hips",
  "Core",
  "ankle",
  "Low",
  "Stand side-on, cuff on near ankle, clear the standing foot.",
  "Draw the leg inward across the midline.",
  "Swinging across the support leg.",
  "Goblet squat",
  "side",
);
add(
  "turn",
  "Cable torso rotation",
  "rotate",
  "Core",
  "Shoulders",
  "handle",
  "Mid-height",
  "Stand sideways, hands together toward the column.",
  "Rotate across at chest height, pivoting feet with hips.",
  "Twisting only the lower back.",
  "Pallof press",
  "side",
);
add(
  "morning",
  "Cable good morning",
  "hinge",
  "Hamstrings",
  "Glutes",
  "rope",
  "Low",
  "Face the column, ends held at the shoulders clear of the neck.",
  "Hinge at hips with soft knees and stand tall.",
  "Loading the neck or rounding.",
  "Cable pull-through",
);
add(
  "clunge",
  "Cable lunge",
  "squat",
  "Quads",
  "Glutes",
  "handle",
  "Mid-height",
  "Face away with handles near shoulders and a clear lane.",
  "Step forward, lower gently and push back to standing.",
  "Letting knees collapse inward.",
  "Low step-ups",
  "side",
);
add(
  "bend",
  "Cable side bend",
  "bend",
  "Core",
  "Grip",
  "handle",
  "Low",
  "Stand sideways holding the near handle beside the thigh.",
  "Bend slightly away from the pulley without turning.",
  "Leaning forward or jerking.",
  "Modified side plank",
  "side",
);
add(
  "pallof",
  "Pallof press",
  "brace",
  "Core",
  "Shoulders",
  "handle",
  "Mid-height",
  "Stand sideways with hands at the sternum.",
  "Press forward without turning toward the pulley.",
  "Rotating the hips.",
  "Dead bug",
  "side",
);
add(
  "chop",
  "High-to-low cable woodchop",
  "rotate",
  "Core",
  "Shoulders",
  "handle rope",
  "High",
  "Stand side-on with hands near the high shoulder.",
  "Guide hands down across to the far hip and pivot feet.",
  "Yanking with the back.",
  "Pallof press",
  "side",
);
add(
  "liftchop",
  "Low-to-high cable woodchop",
  "rotate",
  "Core",
  "Shoulders",
  "handle rope",
  "Low",
  "Stand sideways, hands by the near hip.",
  "Sweep up toward the far shoulder with a gentle pivot.",
  "Overextending the spine.",
  "Pallof press",
  "side",
);
add(
  "onerow",
  "Standing single-arm cable row",
  "row",
  "Back",
  "Biceps",
  "handle",
  "Mid-height",
  "Face the column in a staggered stance with one arm extended.",
  "Pull the handle to the ribs, keeping shoulders square.",
  "Rotating to finish.",
  "Seated cable row",
  "side",
);
add(
  "onepress",
  "Standing single-arm cable chest press",
  "press",
  "Chest",
  "Triceps",
  "handle",
  "Mid-height",
  "Face away with one hand beside the chest and opposite foot ahead.",
  "Press straight forward, resisting twist.",
  "Turning the chest.",
  "Incline push-up",
  "side",
);
add(
  "through",
  "Cable pull-through",
  "hinge",
  "Glutes",
  "Hamstrings",
  "rope",
  "Low",
  "Face away with rope between legs, step clear and hinge.",
  "Drive hips forward, keeping arms passive.",
  "Squatting or hyperextending.",
  "Belt squat",
);
add(
  "face",
  "Cable face pull",
  "row",
  "Shoulders",
  "Upper back",
  "rope",
  "High",
  "Face the post with arms extended at eye height.",
  "Draw ends beside the temples with elbows wide.",
  "Pulling into your face.",
  "Rear delt fly",
);
add(
  "vrow",
  "Close-grip cable row",
  "row",
  "Back",
  "Biceps",
  "vbar rope",
  "Mid-height",
  "Face the post in a split stance, arms long.",
  "Pull close grip to ribs with elbows tucked.",
  "Leaning backward.",
  "Seated cable row",
);
add(
  "vlat",
  "Close-grip lat pulldown",
  "pull",
  "Back",
  "Biceps",
  "vbar",
  "High",
  "Sit securely facing the post with hands overhead.",
  "Draw the grip to upper chest.",
  "Swinging away from the post.",
  "Cable lat pulldown",
);
add(
  "straight",
  "Straight-arm pulldown",
  "pull",
  "Back",
  "Triceps",
  "bars rope",
  "High",
  "Face the post and hinge slightly with arms reaching up.",
  "Sweep arms down to thighs with soft elbows.",
  "Bending elbows into a row.",
  "Cable lat pulldown",
);
add(
  "csquat",
  "Standing cable squat",
  "squat",
  "Quads",
  "Glutes",
  "vbar rope",
  "Low",
  "Face the low pulley, grip at chest and feet firmly planted.",
  "Sit down between hips then stand through both feet.",
  "Hanging from the cable.",
  "Goblet squat",
);
add(
  "anti",
  "Cable anti-rotation hold",
  "brace",
  "Core",
  "Shoulders",
  "handle",
  "Mid-height",
  "Stand side-on and press hands forward.",
  "Hold still and breathe, then switch sides.",
  "Holding your breath.",
  "Pallof press",
  "side",
);

export function gear(d: Data, id: string) {
  return d.equipment.find((g) => g.id === (d.gearAliases[id] ?? id));
}
export function ready(d: Data, id: string, gym = d.gym) {
  const g = gear(d, id);
  return (
    !!g?.gyms?.includes(gym) && !g.disabled && !g.unverified && !g.excluded
  );
}
export function stations(d: Data, e: Exercise, gym = d.gym) {
  const dual = gear(d, "dual")?.id;
  return [...new Set([dual, e.gear])].filter(
    (id): id is string => !!id && ready(d, id, gym),
  );
}
const week = [
  "0:1:5 cpress fly triceps 15 12 farmer:2:easy 18:1:10 7:1:5",
  "0:1:5 clat onerow cablecurl face farmer:2:easy suitcase:2:easy situp side-full 7:1:5",
  "0:1:5 push:2:light belt through ccurl abduct:1:12:? 12 18:1:8 7:1:5",
  "18:1:15 pallof:1:10 chop:1:8 situp:2:10:? incline-push:2:8:? 12:2:20:? mobility:1:10",
  "",
  "0:1:5 cshoulder onepress lateral face jammer:1:12:? 15 situp ballcarry:2:easy 7:1:5",
  "0:1:5 push:1:light farmer:1:easy ballcarry:1:easy onerow:1:10 pallof:1:10 15:1 12:1 recovery:1:2 7:1:5",
];
export function installCable(d: Data) {
  for (const [id, name] of Object.entries({ dual: machine, ...attachments })) {
    if (id === "dual") {
      const existing = d.equipment.find((x) => /\bHD[ -]?1900\b/i.test(x.name));
      if (existing && existing.id !== id) d.gearAliases.dual = existing.id;
    }
    let g = gear(d, id);
    if (!g) {
      g = d.equipment.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (g) d.gearAliases[id] = g.id;
      else {
        g = { id, name, available: true, gyms: ["bartolo"] };
        d.equipment.push(g);
      }
    }
    if (id === "bars" && g.name === "Straight and curved bar attachments")
      g.name = "Straight bar and curved bar attachments";
    if (id === "dual" && g.name === "Dual adjustable cable station")
      g.name = machine;
    if (
      (id === "handle" && g.name === "Single-handle attachments") ||
      (id === "rope" && g.name === "Rope attachments")
    )
      g.name = name;
  }
  for (const { exercise: e } of Object.values(cables)) {
    const existing = d.exercises.find((x) => x.id === e.id);
    if (existing?.id === "chop" && existing.name === "Cable woodchop") {
      existing.name = e.name;
      existing.cue = e.cue;
    }
    if (!existing) d.exercises.push({ ...e, gear: gear(d, "dual")!.id });
  }
  if (d.routines.length === 14) {
    week.forEach((day, n) => {
      const routine = "forge-hd-" + n;
      const prior = d.routines[7 + n];
      d.routines.push({
        ...prior,
        id: routine,
        circuit:
          n === 6
            ? {
                id: "hd-rounds",
                target: 2,
                completed: 0,
                between: 45,
                roundRest: 120,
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
            distance: exercise === "push" ? "30" : undefined,
            estimated: exercise === "push",
            duration: ["farmer", "suitcase", "ballcarry"].includes(exercise)
              ? "20"
              : undefined,
          });
        }
    });
  }
  d.version = "0.1.5";
}
export function cableBests(l: Log) {
  const v = l.values;
  if (!cables[l.exercise] || !v.attachment || l.mode !== 4) return [];
  return (["reps", "left reps", "right reps", "duration sec"] as const)
    .filter((k) => +v[k] > 0)
    .map((k) => ({
      amount: +v[k],
      unit: k === "duration sec" ? ("s" as const) : ("reps" as const),
      side: k === "left reps" ? "Left" : k === "right reps" ? "Right" : v.side,
    }));
}
export function configKey(l: Log) {
  const v = l.values;
  return v.attachment
    ? [
        v.attachment,
        v.pulley,
        v.position || "",
        v.unit,
        v.cables,
        v.side,
        ...(l.stacks ? [l.stacks.profile] : []),
      ]
    : [];
}
