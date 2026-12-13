import { Library, Guide } from "./library";
import { Logger, Rest, useDeadline, rebuildRecords } from "./logging";
import { Restore, Summary, Character, round } from "./report";
import { pounds, fieldsFor } from "./schema";
import "./navigation";
import { createRoot } from "react-dom/client";
import { useState } from "react";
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
  useDeadline(active, d.buzz);
  const [finished, show] = useState("");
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
    rebuildRecords(d);
    save();
    show(s.id);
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
        {d.exercises
          .filter((e) => !e.archived)
          .map((e) => (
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
    const fields = fieldsFor(e);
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
            <Guide e={e} d={d} />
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
            <Logger
              key={e.id}
              d={d}
              save={save}
              s={active!}
              i={i}
              current={current}
              fields={fields}
              details={details}
            />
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
  const rest = <Rest d={d} save={save} />;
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
          <small>v0.1.1</small>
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
                </div>
                {active.rest > Date.now() && (
                  <div className="actions">
                    <strong>
                      Rest {Math.ceil((active.rest - Date.now()) / 1000)}s
                    </strong>
                    <button
                      onClick={() => {
                        active.rest += 30000;
                        save();
                      }}
                    >
                      +30s
                    </button>
                    <button
                      onClick={() => {
                        active.rest = 0;
                        save();
                      }}
                    >
                      Skip rest
                    </button>
                  </div>
                )}
              </section>
              <section>
                <details>
                  <summary>
                    Logging settings · {d.auto ? d.seconds + "s" : "rest off"}
                  </summary>
                  {rest}
                </details>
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
              <details
                key={s.id}
                open={finished === s.id}
                onToggle={(ev) => {
                  if (!ev.currentTarget.open && finished === s.id) show("");
                }}
              >
                <summary>
                  {s.name} · {date(s.end)} · {clock(s.elapsed)}
                </summary>
                <Summary s={s} d={d} save={save} duration={clock(s.elapsed)} />
                {s.items.map((i) => (
                  <article key={i.id}>
                    {exercise(i.exercise).name}
                    {i.skip ? " · Skipped" : ""}
                    <Logger
                      d={d}
                      save={save}
                      s={s}
                      i={i}
                      fields={fieldsFor(exercise(i.exercise))}
                      current={logs.filter((l) => l.item === i.id)}
                      details={details}
                    />
                  </article>
                ))}
              </details>
            ))}
          </section>
        )}
        {page === 4 && (
          <>
            <Character d={d} save={save} />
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
                          <Trophy /> {round(best.weight * pounds)} lb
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
              <Restore />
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
            <Library d={d} save={save} />
          </>
        )}
      </main>
    </>
  );
}
