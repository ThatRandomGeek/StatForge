import type { Data, Entry, Exercise, Log } from "./schema";

type Guide = {
  name: string;
  primary: string;
  secondary: string;
  cue: string;
  mistake: string;
  easier: string;
  harder: string;
  safety: string;
};
const press =
  "Use a stable, non-slip surface. Keep wrists comfortable and stop before your hips sag.";
const curl =
  "Move slowly without pulling your neck. Switch to a smaller curl if your back feels strained.";
const brace =
  "Breathe steadily. End the hold as soon as alignment slips or your shoulder hurts.";
function movement(
  name: string,
  primary: string,
  secondary: string,
  cue: string,
  mistake: string,
  easier: string,
  harder: string,
  safety: string,
): Guide {
  return { name, primary, secondary, cue, mistake, easier, harder, safety };
}
export const body: Record<string, Guide> = {
  "15": movement(
    "Push-up",
    "Chest",
    "Triceps",
    "Brace from heels to head. Lower your chest between your hands and press the floor away.",
    "Flared elbows or sagging hips.",
    "Incline push-up",
    "Slow lowering phase",
    press,
  ),
  "incline-push": movement(
    "Incline push-up",
    "Chest",
    "Triceps",
    "Grip a fixed raised support. Keep your body straight as you lower your chest to the edge and press away.",
    "Moving the hips first.",
    "Wall push-up",
    "Lower the support gradually",
    press + " Check that the support cannot tip or slide.",
  ),
  "knee-push": movement(
    "Modified knee push-up",
    "Chest",
    "Triceps",
    "Pad your knees. Form a straight line from knees to head and bend your elbows to lower and press.",
    "Bending at the hips.",
    "Wall push-up",
    "Standard push-up",
    press,
  ),
  situp: movement(
    "Sit-up",
    "Core",
    "Hip flexors",
    "Bend your knees, feet flat. Exhale and curl to a comfortable seated position. Lower under control.",
    "Throwing the arms or using momentum.",
    "Abdominal crunch",
    "Pause midway down",
    curl,
  ),
  crunch: movement(
    "Abdominal crunch",
    "Core",
    "Hip flexors",
    "Keep your feet planted. Draw ribs toward pelvis until shoulders lift, then lower slowly.",
    "Lifting the whole torso.",
    "Small shoulder lift",
    "Sit-up if comfortable",
    curl,
  ),
  "12": movement(
    "Front plank",
    "Core",
    "Shoulders",
    "Set elbows under shoulders. Brace your abdomen and glutes and hold a line from head to heels.",
    "Dropping the lower back.",
    "Modified front plank",
    "Move elbows slightly forward",
    brace,
  ),
  "knee-plank": movement(
    "Modified front plank",
    "Core",
    "Shoulders",
    "Rest on forearms and padded knees. Lift hips into line with your shoulders and knees.",
    "Piking the hips.",
    "Shorter knee hold",
    "Front plank",
    brace,
  ),
  "side-full": movement(
    "Side plank",
    "Core",
    "Shoulders",
    "Stack feet and hips. Press through the lower forearm and lift to a straight line. Log each side.",
    "Rolling the chest forward.",
    "Modified side plank",
    "Stack feet and extend the top arm upward",
    brace,
  ),
  side: movement(
    "Modified side plank",
    "Core",
    "Shoulders",
    "Bend both knees. Lift from the supporting forearm and lower knee. Keep hips stacked. Log each side.",
    "Sinking into the shoulder.",
    "Shorter knee hold",
    "Side plank",
    brace,
  ),
};
export const lateralHold = (id: string) => id === "side" || id === "side-full";
export const plank = (id: string) =>
  lateralHold(id) || id === "12" || id === "knee-plank";
export function configure(i: Entry) {
  if (i.exercise === "anti") {
    i.duration = "15";
    i.perSide = true;
    i.target = "steady";
  } else if (plank(i.exercise)) {
    i.seconds = true;
    i.perSide = lateralHold(i.exercise);
    i.target = i.perSide ? "15–20" : "20–30";
  } else if (body[i.exercise])
    i.target = ["situp", "crunch"].includes(i.exercise) ? "10–15" : "8–12";
  return i;
}
export function installBody(d: Data) {
  for (const [id, g] of Object.entries(body)) {
    const e = d.exercises.find((x) => x.id === id);
    if (e) {
      if (id === "12") e.mode ??= 5;
      if (id === "12" && e.name === "Plank") e.name = g.name;
      continue;
    }
    const x: Exercise = {
      id,
      name: g.name,
      type: plank(id) ? 1 : 0,
      gear: "0",
      mode: 5,
      category: g.primary === "Chest" ? "Strength" : "Core",
      primary: g.primary,
      secondary: g.secondary,
      cue: g.cue,
      mistake: g.mistake,
      alternative: g.easier,
    };
    d.exercises.push(x);
  }
  // Only adjust factory targets. Leave copied session items and custom targets alone.
  const days = [
    ["15", "12"],
    ["situp", "side-full"],
    ["12"],
    ["situp", "15", "12"],
    [],
    ["15", "situp"],
    ["15", "12"],
  ];
  const cuts: Record<string, [number, string, number, string]> = {
    "0-fly": [2, "12–20", 1, "12–20"],
    "0-triceps": [2, "12–20", 1, "12–20"],
    "0-18": [1, "15", 1, "10"],
    "1-pulldown": [2, "10–15", 1, "10–15"],
    "1-face": [2, "12–20", 1, "12–20"],
    "2-18": [1, "10", 1, "6"],
    "3-18": [1, "20", 1, "15"],
    "3-bird": [2, "10", 1, "10"],
    "3-20": [2, "10", 1, "10"],
    "5-lateral": [2, "12–20", 1, "12–20"],
    "5-1": [2, "10–15", 1, "10–15"],
    "5-18": [1, "15", 1, "10"],
    "6-18": [1, "10", 1, "5"],
  };
  days.forEach((ids, day) => {
    if (!ids.length) return;
    const routine = "forge-" + day;
    const rows = d.routineExercises.filter((i) => i.routine === routine);
    if (!rows.length) return;
    for (const i of rows) {
      if (i.exercise === "side" && !i.seconds && Number(i.target) > 0) {
        i.target = String(+(Number(i.target) * 60).toFixed(3));
        i.seconds = true;
        i.perSide = true;
        if (i.id === "forge-3-side" && i.count === 2 && i.target === "15")
          i.count = 1;
      }
      const cut = cuts[day + "-" + i.exercise];
      if (
        cut &&
        i.id === routine + "-" + i.exercise &&
        i.count === cut[0] &&
        i.target === cut[1] &&
        !i.duration &&
        !i.distance &&
        !i.load
      ) {
        i.count = cut[2];
        i.target = cut[3];
      }
    }
    const anchor = rows.find((i) =>
      day === 6
        ? i.exercise === "recovery"
        : day === 3
          ? i.exercise === "mobility"
          : i.exercise === "7",
    );
    let pos =
      d.routineExercises.indexOf(anchor ?? rows[rows.length - 1]) +
      (anchor ? 0 : 1);
    for (const exercise of ids) {
      if (
        rows.some(
          (i) =>
            i.exercise === exercise || i.id === routine + "-body-" + exercise,
        )
      )
        continue;
      const i = configure({
        exercise,
        count: day === 6 ? 1 : 2,
        id: routine + "-body-" + exercise,
        target: "",
        circuit: day === 6,
      });
      d.routineExercises.splice(pos++, 0, { ...i, routine });
    }
  });
}
export function bodyBest(l: Log): Data["records"][number]["performance"] {
  const v = l.values;
  if (
    l.mode !== 5 ||
    !body[l.exercise] ||
    v.technique === "Needs practice" ||
    (v.RIR && +v.RIR < 3) ||
    +v.RPE > 7
  )
    return;
  const seconds = plank(l.exercise);
  const amount = Number(v[seconds ? "duration sec" : "reps"]);
  if (amount > 0) return { amount, unit: seconds ? "s" : "reps", side: v.side };
}
