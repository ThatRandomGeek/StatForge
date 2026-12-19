import { excluded, isBand, bandId, bands } from "./adventure";
import { cables, ready, stations } from "./cable";
import type { Data, Exercise, Entry } from "./schema";
export const inventory: Record<string, string> = {
  ez: "EZ curl bar",
  plates: "Weight plates",
  flat: "Flat bench press station",
  bench: "Adjustable benches",
  rack: "Squat rack",
  preacher: "Preacher curl bench",
  extension: "Seated leg extension",
  curl: "Lying leg curl",
  press: "Angled plate-loaded leg press",
  belt: "Plate-loaded belt squat",
  smith: "Hoist Smith machine",
  dual: "Dual adjustable cable station",
  fray: "Fray Fitness cable station",
  row: "Seated cable row",
  lat: "Lat pulldown",
  rope: "Rope attachments",
  bars: "Straight and curved bar attachments",
  handle: "Single-handle attachments",
  sled: "Rogue weighted push sled",
  hip: "Hip abductor/adductor machine",
  second: "Second pulldown station",
  neck: "Weighted neck training station",
  shrug: "Hammer Strength shrug machine",
  multi: "Plate-loaded multi-grip row machine",
  ball: "Medicine balls",
  slam: "Slam-rated ball and gym permission",
  kb: "Kettlebells",
  battle: "Battle ropes",
  box: "Plyometric boxes",
  strap: "Sled pulling ropes or harnesses",
  step: "Stable low step platform",
};
const unverified = ["hip", "second", "neck", "shrug", "multi", "slam", "step"];
const absent = ["strap", "kb", "battle", "box"];
export const modes = [
  "Per dumbbell",
  "Single two-hand dumbbell",
  "Total barbell",
  "Added plates",
  "Machine stack",
  "Bodyweight",
  "Bodyweight plus load",
  "Assisted bodyweight",
  "None",
] as const;
export const methods = [
  "Weight & reps",
  "Weight & duration",
  "Weight & distance",
  "Load, distance & time",
  "Bodyweight reps",
  "Timed hold",
  "Cardio",
  "Circuit",
  "Work / recovery",
] as const;
export const categories = [
  "Strength",
  "Core",
  "Carry",
  "Sled",
  "Conditioning",
  "Cardio",
  "Recovery",
];
const additions: Exercise[] = [];
function add(
  id: string,
  name: string,
  gear: string,
  primary: string,
  secondary: string,
  cue: string,
  mistake: string,
  alternative: string,
  mode: number,
  method = 0,
  category = "Strength",
  type = 0,
) {
  additions.push({
    id,
    name,
    gear,
    primary,
    secondary,
    cue,
    mistake,
    alternative,
    mode,
    method,
    category,
    type,
  });
}
add(
  "push",
  "Sled push",
  "sled",
  "Quads",
  "Glutes",
  "Brace, lean into the handles and take short steady steps.",
  "Letting your hips rise or rushing.",
  "Incline treadmill walking",
  3,
  3,
  "Sled",
);
add(
  "pull",
  "Sled pull",
  "sled",
  "Back",
  "Legs",
  "Use a rated attachment and pull smoothly toward you.",
  "Wrapping a line around your hand.",
  "Seated cable row",
  3,
  3,
  "Sled",
);
add(
  "drag",
  "Backward sled drag",
  "sled",
  "Quads",
  "Calves",
  "Face the sled with the rated strap taut and take short steps back.",
  "Jerking the strap or crossing feet.",
  "Leg extension",
  3,
  3,
  "Sled",
);
add(
  "farmer",
  "Farmer’s carry",
  "1",
  "Grip",
  "Core",
  "Stand tall with one dumbbell each side. Walk with quiet steps.",
  "Shrugging or swinging the weights.",
  "Farmer’s hold",
  0,
  3,
  "Carry",
);
add(
  "suitcase",
  "Suitcase carry",
  "1",
  "Core",
  "Grip",
  "Carry one weight beside your thigh. Keep shoulders level. Log each side separately.",
  "Leaning to counterbalance.",
  "Pallof press",
  0,
  3,
  "Carry",
  2,
);
add(
  "front",
  "Front-rack dumbbell carry",
  "1",
  "Core",
  "Shoulders",
  "Hold a light pair near your shoulders and walk tall.",
  "Arching your back.",
  "Farmer’s carry",
  0,
  3,
  "Carry",
);
add(
  "hold",
  "Farmer’s hold",
  "1",
  "Grip",
  "Core",
  "Hold two weights by your sides and breathe steadily.",
  "Waiting for grip failure.",
  "Suitcase carry",
  0,
  1,
  "Carry",
);
add(
  "stepup",
  "Low step-ups",
  "step",
  "Quads",
  "Glutes",
  "Place your whole foot on the platform and stand tall. Lower slowly.",
  "Pushing off the trailing foot.",
  "Reverse lunge",
  5,
  4,
  "Conditioning",
  2,
);
add(
  "belt",
  "Belt squat",
  "belt",
  "Quads",
  "Glutes",
  "Secure the belt, release the support and squat within a comfortable range.",
  "Letting knees collapse inward.",
  "Goblet squat",
  3,
);
add(
  "legpress",
  "Leg press",
  "press",
  "Quads",
  "Glutes",
  "Keep hips against the pad and press through both feet.",
  "Locking knees or lifting your pelvis.",
  "Goblet squat",
  3,
);
add(
  "legext",
  "Leg extension",
  "extension",
  "Quads",
  "Hip flexors",
  "Align knees with the pivot and extend smoothly.",
  "Kicking into lockout.",
  "Low step-ups",
  4,
);
add(
  "legcurl",
  "Lying leg curl",
  "curl",
  "Hamstrings",
  "Calves",
  "Align knees with the pivot and curl heels toward hips.",
  "Lifting hips off the pad.",
  "Reverse lunge",
  4,
);
add(
  "pulldown",
  "Lat pulldown",
  "lat",
  "Back",
  "Biceps",
  "Set the thigh pad and draw elbows down toward your ribs.",
  "Pulling behind the neck.",
  "Seated cable row",
  4,
);
add(
  "cablerow",
  "Seated cable row",
  "row",
  "Back",
  "Biceps",
  "Sit tall and draw the handle toward your waist.",
  "Rocking back.",
  "One-arm dumbbell row",
  4,
);
add(
  "preach",
  "Preacher curl",
  "1",
  "Biceps",
  "Forearms",
  "Support your upper arm on the preacher pad. Curl one light dumbbell.",
  "Dropping into elbow extension.",
  "Biceps curl",
  0,
  0,
  "Strength",
  2,
);
add(
  "cablecurl",
  "Cable biceps curl",
  "fray",
  "Biceps",
  "Forearms",
  "Face a low pulley and curl the bar with elbows still.",
  "Swinging your torso.",
  "Biceps curl",
  4,
);
add(
  "triceps",
  "Rope triceps pushdown",
  "fray",
  "Triceps",
  "Forearms",
  "Keep elbows close and press the rope downward.",
  "Leaning on the attachment.",
  "Close-grip dumbbell press",
  4,
);
add(
  "fly",
  "Cable chest fly",
  "dual",
  "Chest",
  "Shoulders",
  "Use a staggered stance and bring handles together in an arc.",
  "Letting arms drift too far behind you.",
  "Dumbbell fly",
  4,
);
add(
  "face",
  "Cable face pull",
  "fray",
  "Shoulders",
  "Upper back",
  "Pull the rope toward forehead level with controlled elbows.",
  "Arching your back.",
  "Rear delt fly",
  4,
);
add(
  "lateral",
  "Cable lateral raise",
  "dual",
  "Shoulders",
  "Upper back",
  "Use a low pulley. Raise one arm to shoulder height.",
  "Shrugging or swinging.",
  "Lateral raise",
  4,
  0,
  "Strength",
  2,
);
add(
  "pallof",
  "Pallof press",
  "dual",
  "Core",
  "Shoulders",
  "Stand side-on to the cable and press straight out without rotating.",
  "Twisting toward the pulley.",
  "Dead bug",
  4,
  0,
  "Core",
  2,
);
add(
  "chop",
  "Cable woodchop",
  "dual",
  "Core",
  "Shoulders",
  "Guide the handle diagonally across your body. Pivot through hips and feet.",
  "Yanking with the lower back.",
  "Bird dog",
  4,
  0,
  "Core",
  2,
);
add(
  "bird",
  "Bird dog",
  "0",
  "Core",
  "Glutes",
  "From hands and knees reach opposite limbs away. Alternate slowly.",
  "Rotating the pelvis.",
  "Dead bug",
  5,
  4,
  "Core",
  2,
);
add(
  "side",
  "Modified side plank",
  "0",
  "Core",
  "Shoulders",
  "On a forearm and bent knees lift your hips. Repeat on both sides.",
  "Sinking into your shoulder.",
  "Dead bug",
  5,
  5,
  "Core",
  1,
);
add(
  "incline",
  "Incline treadmill walking",
  "3",
  "Glutes",
  "Calves",
  "Walk upright on a gentle incline at a conversational pace.",
  "Hanging on the rails.",
  "Treadmill walking",
  8,
  6,
  "Cardio",
  3,
);
add(
  "mobility",
  "Mobility flow",
  "0",
  "Hips",
  "Shoulders",
  "Alternate gentle hip circles, ankle rocks and shoulder rolls.",
  "Forcing the end range.",
  "Cool-down",
  8,
  5,
  "Recovery",
  1,
);
add(
  "recovery",
  "Recovery interval",
  "0",
  "Legs",
  "Core",
  "Walk slowly or stand comfortably until breathing eases.",
  "Rushing the next round.",
  "Cool-down",
  8,
  5,
  "Recovery",
  1,
);
add(
  "interval",
  "Walking intervals",
  "3",
  "Quads",
  "Calves",
  "Alternate steady brisk walking and easy walking.",
  "Sprinting or skipping recovery.",
  "Treadmill walking",
  8,
  8,
  "Conditioning",
  1,
);
add(
  "ballcarry",
  "Medicine ball carry",
  "ball",
  "Core",
  "Grip",
  "Hug a light ball at chest height and walk upright.",
  "Blocking your view or holding your breath.",
  "Farmer’s carry",
  6,
  3,
  "Carry",
);
add(
  "ballsquat",
  "Medicine ball squat",
  "ball",
  "Quads",
  "Glutes",
  "Hold the ball close to your chest and sit between your hips.",
  "Rounding your back.",
  "Goblet squat",
  6,
);
add(
  "rotate",
  "Medicine ball standing rotation",
  "ball",
  "Core",
  "Hips",
  "Hold the ball close, turn slowly and pivot the trailing foot.",
  "Twisting the lower back against fixed feet.",
  "Pallof press",
  6,
  0,
  "Core",
  2,
);
add(
  "ballchop",
  "Controlled medicine ball woodchop",
  "ball",
  "Core",
  "Shoulders",
  "Move diagonally from shoulder to opposite hip, pivoting your feet. Keep the ball in hand.",
  "Swinging or releasing the ball.",
  "Cable woodchop",
  6,
  0,
  "Core",
  2,
);
add(
  "slam",
  "Medicine ball slam",
  "ball",
  "Core",
  "Shoulders",
  "Only with gym permission, a slam-rated non-bouncing ball and a clear area. Use moderate effort.",
  "Using a rebounding ball or chasing speed.",
  "Medicine ball squat",
  6,
  0,
  "Conditioning",
);
const extra: Record<string, string[]> = {
  jammer: ["plates"],
  "jammer-one": ["plates"],
  slam: ["slam"],
  push: ["plates"],
  pull: ["strap"],
  drag: ["strap"],
  preach: ["preacher"],
  fly: ["handle"],
  triceps: ["rope"],
  face: ["rope"],
  lateral: ["handle"],
  chop: ["handle"],
  pallof: ["handle"],
  cablecurl: ["bars"],
  belt: ["plates"],
  legpress: ["plates"],
  "1": ["bench"],
  "2": ["bench"],
  "3": ["bench"],
  "4": ["bench"],
  "8": ["bench"],
  "13": ["bench"],
};
export const requirements = (e: Exercise) => [e.gear, ...(extra[e.id] ?? [])];
export function available(d: Data, e: Exercise) {
  if (excluded(d, e)) return false;
  if (isBand(e.id))
    return (
      (e.id !== "loop-row" || (d.anchorChecked && d.gym === "bartolo")) &&
      bands.some((color) => ready(d, bandId(color)))
    );
  const c = cables[e.id];
  if (c)
    return (
      stations(d, e).length > 0 && c.attachments.some((id) => ready(d, id))
    );
  return requirements(e).every(
    (id) =>
      id === "0" ||
      d.equipment.some(
        (g) =>
          g.id === (d.gearAliases[id] ?? id) &&
          g.gyms?.includes(d.gym) &&
          !g.disabled &&
          !g.unverified &&
          !g.excluded,
      ),
  );
}
export function resistance(e: Exercise) {
  return (
    e.mode ??
    (e.gear === "1"
      ? ["5", "10"].includes(e.id)
        ? 1
        : 0
      : e.gear === "2"
        ? 2
        : e.gear === "0" && [0, 2].includes(e.type)
          ? 5
          : 8)
  );
}
export const tracking = (e: Exercise) =>
  e.method ??
  (e.type >= 3 ? 6 : e.type === 1 ? 5 : resistance(e) === 5 ? 4 : 0);
export function safety(e: Exercise) {
  if (isBand(e.id))
    return "Inspect for tears, avoid sharp edges and keep the loop out of your face. Only use a secure rated anchor for rows.";
  if (cables[e.id])
    return (
      (cables[e.id].attachments.includes("ankle")
        ? "Secure cuff and use a fixed hand support. "
        : "Lock pulley and clip before lifting. ") +
      "Test with a light selection. Keep clear of the stack, never release under tension and stop before form changes."
    );
  if (e.gear === "shrug")
    return "Check the placard, stops and plate retainers. Test the lever path unloaded. Stand clear of the arms and lower under control. No explosive drive.";

  if (e.id === "slam")
    return "Do not attempt without permission, a suitable non-rebounding ball and a clear area.";
  if (e.id === "rotate" || e.id === "ballchop")
    return "Use a light ball and a small pain-free range. Move slowly without releasing the ball.";

  if (
    e.id === "ballmarch" ||
    e.id === "ballfront" ||
    e.id === "ballcarry" ||
    e.id === "ballsquat"
  )
    return "Choose a light ball you can control. Keep your view clear, check your footing and set it down before grip or balance fades.";
  if (e.category === "Sled")
    return "Check a clear lane, footing and secure plates. Start unloaded. Pull only with a rated attachment and clear path.";
  if (e.category === "Carry")
    return "Clear the route and set weights down before grip fades.";
  if (e.gear === "smith")
    return "Check the hook direction and set safety stops. Practise reracking unloaded.";
  if (e.gear === "2" || e.gear === "ez")
    return "Avoid heavy unsupported lifts alone. Use safeties or substitute a machine.";
  if (resistance(e) === 3)
    return "Test the stops and release unloaded. Secure plates evenly. Keep a safe range.";
  if (resistance(e) === 4)
    return "Check the pin, cable and attachment before loading. Return the stack slowly.";
  if (e.id === "stepup")
    return "Check the low aerobic step is locked, level and non-slip. Bodyweight only, no jumping. Skip if unstable.";
  if (e.type >= 3)
    return "Locate the stop control before starting. Slow down before stepping off.";
  return "Use a stable setup and stop with 3–4 good reps left. Stop if you feel pain.";
}
const plans = [
  "0:1:5 1:2:10–15 2:2:10–15 fly:2:12–20 triceps:2:12–20 farmer:2:easy 18:1:15 7:1:5",
  "0:1:5 pulldown:2:10–15 cablerow:2:10–15 preach:2:12–20 face:2:12–20 farmer:2:easy suitcase:2:easy 7:1:5",
  "0:1:5 push:2:light legpress:2:10–15 legcurl:2:12–20 legext:2:12–20 18:1:10 7:1:5",
  "18:1:20 pallof:2:10–15 bird:2:10 20:2:10 side:2:0.25 mobility:1:10",
  "",
  "0:1:5 13:2:10–15 cablerow:2:10–15 1:2:10–15 lateral:2:12–20 ballcarry:2:light 18:1:15 7:1:5",
  "push:1:light farmer:1:easy ballsquat:1:10 pallof:1:10 suitcase:2:easy recovery:1:2 18:1:10",
];
export function install(d: Data) {
  if (d.version === "0.1.2") return;
  const gym = "bartolo";
  d.gyms = [{ id: gym, name: "Bartolo Forte" }];
  d.gym = gym;
  for (const g of d.equipment)
    g.gyms =
      g.available || ["0", "1", "2", "3", "4"].includes(g.id) ? [gym] : [];
  const aliases = new Map<string, string>();
  for (const [id, name] of Object.entries(inventory)) {
    const match = d.equipment.find(
      (g) => g.name.toLowerCase() === name.toLowerCase(),
    );
    if (match) {
      aliases.set(match.id, id);
      match.gyms = absent.includes(id) ? [] : [gym];
      match.unverified = unverified.includes(id);
      continue;
    }
    d.equipment.push({
      id,
      name,
      available: !unverified.includes(id) && !absent.includes(id),
      gyms: absent.includes(id) ? [] : [gym],
      unverified: unverified.includes(id),
    });
  }
  const refs = new Map<string, string>();
  for (const e of additions) {
    const match = d.exercises.find(
      (x) => x.name.toLowerCase() === e.name.toLowerCase(),
    );
    if (match) {
      refs.set(e.id, match.id);
      continue;
    }
    d.exercises.push({ ...e });
  }
  d.gearAliases = Object.fromEntries([...aliases].map(([a, b]) => [b, a]));
  for (const e of d.exercises) e.gear = d.gearAliases[e.gear] ?? e.gear;
  const names = [
    "The Vanguard",
    "The Iron Caravan",
    "The Siege Engine",
    "The Pathfinder",
    "The Sanctuary",
    "The Battle Forge",
    "The Gauntlet",
  ];
  names.forEach((name, i) => {
    const routine = "forge-" + i;
    d.routines.push({
      id: routine,
      name,
      minutes: 60,
      rest: i === 4,
      ...(i === 6
        ? {
            circuit: {
              id: "gauntlet",
              target: 2,
              between: 45,
              roundRest: 120,
              completed: 0,
            },
          }
        : {}),
    });
    if (!plans[i]) return;
    for (const spec of plans[i].split(" ")) {
      const [key, n, target] = spec.split(":");
      d.routineExercises.push({
        routine,
        id: routine + "-" + key,
        exercise: refs.get(key) ?? key,
        count: +n,
        target,
        circuit: i === 6 && key !== "18",
        optional: (i === 2 || i === 6) && key === "18",
        ...(key === "push" ? { distance: "30", estimated: true } : {}),
        ...(key === "farmer" || key === "ballcarry" || key === "suitcase"
          ? { duration: "20" }
          : {}),
      });
    }
  });
  d.version = "0.1.2";
}

export function upgradeGym(d: Data) {
  const gear = (id: string) =>
    d.equipment.find((g) => g.id === (d.gearAliases[id] ?? id));
  for (const id of [
    "second",
    "belt",
    "shrug",
    "step",
    "ball",
    "hip",
    "multi",
    "neck",
  ]) {
    const g = gear(id);
    if (!g) continue;
    g.unverified = ["ball", "hip", "multi"].includes(id);
    g.available = !g.unverified && id !== "neck";
    if (id === "neck") g.excluded = true;
    if (id === "shrug") {
      g.name = "Hammer Strength Ground Base Jammer";
      g.category = "Plate-loaded standing press";
    }
    if (id === "second") g.name = "Lat pulldown · station 2";
    if (id === "step") g.name = "Aerobic steps";
  }
  const second = gear("second"),
    lat = d.exercises.find((e) => e.id === "pulldown");
  if (second && lat && !d.exercises.some((e) => e.id === "pulldown2"))
    d.exercises.push({
      ...lat,
      id: "pulldown2",
      name: "Lat pulldown · station 2",
      gear: second.id,
      image: undefined,
    });
  const jammer = gear("shrug");
  if (jammer)
    for (const single of [false, true]) {
      const id = single ? "jammer-one" : "jammer";
      if (!d.exercises.some((e) => e.id === id))
        d.exercises.push({
          id,
          name: single
            ? "Standing unilateral jammer press"
            : "Standing bilateral jammer press",
          gear: jammer.id,
          type: single ? 2 : 0,
          method: 0,
          mode: 3,
          category: "Strength",
          primary: "Chest",
          secondary: "Triceps",
          difficulty: "Intermediate",
          cue:
            "Face the machine in a stable staggered stance with handles at shoulder level. Brace and press " +
            (single
              ? "one arm forward and inward without rotating. Repeat on the other side."
              : "both handles forward along their converging arcs.") +
            " Return slowly. Log only the plates on the working arm" +
            (single ? " (equal loads per side)." : "s combined."),
          mistake:
            "Explosive hip drive, flared ribs or letting the levers drop.",
          alternative: "Dumbbell bench press",
        });
    }
  // Only replace untouched factory entries. Keep edited targets, custom order and archived history.
  for (const i of d.routineExercises) {
    if (
      i.load !== undefined ||
      i.distance !== undefined ||
      i.mode !== undefined ||
      i.optional
    )
      continue;
    if (
      i.routine === "forge-5" &&
      i.id === "forge-5-ballcarry" &&
      i.exercise === "ballcarry" &&
      i.count === 2 &&
      i.target === "light" &&
      i.duration === "20" &&
      !i.circuit
    )
      i.exercise = "farmer";
    if (
      i.routine === "forge-6" &&
      i.id === "forge-6-ballsquat" &&
      i.exercise === "ballsquat" &&
      i.count === 1 &&
      i.target === "10" &&
      !i.duration &&
      i.circuit
    )
      i.exercise = "stepup";
  }
}

// Also runs for snapshots created by the earlier 0.1.4 bodyweight preview.
export const isBall = (id: string) =>
  [
    "ballcarry",
    "ballfront",
    "ballmarch",
    "rotate",
    "ballchop",
    "ballsquat",
  ].includes(id);
export function finalizeForge(d: Data) {
  const gear = (id: string) =>
    d.equipment.find((g) => g.id === (d.gearAliases[id] ?? id));
  const press = gear("press"),
    ball = gear("ball");
  if (press) {
    press.unverified = true;
    press.available = false;
  }
  if (ball) {
    ball.unverified = false;
    ball.available = true;
    const carry = d.exercises.find((e) => e.id === "ballcarry");
    if (carry?.name === "Medicine ball carry")
      carry.name = "Medicine ball bear-hug carry";
    const additions: Exercise[] = [
      {
        id: "ballfront",
        name: "Medicine ball front carry",
        gear: ball.id,
        type: 0,
        category: "Carry",
        method: 3,
        mode: 6,
        primary: "Core",
        secondary: "Shoulders",
        cue: "Support one ball with both palms just in front of your ribs. Keep elbows bent and walk steadily.",
        mistake: "Locking elbows or leaning back.",
        alternative: "Medicine ball bear-hug carry",
      },
      {
        id: "ballmarch",
        name: "Medicine ball march",
        gear: ball.id,
        type: 1,
        category: "Conditioning",
        method: 1,
        mode: 6,
        primary: "Hip flexors",
        secondary: "Core",
        cue: "Hold a light ball close to your chest. Slowly alternate knee lifts in place and breathe evenly.",
        mistake: "Rushing, leaning back or losing balance.",
        alternative: "Unloaded marching",
      },
    ];
    for (const e of additions)
      if (!d.exercises.some((x) => x.id === e.id)) d.exercises.push(e);
  }
  // Match factory keys and prescriptions, including edits made in the preview.
  function swap(
    day: number,
    key: string,
    old: string,
    count: number,
    target: string,
    replacement: string,
    changes: Partial<Entry> = {},
  ) {
    const routine = "forge-" + day;
    const rows = d.routineExercises.filter((i) => i.routine === routine);
    const i = rows.find((x) => x.id === routine + "-" + key);
    if (
      !i ||
      i.exercise !== old ||
      i.count !== count ||
      i.target !== target ||
      i.load !== undefined ||
      i.mode !== undefined ||
      i.distance !== undefined ||
      i.duration !== (old === "suitcase" ? "20" : undefined) ||
      !!i.circuit !== (day === 6) ||
      i.skip ||
      i.optional ||
      i.perSide ||
      rows.some((x) => x !== i && x.exercise === replacement)
    )
      return;
    Object.assign(i, { exercise: replacement }, changes);
  }
  swap(2, "legpress", "legpress", 2, "10–15", "belt");
  swap(3, "pallof", "pallof", 2, "10–15", "rotate", {
    count: 1,
    target: "8–10",
  });
  swap(3, "bird", "bird", 1, "10", "ballmarch", {
    target: "easy",
    duration: "20",
  });
  swap(3, "body-15", "15", 2, "8–12", "incline-push", { optional: true });
  swap(3, "body-situp", "situp", 2, "10–15", "situp", { optional: true });
  swap(3, "body-12", "12", 2, "20–30", "12", { optional: true });
  swap(5, "1", "1", 1, "10–15", "jammer");
  swap(6, "suitcase", "suitcase", 2, "easy", "ballcarry", { count: 1 });
  d.forgeRevision = 1;
}
