import "./navigation";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  Anvil,
  House,
  Map,
  Dumbbell,
  History,
  ChartNoAxesColumn,
  Settings,
  Clock3,
  Footprints,
  Timer,
  ChevronRight,
  Play,
  Check,
  Moon,
  Trophy,
  CalendarDays,
  Flame,
  Pencil,
} from "lucide-react";
import {
  local,
  types,
  id,
  entry,
  download,
  type Data,
  type Session,
  type Entry,
  type Log,
} from "./data";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/cinzel/latin-700.css";
import "./style.css";
const pages = ["Home", "Campaign", "Train", "History", "Stats", "Settings"];
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const clock = (ms: number) =>
  [
    Math.floor(ms / 3600000),
    Math.floor(ms / 60000) % 60,
    Math.floor(ms / 1000) % 60,
  ]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
const elapsed = (s: Session) =>
  s.elapsed + (s.running ? Date.now() - s.running : 0);
const date = (n: number) => new Date(n).toDateString();
const details = (l: Log) =>
  Object.entries(l.values)
    .filter(([, v]) => v)
    .map(([k, v]) => v + " " + k)
    .join(" · ");
const root = createRoot(document.getElementById("root")!);
async function boot() {
  const d: Data = await local.load();
  await local.save(d);
  root.render(<App d={d} />);
}
boot().catch(() =>
  root.render(<p>IndexedDB unavailable. Enable local storage and reload.</p>),
);
function App({ d }: { d: Data }) {
  const today = new Date(),
    day = today.getDay();
  const active = d.sessions.find((s) => !s.end);
  const [page, setPage] = useState(active ? 2 : 0),
    [selected, select] = useState(day),
    [, tick] = useState(0),
    [error, fail] = useState(false);
  const render = () => tick((t) => t + 1);
  useEffect(() => {
    if (active) {
      const t = setInterval(render, 1000);
      return () => clearInterval(t);
    }
  }, [active]);
  function save() {
    render();
    local.save(structuredClone(d)).then(
      () => fail(false),
      () => fail(true),
    );
  }
  function go(i: number) {
    setPage(i);
    window.scrollTo(0, 0);
  }
  const exercise = (e: string) => d.exercises.find((x) => x.id === e)!;
  const routine = d.routines[selected],
    plan = d.routineExercises.filter((i) => i.routine === routine.id);
  const done = d.sessions.filter((s) => s.end).reverse();
  const logs = [...d.sets, ...d.cardio];
  const week = new Date();
  week.setHours(0, 0, 0, 0);
  week.setDate(week.getDate() - day);
  const dates = days.map((_, i) => {
    const a = new Date(week);
    a.setDate(a.getDate() + i);
    return a;
  });
  const weekly = done.filter((s) => s.end >= +week);
  function start() {
    if (!active) {
      const now = Date.now();
      d.sessions.push({
        id: id(),
        name: routine.name,
        start: now,
        running: now,
        end: 0,
        elapsed: 0,
        rest: 0,
        items: plan.map((i) => ({ ...i, id: id() })),
      });
      save();
    }
    go(2);
  }
  function finish(s: Session) {
    if (s.end || !confirm("Finish this workout? Only logged sets will count."))
      return;
    s.elapsed = elapsed(s);
    s.running = 0;
    s.end = Date.now();
    s.items.forEach((i) => delete i.draft);
    for (const l of d.sets.filter((l) => l.session === s.id)) {
      const weight = Number(l.values.kg || l.values["kg per dumbbell"]);
      if (
        weight >
        Math.max(
          0,
          ...d.records
            .filter((r) => r.exercise === l.exercise)
            .map((r) => r.weight),
        )
      )
        d.records.push({ id: id(), log: l.id, exercise: l.exercise, weight });
    }
    save();
    go(3);
  }
  const calendar = (
    <section className="week">
      <div className="row">
        <h2>Weekly Campaign</h2>
        <small>
          {dates[0].toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}{" "}
          –{" "}
          {dates[6].toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })}
        </small>
      </div>
      <div className="days">
        {dates.map((a, i) => (
          <button
            key={i}
            aria-label={days[i]}
            aria-pressed={selected === i}
            onClick={() => select(i)}
          >
            <small>{days[i].slice(0, 3)}</small>
            {a.getDate()}
            <span>
              {weekly.some((s) => date(s.end) === date(+a)) ? (
                <Check />
              ) : d.routines[i].rest ? (
                <Moon />
              ) : (
                "◆"
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
  function picker(add: (e: string) => void, label: string) {
    return (
      <select
        aria-label={label}
        value=""
        onChange={(ev) => {
          add(ev.target.value);
          save();
        }}
      >
        <option disabled value="">
          {label}
        </option>
        {d.exercises.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </select>
    );
  }
  function item(i: Entry, n: number, mode: "edit" | "view" | "log") {
    const e = exercise(i.exercise),
      Icon = e.type >= 3 ? Footprints : e.type === 1 ? Timer : Dumbbell;
    const past = done.find((s) =>
      logs.some((l) => l.session === s.id && l.exercise === e.id),
    );
    const current = logs.filter((l) => l.item === i.id);
    const fields =
      e.type === 3
        ? ["min", "km/h", "incline %", "km"]
        : e.type === 4
          ? ["min", "level", "floors"]
          : e.type === 1
            ? ["min"]
            : [
                ...(e.type === 2 ? ["left reps", "right reps"] : ["reps"]),
                e.gear === "1" ? "kg per dumbbell" : "kg",
              ];
    const timed = fields[0] === "min";
    const editable = mode === "edit";
    return (
      <article key={i.id}>
        <div className="row">
          <small>{String(n + 1).padStart(2, "0")}</small>
          <b className="icon">
            <Icon />
          </b>
          <strong>{e.name}</strong>
          <span className="target">
            {i.skip
              ? "Skipped"
              : (i.count > 1 || !timed ? i.count + " × " : "") +
                i.target +
                (timed ? " min" : e.type === 2 ? " / side" : "")}
          </span>
        </div>
        {editable && (
          <div className="row">
            <label>
              Sets
              <input
                type="number"
                min="1"
                value={i.count || ""}
                onChange={(ev) => {
                  i.count = Math.max(0, Math.floor(+ev.target.value));
                  save();
                }}
                onBlur={() => {
                  i.count ||= 1;
                  save();
                }}
              />
            </label>
            <label>
              {timed ? "Minutes" : "Reps"}
              <input
                value={i.target}
                onChange={(ev) => {
                  i.target = ev.target.value;
                  save();
                }}
              />
            </label>
          </div>
        )}
        {mode === "log" && (
          <>
            {i.exercise === "6" && !current.length && (
              <button
                onClick={() => {
                  i.exercise = "16";
                  delete i.draft;
                  save();
                }}
              >
                Use StairMaster
              </button>
            )}
            {past && (
              <p>
                Previous ·{" "}
                {logs
                  .filter((l) => l.session === past.id && l.exercise === e.id)
                  .map(details)
                  .join(" / ")}
              </p>
            )}
            {current.map((l, j) => (
              <p key={l.id}>
                ✓ {j + 1} · {details(l)}{" "}
                <button
                  onClick={() => {
                    d.sets = d.sets.filter((x) => x !== l);
                    d.cardio = d.cardio.filter((x) => x !== l);
                    save();
                  }}
                >
                  Undo
                </button>
              </p>
            ))}
            {!i.skip && (
              <form
                key={e.id}
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const values = Object.fromEntries(
                    fields.map((k) => [
                      k,
                      new FormData(ev.currentTarget).get(k) as string,
                    ]),
                  );
                  const s = active!;
                  (e.type >= 3 ? d.cardio : d.sets).push({
                    id: id(),
                    session: s.id,
                    item: i.id,
                    exercise: e.id,
                    values,
                  });
                  if (!timed) s.rest = Date.now() + 1000 * d.seconds;
                  delete i.draft;
                  ev.currentTarget.reset();
                  save();
                }}
              >
                {fields.map((k, j) => (
                  <label key={k}>
                    {k}
                    <input
                      name={k}
                      value={i.draft?.[k] ?? ""}
                      onChange={(ev) => {
                        i.draft = { ...i.draft, [k]: ev.target.value };
                        save();
                      }}
                      type="number"
                      inputMode="decimal"
                      required={j === 0 || k === "right reps"}
                      min={k.includes("reps") ? 1 : j === 0 ? 0.01 : 0}
                      step={k.includes("reps") ? 1 : "any"}
                    />
                  </label>
                ))}
                <button className="gold">
                  {current.length >= i.count
                    ? "Add extra set"
                    : timed
                      ? "Log time"
                      : "Log set"}
                </button>
              </form>
            )}
          </>
        )}
        {mode !== "view" && !current.length && (
          <div className="actions">
            {picker((v) => {
              i.exercise = v;
              delete i.draft;
              i.skip = false;
            }, "Replace")}
            {!editable && (
              <button
                onClick={() => {
                  i.skip = !i.skip;
                  save();
                }}
              >
                {i.skip ? "Restore" : "Skip"}
              </button>
            )}
            <button
              onClick={() => {
                if (editable)
                  d.routineExercises = d.routineExercises.filter(
                    (x) => x !== i,
                  );
                else active!.items = active!.items.filter((x) => x !== i);
                save();
              }}
            >
              Remove
            </button>
          </div>
        )}
      </article>
    );
  }
  const hero = (
    <section className="hero">
      <small>
        {selected === day ? "Today's workout" : days[selected] + "’s workout"}
      </small>
      <h1>{routine.rest ? "Long Rest" : routine.name}</h1>
      {!routine.rest && (
        <p>
          <Clock3 /> {routine.minutes} min　
          <Dumbbell /> {plan.length} exercises
        </p>
      )}
      {(active || !routine.rest) && (
        <button className="gold" onClick={start}>
          <Play fill="currentColor" />
          {active ? "Return to workout" : "Start workout"}
        </button>
      )}
    </section>
  );
  const edit = page === 1;
  const list = (
    <section>
      <div className="row">
        <h2>{edit ? days[selected] : "Exercise List"}</h2>
        {!edit && (
          <button onClick={() => go(1)}>
            <Pencil /> Edit plan
          </button>
        )}
      </div>
      {edit && (
        <>
          <label>
            Routine
            <input
              value={routine.name}
              onChange={(ev) => {
                routine.name = ev.target.value;
                save();
              }}
            />
          </label>
          <label>
            Target minutes
            <input
              type="number"
              min="1"
              value={routine.minutes || ""}
              onChange={(ev) => {
                routine.minutes = +ev.target.value;
                save();
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={routine.rest}
              onChange={() => {
                routine.rest = !routine.rest;
                save();
              }}
            />{" "}
            Rest day
          </label>
        </>
      )}
      {!routine.rest && plan.map((i, n) => item(i, n, edit ? "edit" : "view"))}
      {edit && !routine.rest && (
        <>
          {picker(
            (v) =>
              d.routineExercises.push({ ...entry(v), routine: routine.id }),
            "+ Add exercise",
          )}
          <button className="gold" onClick={start}>
            {active ? "Return to workout" : "Start workout"}
          </button>
        </>
      )}
    </section>
  );
  const progress = (
    <section>
      <div className="row">
        <h2>This Week</h2>
        <button aria-label="View stats" onClick={() => go(4)}>
          <ChevronRight />
        </button>
      </div>
      <p>
        <CalendarDays /> Workouts <strong>{weekly.length}</strong>
      </p>
      <p>
        <Clock3 /> Training time{" "}
        <strong>
          {Math.floor(weekly.reduce((a, s) => a + s.elapsed, 0) / 60000)} min
        </strong>
      </p>
      <p>
        <Flame /> Cardio{" "}
        <strong>
          {
            +d.cardio
              .filter((l) => weekly.some((s) => s.id === l.session))
              .reduce((a, l) => a + Number(l.values.min), 0)
              .toFixed(2)
          }{" "}
          min
        </strong>
      </p>
    </section>
  );
  const rest = (
    <label>
      Rest timer (seconds)
      <input
        type="number"
        min="0"
        value={d.seconds || ""}
        placeholder="0"
        onChange={(ev) => {
          d.seconds = Math.max(0, +ev.target.value);
          save();
        }}
      />
    </label>
  );
  return (
    <>
      <header>
        <div>
          <b>
            <Anvil /> StatForge
          </b>
          <nav>
            {pages.map((name, i) => {
              const Icon = [
                House,
                Map,
                Dumbbell,
                History,
                ChartNoAxesColumn,
                Settings,
              ][i];
              return (
                <button
                  key={name}
                  aria-pressed={page === i}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <small>v0.1.0</small>
        </div>
      </header>
      <main>
        {error && (
          <button onClick={save}>
            Save failed. Tap to retry before closing.
          </button>
        )}
        {page !== 0 && <h1>{pages[page]}</h1>}
        {page === 0 && (
          <>
            <div className="row">
              <h2>Training Dashboard</h2>
              <small>
                {today.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </small>
            </div>
            <div className="grid">
              {hero}
              <aside>
                {calendar}
                {progress}
              </aside>
              {!routine.rest && list}
            </div>
          </>
        )}
        {edit && (
          <>
            {calendar}
            {list}
          </>
        )}
        {page === 2 &&
          (!active ? (
            <>
              {calendar}
              {hero}
            </>
          ) : (
            <>
              <section className="sticky">
                <strong>
                  {active.name} · {clock(elapsed(active))}
                </strong>
                <div className="actions">
                  <button
                    onClick={() => {
                      if (active.running) {
                        active.elapsed = elapsed(active);
                        active.running = 0;
                      } else active.running = Date.now();
                      save();
                    }}
                  >
                    {active.running ? "Pause" : "Resume"}
                  </button>
                  <button className="gold" onClick={() => finish(active)}>
                    Finish
                  </button>
                  {active.rest > Date.now() && (
                    <button
                      onClick={() => {
                        active.rest = 0;
                        save();
                      }}
                    >
                      Rest {Math.ceil((active.rest - Date.now()) / 1000)}s ×
                    </button>
                  )}
                </div>
              </section>
              <section>
                {rest}
                <p>Log as many sets as feel right. Finish early at any time.</p>
                <fieldset disabled={!active.running}>
                  {active.items.map((i, n) => item(i, n, "log"))}
                  {picker((v) => active.items.push(entry(v)), "+ Add exercise")}
                </fieldset>
              </section>
            </>
          ))}
        {page === 3 && (
          <section>
            {!done.length && "No workouts completed yet."}
            {done.map((s) => (
              <details key={s.id}>
                <summary>
                  {s.name} · {date(s.end)} · {clock(s.elapsed)}
                </summary>
                {s.items.map((i) => (
                  <article key={i.id}>
                    {exercise(i.exercise).name}
                    {i.skip ? " · Skipped" : ""}
                    {logs
                      .filter((l) => l.item === i.id)
                      .map((l) => (
                        <p key={l.id}>{details(l)}</p>
                      ))}
                  </article>
                ))}
              </details>
            ))}
          </section>
        )}
        {page === 4 && (
          <>
            {progress}
            <section>
              <h2>All Time</h2>
              <p>
                {done.length} workouts ·{" "}
                {clock(done.reduce((a, s) => a + s.elapsed, 0))}
              </p>
              <p>
                Cardio ·{" "}
                {d.cardio
                  .filter((l) => done.some((s) => s.id === l.session))
                  .reduce((a, l) => a + Number(l.values.min), 0)}{" "}
                min
              </p>
              <h2>Exercise History</h2>
              {d.exercises.map((e) => {
                const history = logs
                  .filter(
                    (l) =>
                      l.exercise === e.id &&
                      done.some((s) => s.id === l.session),
                  )
                  .reverse();
                const best = d.records
                  .filter((r) => r.exercise === e.id)
                  .at(-1);
                return history.length ? (
                  <details key={e.id}>
                    <summary>
                      {e.name}{" "}
                      {best && (
                        <>
                          <Trophy /> {best.weight} kg
                          {e.gear === "1" ? " each" : ""}
                        </>
                      )}
                    </summary>
                    {history.map((l) => (
                      <p key={l.id}>
                        {date(done.find((s) => s.id === l.session)!.end)} ·{" "}
                        {details(l)}
                      </p>
                    ))}
                  </details>
                ) : null;
              })}
            </section>
          </>
        )}
        {page === 5 && (
          <>
            <section>
              <h2>Workout Settings</h2>
              {rest}
              <p>
                Data stays in this browser. Export before clearing site data.
              </p>
              <div className="actions">
                <button onClick={() => download(d, false)}>Export CSV</button>
                <button onClick={() => download(d, true)}>Export JSON</button>
              </div>
            </section>
            <section>
              <h2>Equipment</h2>
              <p>Check equipment you have confirmed is available.</p>
              {d.equipment.map((g) => (
                <label key={g.id}>
                  <input
                    type="checkbox"
                    checked={g.available}
                    onChange={() => {
                      g.available = !g.available;
                      save();
                    }}
                  />
                  {g.name}
                </label>
              ))}
              <form
                onSubmit={(ev) => {
                  ev.preventDefault();
                  d.equipment.push({
                    name: String(new FormData(ev.currentTarget).get("gear")),
                    id: id(),
                    available: false,
                  });
                  save();
                  ev.currentTarget.reset();
                }}
              >
                <input required name="gear" placeholder="Equipment name" />
                <button>Add equipment</button>
              </form>
            </section>
            <section>
              <h2>Exercise Library</h2>
              <form
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const f = new FormData(ev.currentTarget);
                  d.exercises.push({
                    id: id(),
                    name: String(f.get("exercise")),
                    gear: String(f.get("equipment")),
                    type: Number(f.get("type")),
                  });
                  save();
                  ev.currentTarget.reset();
                }}
              >
                <input required name="exercise" placeholder="Exercise name" />
                <select aria-label="Equipment" name="equipment">
                  {d.equipment.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <select aria-label="Tracking type" name="type">
                  {types.map((t, i) => (
                    <option key={t} value={i}>
                      {t}
                    </option>
                  ))}
                </select>
                <button>Add exercise</button>
              </form>
              {d.exercises.map((e) => (
                <article key={e.id}>
                  {e.name} · {d.equipment.find((g) => g.id === e.gear)?.name}
                </article>
              ))}
            </section>
          </>
        )}
      </main>
    </>
  );
}
