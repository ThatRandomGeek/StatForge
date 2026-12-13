import { weight, pounds, type Data } from "./schema";
import { useEffect, useState } from "react";
import { id, type Session, type Entry, type Log } from "./data";
import type { Props } from "./library";
export function Rest({ d, save }: Props) {
  return (
    <>
      <div className="actions">
        {[30, 60, 90, 120].map((n) => (
          <button
            aria-pressed={d.seconds === n}
            key={n}
            onClick={() => {
              d.seconds = n;
              save();
            }}
          >
            {n}s
          </button>
        ))}
      </div>
      <label>
        Rest timer (seconds)
        <input
          type="number"
          min="0"
          value={d.seconds || ""}
          onChange={(ev) => {
            d.seconds = Math.max(0, +ev.target.value);
            save();
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={d.auto}
          onChange={() => {
            d.auto = !d.auto;
            save();
          }}
        />
        Auto-start rest
      </label>
      {"vibrate" in navigator && (
        <label>
          <input
            type="checkbox"
            checked={d.buzz}
            onChange={() => {
              d.buzz = !d.buzz;
              save();
            }}
          />
          Vibrate when visible
        </label>
      )}
      <label>
        Weight step (lb)
        <input
          type="number"
          min="0.01"
          step="any"
          key={d.increment}
          defaultValue={d.increment}
          onBlur={(ev) => {
            d.increment = +ev.target.value > 0 ? +ev.target.value : 5;
            ev.target.value = String(d.increment);
            save();
          }}
        />
      </label>
    </>
  );
}
export function useDeadline(active: Session | undefined, buzz: boolean) {
  const deadline = active?.rest;
  const [, tick] = useState(0);
  useEffect(() => {
    if (!active) return;
    function refresh() {
      tick((t) => t + 1);
      if (
        deadline &&
        Date.now() >= deadline &&
        Date.now() - deadline < 1200 &&
        buzz &&
        !document.hidden &&
        !notified
      ) {
        notified = true;
        navigator.vibrate?.(250);
      }
    }
    let notified = false;
    const timer = setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active, deadline, buzz]);
}
export function Logger({
  d,
  save,
  s,
  i,
  fields,
  current,
  details,
}: {
  s: Session;
  i: Entry;
  fields: string[];
  current: Log[];
  details: (l: Log) => string;
} & Props) {
  const [edit, setEdit] = useState<Log>();
  const timed = fields[0] === "min";
  const draft = {
    ...(edit?.values ?? i.draft ?? current.at(-1)?.values ?? {}),
  };
  for (const k of ["kg", "kg per dumbbell"])
    if (k in draft) {
      draft[k.replace("kg", "lb")] = draft[k] ? String(+draft[k] * pounds) : "";
      delete draft[k];
    }
  function change(k: string, v: string) {
    const values = { ...draft, [k]: v };
    if (edit) setEdit({ ...edit, values });
    else {
      i.draft = values;
      save();
    }
  }
  const cardio = d.exercises.find((x) => x.id === i.exercise)!.type >= 3;
  return (
    <>
      {current.map((l, j) => (
        <div className="record" key={l.id}>
          <span>
            ✓ {j + 1} · {details(l)}
          </span>
          <button onClick={() => setEdit(l)}>Edit set</button>
          <button
            onClick={() => {
              if (s.end && !confirm("Remove this set from history?")) return;
              d.sets = d.sets.filter((x) => x !== l);
              d.cardio = d.cardio.filter((x) => x !== l);
              if (s.end) rebuildRecords(d);
              if (edit?.id === l.id) setEdit(undefined);
              save();
            }}
          >
            Undo
          </button>
        </div>
      ))}
      {!i.skip && (!s.end || edit) && (
        <form
          className={timed ? "" : "quick"}
          onSubmit={(ev) => {
            ev.preventDefault();
            const values = Object.fromEntries(
              fields.map((k) => [k, draft[k] ?? ""]),
            );
            if (edit) {
              current.find((l) => l.id === edit.id)!.values = values;
              if (s.end) rebuildRecords(d);
              setEdit(undefined);
            } else {
              (cardio ? d.cardio : d.sets).push({
                id: id(),
                session: s.id,
                item: i.id,
                exercise: i.exercise,
                values,
              });
              if (!cardio && d.auto && d.seconds)
                s.rest = Date.now() + 1000 * d.seconds;
              delete i.draft;
            }
            save();
          }}
        >
          {fields.map((k, j) => {
            const reps = k.includes("reps"),
              step = reps ? 1 : d.increment;
            function control(sign: number) {
              return (
                <button
                  type="button"
                  aria-label={(sign === 1 ? "Increase " : "Decrease ") + k}
                  onClick={() =>
                    change(
                      k,
                      String(
                        Math.max(
                          reps ? 1 : 0,
                          +((Number(draft[k]) || 0) + step * sign).toFixed(4),
                        ),
                      ),
                    )
                  }
                >
                  {sign === 1 ? "+" : "−"}
                </button>
              );
            }
            return (
              <div key={k} className="field">
                <label htmlFor={i.id + j}>{k}</label>
                <div className="step">
                  {!timed && control(-1)}
                  <input
                    aria-label={k}
                    id={i.id + j}
                    value={draft[k] ?? ""}
                    onChange={(ev) => change(k, ev.target.value)}
                    type="number"
                    inputMode={reps ? "numeric" : "decimal"}
                    required={j === 0 || reps}
                    min={reps ? 1 : j === 0 ? 0.01 : 0}
                    step={reps ? 1 : "any"}
                    placeholder={!timed && !reps ? "0" : undefined}
                  />
                  {!timed && control(1)}
                </div>
              </div>
            );
          })}
          <button className="gold">
            {edit
              ? "Save changes"
              : current.length >= i.count
                ? "Add extra set"
                : timed
                  ? "Log time"
                  : "Log set"}
          </button>
          {edit && (
            <button type="button" onClick={() => setEdit(undefined)}>
              Cancel edit
            </button>
          )}
        </form>
      )}
    </>
  );
}

// Records store kilograms for compatibility with v0.1.0. Reuse IDs for surviving records.
export function rebuildRecords(d: Data) {
  const finished = new Set(d.sessions.filter((s) => s.end).map((s) => s.id));
  const previous = new Map(d.records.map((r) => [r.log, r.id]));
  const best = new Map<string, number>();
  d.records = [];
  for (const l of d.sets) {
    if (!finished.has(l.session)) continue;
    const kg = weight(l.values) / pounds;
    if (kg > (best.get(l.exercise) ?? 0)) {
      best.set(l.exercise, kg);
      d.records.push({
        id: previous.get(l.id) ?? id(),
        exercise: l.exercise,
        log: l.id,
        weight: kg,
      });
    }
  }
}
