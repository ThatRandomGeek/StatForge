import { hero } from "./adventure";
import { endRest, pending, beginRest } from "./recovery";
import { refreshViewport } from "./navigation";
import { useLayoutEffect, useRef, useState } from "react";
import {
  ListChecks,
  ChevronLeft,
  ChevronRight,
  ArrowLeftRight,
  Check,
  ZoomIn,
} from "lucide-react";
import { entry, type Entry, type Log, type Session } from "./data";
import { configure, lateralHold, body } from "./bodyweight";
import { fieldsFor } from "./schema";
import { cables } from "./cable";
import { available, safety, tracking } from "./catalog";
import {
  addRound,
  advance,
  adjacent,
  logsFor,
  order,
  pauseWork,
  progress,
  recount,
} from "./completion";
import { Logger, Rest, submissions } from "./logging";
import { Summary } from "./report";
import { guide, type Props } from "./library";
import { Guidance } from "./gym";
import { Illustration, starting } from "./illustration";
import { distance, round } from "./metrics";

type Active = Props & { s: Session };
export function Guided({
  d,
  s,
  save,
  finish,
  elapsed,
  details,
}: Active & {
  finish: () => void;
  elapsed: string;
  details: (l: Log) => string;
}) {
  const [recurring, setRecurring] = useState(false);
  const character = hero(s.routine);
  const [anatomical, toggle] = useState(d.anatomical);
  const avatar = anatomical ? "" : character;
  const [overview, show] = useState(false);
  const guideModal = useRef<HTMLDialogElement>(null);
  const [choice, choose] = useState<{
    action: "Add" | "Substitute";
    cursor?: string;
  }>();
  const picking = choice?.cursor === s.cursor ? choice?.action : undefined;
  const pick = (action?: "Add" | "Substitute") => {
    setRecurring(false);
    choose(action ? { action, cursor: s.cursor } : undefined);
  };
  const remaining = s.restPaused ?? Math.max(0, s.rest - Date.now());
  const recovering = !!(s.recoveryFrom && remaining);
  const current = s.items.find((i) => i.id === s.cursor);
  const exercise = (i: Entry) => d.exercises.find((e) => e.id === i.exercise)!;
  const title = (i: Entry) =>
    (i.round !== undefined ? "Round " + (i.round + 1) + " · " : "") +
    exercise(i).name;
  const status = (i: Entry) => progress(d, i);
  const index = current ? s.items.indexOf(current) : s.items.length;
  const prev = s.items[index - 1];
  const notice = s.items.find((i) => i.id === s.notice);
  const total = s.items.length,
    complete = s.items.filter((i) => status(i).done).length;
  const next = current && adjacent(d, s, current);
  const e = current && exercise(current),
    g = e && guide(e);
  const template = current?.sourceId
    ? d.routineExercises.find(
        (row) =>
          row.id === current.sourceId &&
          row.routine === s.routine &&
          row.exercise === current.exercise,
      )
    : undefined;
  const logs = current ? logsFor(d, current) : [];
  const p = current && progress(d, current, logs);
  const old = d.sessions
    .filter((x) => !!x.end)
    .reverse()
    .find((x) =>
      [...d.sets, ...d.cardio].some(
        (l) => l.session === x.id && l.exercise === e?.id,
      ),
    );
  const last = old
    ? [...d.sets, ...d.cardio].filter(
        (l) => l.session === old.id && l.exercise === e?.id,
      )
    : [];
  function go(i?: Entry) {
    if (current) pauseWork(current);
    if (s.rest || s.restPaused) endRest(s);
    s.cursor = i?.id ?? "review";
    delete s.notice;
    show(false);
    pick(undefined);
    save();
  }
  function rest(action: number | "pause" | "skip") {
    const r = pending(s);
    if (r && typeof action === "number") r.extended += action;
    if (action === "skip") {
      if (current) submissions.delete(current);
      endRest(s);
    } else if (action === "pause") {
      if (s.restPaused) {
        s.rest = Date.now() + s.restPaused;
        delete s.restPaused;
      } else {
        s.restPaused = remaining;
        s.rest = 0;
      }
    } else if (s.restPaused) s.restPaused += action * 1000;
    else s.rest += action * 1000;
    save();
  }
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    refreshViewport();
  }, [s.cursor, overview, recovering]);

  useLayoutEffect(() => {
    if (picking)
      document
        .querySelector(".replacement")
        ?.scrollIntoView({ block: "center" });
  }, [picking]);
  const summary = (
    <div className="exercise-list">
      {s.items.map((i, n) => {
        const info = status(i);
        return (
          <button
            key={i.id}
            onClick={() => go(i)}
            aria-current={i === current ? "step" : undefined}
          >
            <span>
              {n + 1}. {title(i)}
            </span>
            <small>
              {info.status} · {info.credited}/{info.target}
            </small>
          </button>
        );
      })}
    </div>
  );
  return (
    <div className="guided">
      <section className="training-head">
        <div className="row">
          <strong>{s.name}</strong>
          <time>{elapsed}</time>
        </div>
        <progress
          max={Math.max(1, total)}
          value={complete}
          aria-label="Completed exercises"
        />
        <div className="row">
          <span>
            {current
              ? "Exercise " + (index + 1) + " / " + total
              : complete + " / " + total + " done"}
          </span>
          <button
            aria-label="Overview"
            onClick={() => {
              show(!overview);
              pick(undefined);
            }}
          >
            <ListChecks />
            {overview ? "Close" : "Overview"}
          </button>
          <button
            onClick={() => {
              if (s.running) {
                s.elapsed += Date.now() - s.running;
                s.running = 0;
                s.items.forEach(pauseWork);
                if (s.rest > Date.now()) {
                  s.resumeRecovery = true;
                  s.restPaused = s.rest - Date.now();
                  s.rest = 0;
                }
              } else {
                s.running = Date.now();
                if (s.resumeRecovery && s.restPaused) {
                  s.rest = s.running + s.restPaused;
                  delete s.restPaused;
                }
                delete s.resumeRecovery;
              }
              save();
            }}
          >
            {s.running ? "Pause" : "Resume"}
          </button>
          <button className="finish" title="Finish Workout" onClick={finish}>
            Finish
          </button>
        </div>
        {!!remaining && (
          <div className="row restbar">
            <b>
              {pending(s)?.kind === "round"
                ? "Round recovery"
                : pending(s)?.kind === "transition"
                  ? "Transition"
                  : "Rest"}{" "}
              {Math.ceil(remaining / 1000)}s
            </b>
            <button onClick={() => rest(15)}>+15s</button>
            <button onClick={() => rest(30)}>+30s</button>
            <button onClick={() => rest("pause")}>
              {s.restPaused ? "Resume rest" : "Pause rest"}
            </button>
            <button onClick={() => rest("skip")}>Skip rest</button>
          </div>
        )}
      </section>
      {overview ? (
        <section>
          <h2>Workout overview</h2>
          {summary}
          <button onClick={() => go()}>Review workout</button>
        </section>
      ) : (
        <>
          {notice && (
            <button className="notice" onClick={() => go(notice)}>
              <Check />
              {exercise(notice).name} · {status(notice).status}{" "}
              {status(notice).credited}/{status(notice).target}
            </button>
          )}
          {s.circuit && (
            <p className="roundline">
              {s.circuit.completed} of {s.circuit.target} rounds complete{" "}
              {current?.round !== undefined
                ? " · Round " + (current.round + 1)
                : ""}
            </p>
          )}
          {current && e && g && p ? (
            <article className="page" key={current.id}>
              <div className="exercise-top">
                <button
                  className="diagram"
                  aria-label="Open exercise guide"
                  onClick={() => guideModal.current?.showModal()}
                >
                  <Illustration e={g} character={avatar} />
                  <ZoomIn />
                </button>
                <div>
                  <small>
                    {character && <>{character} · </>}
                    {p.status} {current.optional ? "· Optional" : ""}
                  </small>
                  <h2>
                    <strong>{e.name}</strong>
                  </h2>
                  <span>
                    {p.credited} of {p.target} {p.unit} completed
                    {logs.length > p.credited &&
                      (p.done
                        ? " · " + (logs.length - p.credited) + " extra"
                        : " · Next: " + p.nextSide)}
                  </span>
                  <p>
                    {current.target}
                    {current.seconds
                      ? lateralHold(e.id)
                        ? " sec each side"
                        : " sec"
                      : e.id === "side"
                        ? " min each side"
                        : e.type === 2 && e.category !== "Carry"
                          ? " / side"
                          : fieldsFor(e)[0] === "min"
                            ? " min"
                            : ""}
                    {current.distance
                      ? " · " +
                        current.distance +
                        " ft" +
                        (current.estimated ? " est." : "")
                      : ""}
                    {current.duration ? " · " + current.duration + "s" : ""}
                  </p>
                  {(e.id === "anti" ||
                    (e.category === "Carry" && e.type === 2) ||
                    (current.seconds && lateralHold(e.id))) && (
                    <p>
                      {current.sideTargets
                        ? "Target L " +
                          current.sideTargets.left +
                          " / R " +
                          current.sideTargets.right
                        : current.perSide || e.id === "anti"
                          ? current.count + " each side"
                          : "Both sides combined"}{" "}
                      · L {p.left} / R {p.right}
                    </p>
                  )}
                </div>
              </div>
              <div className="muscles">
                <span>Primary · {g.primary || "—"}</span>
                <span>Secondary · {g.secondary || "—"}</span>
              </div>
              <dialog ref={guideModal} aria-label="Exercise guide">
                <button
                  className="close"
                  onClick={() => guideModal.current?.close()}
                >
                  Close guide
                </button>
                <h2>{e.name}</h2>
                {character && (
                  <button
                    aria-pressed={anatomical}
                    onClick={() => toggle(!anatomical)}
                  >
                    {anatomical ? "Show " + character : "Show standard anatomy"}
                  </button>
                )}
                {cables[e.id] && (
                  <>
                    <h3>1 · Start</h3>
                    <Illustration e={g} initial character={avatar} />
                    <p>
                      {cables[e.id].pair ? "Two cables" : "One cable"} ·{" "}
                      {cables[e.id].exercise.type === 2
                        ? "Work each side"
                        : "Both sides"}{" "}
                      · {cables[e.id].height} pulley
                    </p>
                    <p>{cables[e.id].start}</p>
                    <h3>2 · {e.id === "anti" ? "Hold" : "Finish"}</h3>
                  </>
                )}
                <Illustration e={g} character={avatar} />
                <p>
                  Primary · {g.primary || "Unspecified"} <br />
                  Secondary · {g.secondary || "Unspecified"}
                </p>
                {!cables[e.id] && (
                  <>
                    <b>Starting position</b>
                    <p>{starting(e.id)}</p>
                  </>
                )}
                <b>Movement</b>
                <p>
                  {cables[e.id]?.exercise.cue ||
                    g.cue ||
                    "Use your saved exercise instructions."}
                </p>
                <p>Avoid · {g.mistake || "Rushing the movement."}</p>
                <Guidance d={d} e={e} />
                {e.image && (
                  <img
                    className="preview"
                    src={e.image}
                    alt={e.name + " reference"}
                  />
                )}
              </dialog>
              {(s.routine === "forge-3" || s.routine === "forge-hd-3") &&
                body[e.id] && (
                  <p>
                    Easy recovery · Choose the low end, shorten holds or skip.
                    Keep 3–4 reps in reserve.
                  </p>
                )}
              {e.gear === "shrug" || e.id === "stepup" ? (
                <p>{safety(e)}</p>
              ) : null}
              {last.length > 0 && (
                <details className="previous">
                  <summary>Previous · {details(last.at(-1)!)}</summary>
                  {last.map((l) => (
                    <p key={l.id}>
                      {l.values.attachment &&
                        d.equipment.find((x) => x.id === l.gear)?.name}{" "}
                      {details(l)}
                    </p>
                  ))}
                </details>
              )}
              {logs.length > 0 &&
                ["Sled", "Carry"].includes(e.category ?? "") && (
                  <p className="aggregate">
                    {[
                      fieldsFor(e).includes("trips") &&
                        round(logs.reduce((n, l) => n + distance(l), 0)) +
                          " ft total",
                      fieldsFor(e).includes("duration sec") &&
                        round(
                          logs.reduce(
                            (n, l) => n + Number(l.values["duration sec"] || 0),
                            0,
                          ),
                        ) + "s work",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              {cables[e.id] && (
                <p className="cable-tip">
                  {cables[e.id].start} {cables[e.id].exercise.cue}
                </p>
              )}
              {recovering && !p.resolved ? (
                <p>
                  Recovery · Skip rest when ready or wait for the countdown.
                </p>
              ) : null}
              {!s.running && <p>Workout paused. Resume to continue.</p>}
              <fieldset disabled={!s.running || !!s.afterRest}>
                <Logger
                  d={d}
                  save={save}
                  s={s}
                  i={current}
                  fields={fieldsFor(e, current)}
                  current={logs}
                  details={details}
                  blocked={recovering}
                />
                <div className="turn">
                  <button
                    aria-label="Previous Exercise"
                    disabled={!prev}
                    onClick={() => go(prev)}
                  >
                    <ChevronLeft />
                    Previous
                  </button>
                  {!p.resolved && (
                    <button
                      onClick={() => {
                        pauseWork(current);
                        current.skip = true;
                        advance(d, s, current, false);
                        save();
                      }}
                    >
                      Skip
                    </button>
                  )}
                  {current.skip && (
                    <button
                      onClick={() => {
                        current.skip = false;
                        save();
                      }}
                    >
                      Restore
                    </button>
                  )}
                  {!p.resolved && (
                    <button onClick={() => pick("Substitute")}>
                      <ArrowLeftRight />
                      Substitute
                    </button>
                  )}
                </div>
                <button
                  disabled={!p.resolved}
                  className="next"
                  onClick={() => go(next)}
                >
                  {next ? "Next · " + title(next) : "Review workout"}
                  <ChevronRight />
                </button>
              </fieldset>
            </article>
          ) : (
            <section>
              <Summary d={d} s={s} duration={elapsed} save={save} />
              <p>Review or correct your efforts before finishing.</p>
              {summary}
              <button className="gold" onClick={finish}>
                Finish Workout
              </button>
            </section>
          )}
          <section className="tools">
            {picking && (
              <div className="replacement">
                {picking === "Substitute" && (
                  <>
                    <small>
                      {recurring
                        ? "This workout and future sessions"
                        : "This workout only"}{" "}
                      · Remaining work
                    </small>
                    {template && (
                      <label>
                        <input
                          type="checkbox"
                          checked={recurring}
                          onChange={(ev) => setRecurring(ev.target.checked)}
                        />{" "}
                        Also update future workouts in this routine
                      </label>
                    )}
                  </>
                )}
                <select
                  autoFocus
                  aria-label={picking + " exercise"}
                  value=""
                  onChange={(ev) => {
                    const x = d.exercises.find(
                      (x) => x.id === ev.target.value,
                    )!;
                    const sub = picking === "Substitute" && current;
                    const i = entry(
                      x.id,
                      sub
                        ? Math.max(1, status(sub).target - status(sub).credited)
                        : 1,
                      tracking(x) === 6
                        ? "10"
                        : tracking(x) === 0
                          ? "10–15"
                          : "easy",
                    );
                    configure(i);
                    if (x.category === "Carry" || x.id === "ballmarch")
                      i.duration = "20";
                    if (x.id === "push" && s.gym === "bartolo") {
                      i.distance = "30";
                      i.estimated = true;
                    }
                    if (tracking(x) === 4 && !body[x.id]) i.target = "10";
                    if (tracking(x) === 5 && !i.seconds) i.target = "1";
                    if (sub) {
                      if (
                        i.seconds &&
                        lateralHold(i.exercise) &&
                        sub.seconds &&
                        lateralHold(sub.exercise)
                      ) {
                        const prior = status(sub);
                        i.sideTargets = {
                          left: Math.max(
                            0,
                            (sub.sideTargets?.left ?? sub.count) - prior.left,
                          ),
                          right: Math.max(
                            0,
                            (sub.sideTargets?.right ?? sub.count) - prior.right,
                          ),
                        };
                        i.count = sub.count;
                      }
                      i.sourceId = sub.sourceId;
                      i.optional = sub.optional;
                      const replaceTarget = (row: Entry) => {
                        Object.assign(row, {
                          exercise: x.id,
                          target: i.target,
                          seconds: i.seconds,
                          perSide: i.perSide,
                          load: undefined,
                          mode: undefined,
                          distance: i.distance,
                          duration: i.duration,
                          estimated: i.estimated,
                        });
                      };
                      if (recurring && template) replaceTarget(template);
                      if (sub.sourceId && sub.round !== undefined) {
                        for (const future of s.items.slice(index + 1)) {
                          if (
                            future.sourceId === sub.sourceId &&
                            future.exercise === sub.exercise &&
                            !future.draft &&
                            !future.work &&
                            status(future).status === "Not started"
                          )
                            replaceTarget(future);
                        }
                      }
                      sub.replaced = i.id;
                      i.substituteOf = sub.id;
                      i.circuit = sub.circuit;
                      i.round = sub.round;
                      s.items.splice(index + 1, 0, i);
                    } else s.items.push(i);
                    go(i);
                  }}
                >
                  <option value="" disabled>
                    {picking} exercise
                  </option>
                  {d.exercises
                    .filter(
                      (x) =>
                        !x.archived &&
                        available(d, x) &&
                        (picking !== "Substitute" || x.id !== e?.id),
                    )
                    .sort((a, b) => {
                      if (picking !== "Substitute") return 0;
                      const preference = (x: typeof a) => {
                        if (!s.routine?.startsWith("quest-v7-")) return 0;
                        const area = g?.primary ?? "";
                        if (
                          ["Quads", "Hamstrings", "Glutes", "Calves"].includes(
                            area,
                          )
                        )
                          return (
                            Number(
                              ["legext", "legcurl", "push", "dbcalf"].includes(
                                x.id,
                              ),
                            ) * 2
                          );
                        if (guide(x).primary !== area) return 0;
                        if (["Biceps", "Triceps"].includes(area))
                          return Number(!!cables[x.id]);
                        if (area === "Back")
                          return Number(
                            !!cables[x.id] || ["lat", "row"].includes(x.gear),
                          );
                        if (area === "Core")
                          return Number(!!cables[x.id] || x.gear === "0");
                        if (["Chest", "Shoulders"].includes(area))
                          return Number(!!cables[x.id] || x.gear === "1");
                        return 0;
                      };
                      const score = (x: typeof a) =>
                        preference(x) +
                        Number(guide(x).primary === g?.primary) * 5 +
                        Number(
                          !!cables[x.id] &&
                            cables[x.id].pattern ===
                              cables[e?.id ?? ""]?.pattern,
                        ) *
                          4 +
                        Number(x.difficulty !== "Intermediate") +
                        Number(!!cables[x.id] && d.campaign === "cable") +
                        Number(!!x.category && x.category === e?.category);
                      return score(b) - score(a);
                    })
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
                <button onClick={() => pick()}>Cancel</button>
              </div>
            )}
            <div className="actions">
              <button disabled={!s.running} onClick={() => pick("Add")}>
                + Add exercise
              </button>
              {s.circuit && s.circuit.completed >= s.circuit.target && (
                <button
                  onClick={() => {
                    const first = addRound(s);
                    order(s);
                    go(first);
                  }}
                >
                  Add optional round
                </button>
              )}
            </div>
            <details>
              <summary>
                Logging settings · {d.auto ? d.seconds + "s" : "rest off"}
              </summary>
              {current && s.running && !remaining && !current.work?.since && (
                <button
                  onClick={() => {
                    beginRest(s, current, "manual", d.seconds || 60);
                    save();
                  }}
                >
                  Rest now
                </button>
              )}
              <Rest d={d} save={save} />
              {current &&
                !logs.length &&
                !current.circuit &&
                !current.substituteOf &&
                !current.replaced && (
                  <button
                    disabled={!s.running}
                    onClick={() => {
                      if (
                        !confirm(
                          "Remove this unlogged exercise from this workout?",
                        )
                      )
                        return;
                      s.items.splice(index, 1);
                      recount(d, s);
                      go(next);
                    }}
                  >
                    Remove exercise
                  </button>
                )}
            </details>
          </section>
        </>
      )}
    </div>
  );
}
