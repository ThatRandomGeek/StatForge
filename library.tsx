import { cables } from "./cable";
import { Illustration, starting } from "./illustration";
import { Photo, Guidance, Disclosure } from "./gym";
import { categories, modes, methods } from "./catalog";
import { useState } from "react";
import { id, types, type Data } from "./data";
import type { Exercise } from "./schema";
export type Props = { d: Data; save: () => void };
const walk = [
  "Quads",
  "Calves",
  "Walk tall with a natural stride. Increase speed gradually.",
  "Leaning on the rails.",
];
const guides = [
  walk,
  [
    "Chest",
    "Triceps",
    "Lie on a flat bench. Lower beside your chest and press up over your shoulders.",
    "Bouncing or flaring elbows wide.",
  ],
  [
    "Chest",
    "Shoulders",
    "Use a low incline bench. Keep wrists over elbows as you press.",
    "Arching your back to lift the weight.",
  ],
  [
    "Chest",
    "Shoulders",
    "On a bench, open arms in an arc with soft elbows. Bring weights back over the chest.",
    "Lowering elbows far below the torso.",
  ],
  [
    "Triceps",
    "Chest",
    "Lie on a bench. Keep palms facing and elbows close while pressing both weights.",
    "Bending wrists back.",
  ],
  [
    "Triceps",
    "Shoulders",
    "Hold one dumbbell with both hands. Bend elbows behind the head and extend smoothly.",
    "Flaring elbows or arching the back.",
  ],
  walk,
  [
    "Calves",
    "Quads",
    "Walk slowly on level ground and let breathing settle.",
    "Stopping abruptly after hard effort.",
  ],
  [
    "Back",
    "Biceps",
    "Brace on a stable bench. Pull one elbow toward your hip, then lower slowly.",
    "Twisting the torso.",
  ],
  [
    "Biceps",
    "Forearms",
    "Stand tall and curl both weights with elbows at your sides.",
    "Swinging for momentum.",
  ],
  [
    "Quads",
    "Glutes",
    "Hold one weight at chest height. Sit down between your hips and drive through both feet.",
    "Heels lifting or knees collapsing inward.",
  ],
  [
    "Glutes",
    "Quads",
    "Step back, lower both knees and push through the front foot to stand. Switch sides.",
    "Taking too narrow a step.",
  ],
  [
    "Core",
    "Shoulders",
    "Place elbows beneath shoulders. Hold a straight line from head to heels and breathe.",
    "Sagging hips or holding your breath.",
  ],
  [
    "Shoulders",
    "Triceps",
    "Start with weights at shoulder height. Brace and press overhead.",
    "Flaring ribs or leaning back.",
  ],
  [
    "Shoulders",
    "Upper back",
    "Raise weights out to the sides to shoulder height with soft elbows.",
    "Shrugging or swinging.",
  ],
  [
    "Chest",
    "Triceps",
    "Brace from head to heels. Lower chest between hands and push the floor away.",
    "Dropping hips.",
  ],
  [
    "Quads",
    "Glutes",
    "Stand tall and place each foot securely on the step. Use an even pace.",
    "Supporting your weight on the rails.",
  ],
  [
    "Back",
    "Biceps",
    "Hinge at the hips with a neutral spine. Pull the bar to your lower ribs.",
    "Rounding your back or jerking the bar.",
  ],
  walk,
  [
    "Calves",
    "Shoulders",
    "Step or jump feet apart as arms rise. Return with a soft landing.",
    "Landing on stiff knees.",
  ],
  [
    "Core",
    "Hip flexors",
    "Lie on your back. Extend opposite arm and leg while keeping your lower back steady. Alternate sides.",
    "Arching away from the floor.",
  ],
  [
    "Shoulders",
    "Upper back",
    "Hinge forward and open both arms out to the sides. Lower with control.",
    "Using momentum or shrugging.",
  ],
];
export const paired = (e: Exercise) =>
  e.gear === "1" &&
  (e.pair ??
    [
      "1",
      "2",
      "3",
      "4",
      "9",
      "13",
      "14",
      "21",
      "front",
      "farmer",
      "hold",
    ].includes(e.id));
export function guide(e: Exercise) {
  const [primary, secondary, cue, mistake] = guides[Number(e.id)] ?? [];
  return { primary, secondary, cue, mistake, ...e };
}
export function Guide({ d, e }: { d: Data; e: Exercise }) {
  const g = guide(e);
  return (
    <Disclosure className="guide" title="Form & equipment">
      {cables[e.id] && (
        <>
          <b>Start</b>
          <Illustration e={g} initial />
          <b>Finish</b>
        </>
      )}
      <Illustration e={g} />
      <p>{starting(e.id)}</p>
      <p>
        {d.equipment.find((x) => x.id === e.gear)?.name}{" "}
        {e.gear === "1" && (paired(e) ? "· pair" : "· single")} · Primary ·{" "}
        {g.primary || "Unspecified"} · Secondary ·{" "}
        {g.secondary || "Unspecified"}
      </p>
      <Guidance d={d} e={e} />
      {g.image && <img src={g.image} alt={e.name + " reference"} />}
      <p>{g.cue || "No instructions saved."}</p>
      {g.mistake && <p>Avoid · {g.mistake}</p>}
    </Disclosure>
  );
}
export function Library({ d, save }: Props) {
  const [q, search] = useState(""),
    [muscle, setMuscle] = useState(""),
    [gear, setGear] = useState(""),
    [type, setType] = useState(""),
    [archive, setArchive] = useState(false);
  const all = d.exercises.map(guide);
  return (
    <section>
      <h2>Exercise Library</h2>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          const f = new FormData(ev.currentTarget);
          const name = String(f.get("name")).trim();
          if (
            !name ||
            d.exercises.some((x) => x.name.toLowerCase() === name.toLowerCase())
          )
            return alert("Choose a unique name.");
          const method =
            f.get("method") === "" ? undefined : Number(f.get("method"));
          const category = String(f.get("category"));
          const selectedMethod =
            method ??
            (category === "Sled" || category === "Carry" ? 3 : undefined);
          const gear = String(f.get("gear"));
          const defaultMode =
            category === "Sled"
              ? 3
              : category === "Carry"
                ? 0
                : method === 4
                  ? 5
                  : ["smith", "press", "belt"].includes(gear)
                    ? 3
                    : [
                          "fray",
                          "dual",
                          "lat",
                          "row",
                          "curl",
                          "extension",
                        ].includes(gear)
                      ? 4
                      : gear === "ez"
                        ? 2
                        : undefined;
          d.exercises.push({
            id: id(),
            name,
            method: selectedMethod,
            mode: f.get("mode") === "" ? defaultMode : Number(f.get("mode")),
            category,
            gear,
            type:
              method === 5 || method === 8
                ? 1
                : method !== undefined && f.get("type") !== "2"
                  ? 0
                  : Number(f.get("type")),
            pair: f.has("pair"),
          });
          save();
          ev.currentTarget.reset();
          search("");
          setGear("");
          setType("");
          setMuscle("");
          setArchive(false);
        }}
      >
        <input name="name" required placeholder="Exercise name" />
        <select name="gear" aria-label="Equipment">
          {d.equipment.map((g) => (
            <option value={g.id} key={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select name="type" aria-label="Tracking type">
          {types.map((t, i) => (
            <option value={i} key={t}>
              {t}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" name="pair" />
          Two dumbbells per rep
        </label>
        <select aria-label="Category" name="category">
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="method" aria-label="Functional tracking">
          <option value="">Default tracking</option>
          {methods.map(
            (m, i) =>
              ![6, 7].includes(i) && (
                <option key={m} value={i}>
                  {m}
                </option>
              ),
          )}
        </select>
        <select name="mode" aria-label="Resistance">
          <option value="">Default resistance</option>
          {modes.map((m, i) => (
            <option key={m} value={i}>
              {m}
            </option>
          ))}
        </select>
        <button>Add exercise</button>
      </form>
      <input
        type="search"
        placeholder="Search exercises"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="filters">
        <select
          aria-label="Filter equipment"
          value={gear}
          onChange={(e) => setGear(e.target.value)}
        >
          <option value="">All equipment</option>
          {d.equipment.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter muscle"
          value={muscle}
          onChange={(e) => setMuscle(e.target.value)}
        >
          <option value="">All muscles</option>
          {[
            ...new Set(
              all.flatMap((e) => [e.primary, e.secondary]).filter(Boolean),
            ),
          ]
            .sort()
            .map((m) => (
              <option key={m}>{m}</option>
            ))}
        </select>
        <select
          aria-label="Filter type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">All types</option>
          {types.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <label>
        <input
          type="checkbox"
          checked={archive}
          onChange={() => setArchive(!archive)}
        />
        View archived
      </label>
      {d.exercises
        .filter((e) => {
          const g = guide(e);
          return (
            !!e.archived === archive &&
            (
              e.name +
              (e.id === "18"
                ? " walking"
                : e.id === "15"
                  ? " standard push-up"
                  : "")
            )
              .toLowerCase()
              .includes(q.toLowerCase()) &&
            (!muscle || [g.primary, g.secondary].includes(muscle)) &&
            (!gear ||
              gear === e.gear ||
              (!!cables[e.id] && gear === (d.gearAliases.dual ?? "dual"))) &&
            (!type || type === String(e.type))
          );
        })
        .map((e) => (
          <article key={e.id}>
            <strong>{e.id === "18" ? "Treadmill walking" : e.name}</strong> ·{" "}
            {types[e.type]}
            <Guide d={d} e={e} />
            <Disclosure title="Edit guidance & image">
              {!guides[Number(e.id)] && e.id.includes("-") && (
                <>
                  <label>
                    Name
                    <input
                      value={e.name}
                      onChange={(ev) => {
                        e.name = ev.target.value;
                        save();
                      }}
                    />
                  </label>
                  {d.sessions.some((s) =>
                    s.items.some((i) => i.exercise === e.id),
                  ) ? (
                    <p>
                      To change tracking or equipment after use, create a new
                      exercise to keep prior logs consistent.
                    </p>
                  ) : (
                    <>
                      <label>
                        Equipment
                        <select
                          value={e.gear}
                          onChange={(ev) => {
                            e.gear = ev.target.value;
                            save();
                          }}
                        >
                          {d.equipment.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Tracking type
                        <select
                          value={e.type}
                          onChange={(ev) => {
                            e.type = +ev.target.value;
                            save();
                          }}
                        >
                          {types.map((t, n) => (
                            <option key={t} value={n}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </label>
                      {e.gear === "1" && (
                        <label>
                          <input
                            type="checkbox"
                            checked={!!e.pair}
                            onChange={() => {
                              e.pair = !e.pair;
                              save();
                            }}
                          />
                          Two dumbbells per rep
                        </label>
                      )}
                    </>
                  )}
                </>
              )}
              {(["primary", "secondary", "cue", "mistake"] as const).map(
                (k, i) => (
                  <label key={k}>
                    {
                      [
                        "Primary muscle",
                        "Secondary muscle",
                        "Instructions and cues",
                        "Common mistakes",
                      ][i]
                    }
                    <input
                      value={guide(e)[k] || ""}
                      onChange={(ev) => {
                        e[k] = ev.target.value;
                        save();
                      }}
                    />
                  </label>
                ),
              )}
              <label>
                Difficulty
                <input
                  value={e.difficulty ?? ""}
                  onChange={(ev) => {
                    e.difficulty = ev.target.value;
                    save();
                  }}
                />
              </label>
              <label>
                Alternative
                <input
                  value={e.alternative ?? ""}
                  onChange={(ev) => {
                    e.alternative = ev.target.value;
                    save();
                  }}
                />
              </label>
              <Photo target={e} save={save} />{" "}
            </Disclosure>
            <button
              onClick={() => {
                e.archived = !e.archived;
                save();
              }}
            >
              {archive ? "Unarchive" : "Archive"}
            </button>
          </article>
        ))}
    </section>
  );
}
