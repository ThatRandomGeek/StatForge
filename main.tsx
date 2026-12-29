import { hero as adventurer } from "./adventure";
import { endRest } from "./recovery";
import { useUpdates } from "./updates";
import { configure, lateralHold } from "./bodyweight";
import { Guided } from "./guided";
import { prepare, pauseWork, progress } from "./completion";
import { attachments, setupKeys } from "./cable";
import { available, modes, tracking } from "./catalog";
import { CircuitSettings } from "./circuit";
import { FunctionalStats } from "./report";
import { Gym } from "./gym";
import { Library } from "./library";
import { Logger, Rest, useDeadline, rebuildRecords } from "./logging";
import { Restore, Summary, Character, round } from "./report";
import { pounds, fieldsFor } from "./schema";
import { refreshViewport } from "./navigation";
import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  Anvil,
  House,
  Map as MapIcon,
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
  [
    Object.entries(l.values)
      .filter(([k, v]) => v && !setupKeys.includes(k) && k !== "station")
      .map(
        ([k, v]) =>
          v +
          " " +
          (k === "duration sec"
            ? "sec"
            : k === "lb" && l.mode === 4
              ? "stack selection"
              : k === "lb per dumbbell" && l.mode === 1
                ? "lb (one dumbbell)"
                : k),
      )
      .join(" · "),
    l.values.attachment
      ? [
          l.values.unit,
          attachments[l.values.attachment],
          l.values.pulley,
          l.values.position,
          l.values.cables + " cable(s)",
        ]
          .filter(Boolean)
          .join(" · ")
      : "",
  ]
    .filter(Boolean)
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
  const updates = useUpdates(d);
  useDeadline(active, d, save);
  const [finished, show] = useState("");
  function save() {
    render();
    local.save(d).then(
      () => fail(false),
      () => fail(true),
    );
  }
  function go(i: number) {
    setPage(i);
    refreshViewport();
    window.scrollTo(0, 0);
  }
  const exercise = (e: string) => d.exercises.find((x) => x.id === e)!;
  const offset =
    d.campaign === "adventure"
      ? 28
      : d.campaign === "classic"
        ? 21
        : d.campaign === "cable"
          ? 14
          : d.campaign === "forge"
            ? 7
            : 0;
  const routine = d.routines[offset + selected];
  const template = d.routineExercises.filter((i) => i.routine === routine.id);
  const enabled = (x: Entry) =>
    !exercise(x.exercise).archived && available(d, exercise(x.exercise));
  const plan = template.filter(
    (i) =>
      enabled(i) &&
      !(
        i.exercise === "recovery" &&
        i.circuit &&
        ["forge-hd-6-recovery", "forge-6-recovery"].includes(i.id) &&
        i.count === 1 &&
        i.target === "2"
      ),
  );

  const campaign = (
    <label>
      Campaign
      <select
        aria-label="Select campaign"
        value={d.campaign}
        onChange={(ev) => {
          d.campaign = ev.target.value as Data["campaign"];
          save();
        }}
      >
        <option value="adventure">The Functional Forge · Adventurers</option>
        <option value="classic">Adventurers · v0.1.6</option>
        <option value="cable">The Functional Forge · HOIST HD1900</option>
        <option value="forge">The Functional Forge</option>
        <option value="original">Original campaign</option>
      </select>
    </label>
  );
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
  function start(extra?: string) {
    if (!active) {
      const now = Date.now();
      d.sessions.push({
        id: id(),
        name: extra ? "Unscheduled activity" : routine.name,
        start: now,
        running: now,
        end: 0,
        elapsed: 0,
        rest: 0,
        guided: true,
        gym: d.gym,
        routine: extra ? undefined : routine.id,
        circuit:
          !extra && routine.circuit && plan.some((i) => i.circuit)
            ? { ...routine.circuit, id: id(), roundIds: [id()] }
            : undefined,
        items: extra
          ? [configure(entry(extra))]
          : plan.map((i) => ({
              ...i,
              sourceId: i.id,
              id: id(),
              ...(d.gym !== "bartolo" && i.estimated
                ? { distance: undefined, estimated: false }
                : {}),
              round: i.circuit ? 0 : undefined,
            })),
      });
      prepare(d, d.sessions.at(-1)!);
      save();
    }
    go(2);
  }
  function finish(s: Session) {
    const unfinished = s.items.filter(
      (i) => !i.replaced && !progress(d, i).done,
    );
    const warning = unfinished.length
      ? "Unfinished exercises (" +
        unfinished.length +
        "): " +
        unfinished
          .map(
            (i) =>
              exercise(i.exercise).name +
              " (" +
              (i.skip
                ? "skipped"
                : progress(d, i).credited + "/" + progress(d, i).target) +
              ")",
          )
          .join(", ") +
        ". Finish early and keep all logged work?"
      : "Finish this workout and save your summary?";
    if (s.end || !confirm(warning)) return;
    endRest(s);
    s.elapsed = elapsed(s);
    s.running = 0;
    s.end = Date.now();
    s.items.forEach((i) => {
      pauseWork(i);
      delete i.draft;
    });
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
              ) : d.routines[offset + i].rest ? (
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
          .filter((e) => !e.archived && available(d, e))
          .map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
      </select>
    );
  }
  function item(i: Entry, n: number, mode: "edit" | "view") {
    const e = exercise(i.exercise),
      Icon = e.type >= 3 ? Footprints : e.type === 1 ? Timer : Dumbbell;
    const fields = fieldsFor(e, i);
    const timed = fields[0] === "min";
    const editable = mode === "edit",
      functional = [1, 2, 3, 8].includes(tracking(e));
    const targetFields = (
      <>
        <div className="row">
          {(["load", "distance", "duration"] as const).map((k, j) => (
            <label key={k}>
              {["Load", "Trip ft", "Seconds"][j]}
              <input
                type="number"
                min="0"
                step="any"
                value={i[k] ?? ""}
                onChange={(ev) => {
                  i[k] = ev.target.value;
                  if (k === "distance") i.estimated = false;
                  save();
                }}
              />
            </label>
          ))}
        </div>
        {e.category === "Sled" && (
          <label>
            <input
              type="checkbox"
              checked={!!i.estimated}
              onChange={() => {
                i.estimated = !i.estimated;
                save();
              }}
            />
            Estimated distance
          </label>
        )}
      </>
    );
    return (
      <article key={i.id}>
        <div className="row">
          <small>{String(n + 1).padStart(2, "0")}</small>
          <b className="icon">
            <Icon />
          </b>
          <strong>
            {e.name}
            {e.id === "18" ? " · Walking" : e.id === "13" ? " · Seated" : ""}
            {i.optional ? " · Optional" : ""}
            {i.circuit ? " · Circuit" : ""}
          </strong>
          <span className="target">
            {i.skip
              ? "Skipped"
              : (i.count > 1 || !timed ? i.count + " × " : "") +
                i.target +
                (i.seconds
                  ? lateralHold(e.id)
                    ? " sec each side"
                    : " sec"
                  : e.id === "side"
                    ? " min each side"
                    : timed
                      ? " min"
                      : e.type === 2
                        ? e.category === "Carry" && !i.perSide
                          ? " combined"
                          : " / side"
                        : "")}
          </span>
        </div>
        {!editable && (i.distance || i.load || i.duration) && (
          <p>
            {i.load && i.load + " lb target "}
            {i.distance &&
              i.distance + " ft" + (i.estimated ? " estimated" : "")}{" "}
            {i.duration && i.duration + " sec"}
          </p>
        )}
        {editable && !enabled(i) && (
          <p>Unavailable · excluded from upcoming sessions</p>
        )}
        {editable && (
          <>
            {e.category === "Carry" && e.type === 2 && (
              <label>
                <input
                  type="checkbox"
                  checked={!!i.perSide}
                  onChange={() => {
                    i.perSide = !i.perSide;
                    save();
                  }}
                />
                Target per side (off = combined, balanced)
              </label>
            )}
            {routine.circuit && (
              <label>
                <input
                  type="checkbox"
                  checked={!!i.circuit}
                  onChange={() => {
                    i.circuit = !i.circuit;
                    save();
                  }}
                />
                Include in circuit
              </label>
            )}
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
                {i.seconds
                  ? "Seconds"
                  : timed
                    ? "Minutes"
                    : functional
                      ? "Target"
                      : "Reps"}
                <input
                  value={i.target}
                  onChange={(ev) => {
                    i.target = ev.target.value;
                    save();
                  }}
                />
              </label>
            </div>
            <details>
              <summary>Load, distance & time</summary>
              {targetFields}
            </details>
          </>
        )}
        {editable && (
          <div className="actions">
            {[-1, 1].map((delta) => (
              <button
                key={delta}
                disabled={!template[n + delta]}
                onClick={() => {
                  const rows = d.routineExercises,
                    a = rows.indexOf(i as (typeof rows)[number]),
                    b = rows.indexOf(template[n + delta]);
                  [rows[a], rows[b]] = [rows[b], rows[a]];
                  save();
                }}
              >
                {delta === 1 ? "Move down" : "Move up"}
              </button>
            ))}
            {picker((v) => {
              i.exercise = v;
              delete i.seconds;
              delete i.perSide;
              delete i.duration;
              delete i.load;
              delete i.distance;
              delete i.mode;
              delete i.estimated;
              if (v === "push" && d.gym === "bartolo") {
                i.distance = "30";
                i.estimated = true;
              }
              i.target =
                tracking(exercise(v)) === 6
                  ? "10"
                  : tracking(exercise(v)) === 0
                    ? "10–15"
                    : "easy";
              configure(i);
              delete i.draft;
              i.skip = false;
            }, "Replace")}
            <button
              onClick={() => {
                d.routineExercises = d.routineExercises.filter((x) => x !== i);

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
      <h1>{routine.rest && selected !== 4 ? "Rest day" : routine.name}</h1>
      {!routine.rest && (
        <p>
          <Clock3 /> {routine.minutes} min　
          <Dumbbell /> {plan.length} exercises
        </p>
      )}
      {!active && d.campaign === "forge" && d.gym === "bartolo" && (
        <button
          onClick={() => {
            d.campaign = "cable";
            save();
          }}
        >
          Switch to HOIST cable week
        </button>
      )}
      {d.campaign === "cable" && <small>Functional Forge · HOIST HD1900</small>}
      {adventurer(routine.id) && (
        <small>{adventurer(routine.id)} · Adventurers</small>
      )}
      {routine.rest && !active && picker(start, "Start unscheduled activity")}
      {(active || !routine.rest) && (
        <button className="gold" onClick={() => start()}>
          <Play fill="currentColor" />
          {active ? "Return to workout" : "Start workout"}
        </button>
      )}
    </section>
  );
  const edit = page === 1;
  const list = (
    <section>
      {edit && campaign}
      {edit && routine.circuit && (
        <CircuitSettings c={routine.circuit} save={save} />
      )}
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
              disabled={offset >= 21}
              checked={routine.rest}
              onChange={() => {
                routine.rest = !routine.rest;
                save();
              }}
            />{" "}
            {selected === 3 && offset < 21
              ? "Optional Wednesday rest"
              : "Rest day"}
          </label>
        </>
      )}
      {!routine.rest &&
        (edit ? template : plan).map((i, n) =>
          item(i, n, edit ? "edit" : "view"),
        )}
      {offset >= 7 && !routine.rest && (
        <p>
          {selected === 3 && offset < 21
            ? "Easy recovery · Use shorter holds, incline push-ups or rest."
            : "Moderate effort ·"}{" "}
          Leave 3–4 reps in reserve. Take extra recovery as needed.
        </p>
      )}
      {template.length !== plan.length && !routine.rest && (
        <p>
          {template.length - plan.length} unavailable or archived movements
          excluded. Edit the plan to substitute.
        </p>
      )}
      {edit && !routine.rest && (
        <>
          {picker(
            (v) =>
              d.routineExercises.push({
                ...configure(entry(v)),
                routine: routine.id,
              }),
            "+ Add exercise",
          )}
          <button className="gold" onClick={() => start()}>
            {active ? "Return to workout" : "Start workout"}
          </button>
        </>
      )}
    </section>
  );
  const weeklyPanel = (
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
                MapIcon,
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
          <small>v0.1.7</small>
        </div>
      </header>
      <main>
        {updates.notice}
        {error && (
          <button onClick={save}>
            Save failed. Tap to retry before closing.
          </button>
        )}
        {page !== 0 && !(page === 2 && active) && <h1>{pages[page]}</h1>}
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
                {weeklyPanel}
                <section>
                  <h2>Functional Training</h2>
                  <FunctionalStats d={d} sessions={done} />
                </section>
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
            <Guided
              s={active}
              d={d}
              save={save}
              details={details}
              elapsed={clock(elapsed(active))}
              finish={() => finish(active)}
            />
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
                    {i.round !== undefined
                      ? "Round " + (i.round + 1) + " · "
                      : ""}
                    {exercise(i.exercise).name}
                    {s.guided
                      ? " · " + progress(d, i).status
                      : i.skip
                        ? " · Skipped"
                        : ""}
                    <Logger
                      d={d}
                      save={save}
                      s={s}
                      i={i}
                      fields={fieldsFor(exercise(i.exercise), i)}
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
            {weeklyPanel}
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
                const bests = Array.from(
                  new Map(
                    d.records
                      .filter((r) => r.exercise === e.id)
                      .map((r) => [r.scope, r]),
                  ).values(),
                );
                const best = bests.at(-1);
                const bestMode = logs.find((l) => l.id === best?.log)?.mode;
                return history.length ? (
                  <details key={e.id}>
                    <summary>
                      {e.name}{" "}
                      {best && (
                        <>
                          <Trophy />{" "}
                          {best.performance
                            ? best.performance.amount +
                              " " +
                              best.performance.unit +
                              " " +
                              (best.performance.side ?? "")
                            : round(
                                best.selection ?? best.weight * pounds,
                              )}{" "}
                          {best.performance
                            ? ""
                            : bestMode === 4
                              ? "selection"
                              : "lb"}
                          {logs.find((l) => l.id === best.log)?.mode === 0
                            ? " each"
                            : ""}
                        </>
                      )}
                    </summary>
                    {bests.map((r) => {
                      const l = logs.find((l) => l.id === r.log)!;
                      return (
                        <p key={r.id}>
                          {d.gyms.find((g) => g.id === l.gym)?.name} ·{" "}
                          {
                            d.equipment.find((g) => g.id === (l.gear ?? e.gear))
                              ?.name
                          }{" "}
                          ·{" "}
                          {l.mode === undefined
                            ? "Legacy · unspecified"
                            : modes[l.mode]}{" "}
                          ·{" "}
                          {l.values.attachment && (
                            <>
                              {attachments[l.values.attachment]} ·{" "}
                              {l.values.pulley} {l.values.position} ·{" "}
                              {l.values.cables} cables ·{" "}
                              {l.values["stack selection"]} {l.values.unit}{" "}
                              ·{" "}
                            </>
                          )}
                          {r.stackSide}{" "}
                          {r.performance
                            ? r.performance.amount +
                              " " +
                              r.performance.unit +
                              " " +
                              (r.performance.side ?? "")
                            : round(r.selection ?? r.weight * pounds)}{" "}
                          {r.performance
                            ? ""
                            : l.mode === 4 && !r.verified
                              ? "selection"
                              : "lb"}
                        </p>
                      );
                    })}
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
              <details>
                <summary>Gauntlet recovery &amp; rounds</summary>
                <CircuitSettings
                  c={d.routines[d.campaign === "classic" ? 27 : 34].circuit!}
                  save={save}
                />
                <p>
                  Only the round timer runs at a round boundary. No automatic
                  rest before cooldown.
                </p>
              </details>
              <details>
                <summary>Exercise preferences</summary>
                <label>
                  <input
                    type="checkbox"
                    checked={d.noLunges}
                    onChange={() => {
                      d.noLunges = !d.noLunges;
                      save();
                    }}
                  />{" "}
                  Exclude all lunges
                </label>
                <p>
                  Skip painful movements. Choose comfortable walking, mobility
                  or rest only if suitable.
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={d.anchorChecked}
                    onChange={() => {
                      d.anchorChecked = !d.anchorChecked;
                      save();
                    }}
                  />{" "}
                  I verified a safe rated band anchor at Bartolo Forte
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={d.anatomical}
                    onChange={() => {
                      d.anatomical = !d.anatomical;
                      save();
                    }}
                  />{" "}
                  Standard anatomy by default
                </label>
                <label>
                  Exclude a movement
                  <select
                    value=""
                    onChange={(ev) => {
                      d.exclusions.push(ev.target.value);
                      save();
                    }}
                  >
                    <option disabled value="">
                      Choose exercise
                    </option>
                    {d.exercises
                      .filter((e) => !d.exclusions.includes(e.id))
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          Exclude · {e.name}
                        </option>
                      ))}
                  </select>
                </label>
                {d.exclusions.map((id) => (
                  <button
                    key={id}
                    onClick={() => {
                      d.exclusions = d.exclusions.filter((x) => x !== id);
                      save();
                    }}
                  >
                    Allow {exercise(id).name}
                  </button>
                ))}
              </details>
              {updates.controls}
              <p>
                Data stays in this browser. Export before clearing site data.
              </p>
              <div className="actions">
                <button onClick={() => download(d, false)}>Export CSV</button>
                <button onClick={() => download(d, true)}>Export JSON</button>
              </div>
              <Restore />
            </section>
            <Gym d={d} save={save} />
            <Library d={d} save={save} />
          </>
        )}
      </main>
    </>
  );
}
