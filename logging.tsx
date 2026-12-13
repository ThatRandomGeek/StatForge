import { description, load, progression, progressNote } from "./metrics";
import { paired } from "./library";
import { modes, resistance, tracking } from "./catalog";
import { extraFields, requiredFields } from "./schema";
import { pounds, type Data } from "./schema";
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
  const e = d.exercises.find((x) => x.id === i.exercise)!;
  const method = tracking(e),
    functional = [1, 2, 3, 8].includes(method),
    timed = fields[0] === "min";
  const carry = e.category === "Carry",
    sled = e.category === "Sled";
  const [editingMode, setMode] = useState<number>();
  const mode = editingMode ?? edit?.mode ?? i.mode ?? resistance(e);
  const [corrected, mark] = useState<boolean>();
  const estimated =
    corrected ??
    edit?.estimated ??
    i.estimated ??
    (sled && s.gym === "bartolo");
  const defaults: Log["values"] = {};
  if ((sled || carry) && functional) {
    if (method !== 1) {
      defaults["ft per trip"] =
        i.distance ?? (sled && s.gym === "bartolo" ? "30" : "");
      defaults.trips = "1";
    }
    if (carry)
      defaults.implements = ["farmer", "front", "hold"].includes(e.id)
        ? "2"
        : "1";
  }
  if (i.duration && fields.includes("duration sec"))
    defaults["duration sec"] = i.duration;
  if (i.load && fields.some((k) => k.includes("lb")))
    defaults[fields.find((k) => k.includes("lb"))!] = i.load;
  const prev = { ...current.at(-1)?.values };
  for (const k of ["RIR", "RPE", "technique", "notes"]) delete prev[k];

  const draft = {
    ...defaults,
    ...(edit?.values ?? i.draft ?? prev),
  };
  const loadKey = fields.includes("lb per dumbbell") ? "lb per dumbbell" : "lb";
  if ("stack selection" in draft) {
    draft[loadKey] = draft["stack selection"];
    delete draft["stack selection"];
  }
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
  const cardio = e.type >= 3;
  const showMode = !functional && !timed;
  return (
    <>
      {current.map((l, j) => (
        <div className="record" key={l.id}>
          <span>
            ✓ {j + 1} · {details(l)}
          </span>
          {!s.end && j === current.length - 1 && (
            <small className="logmeta">{progressNote(d, l)}</small>
          )}
          {!timed && <small className="logmeta">{description(l)}</small>}
          {!s.end && j === current.length - 1 && progression(l, i.target) && (
            <p>{progression(l, i.target)}</p>
          )}
          <button
            onClick={() => {
              setEdit(l);
              setMode(undefined);
              mark(undefined);
            }}
          >
            Edit set
          </button>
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
              [...fields, ...extraFields.filter((k) => draft[k])].map((k) => [
                k,
                draft[k] ?? "",
              ]),
            );
            if (mode === 4 && loadKey in values) {
              values["stack selection"] = values[loadKey];
              delete values[loadKey];
            }
            const measurement = {
              values,
              mode,
              method,
              gear: e.gear,
              gym: s.gym ?? d.gym,
              implements:
                carry && values.implements
                  ? +values.implements
                  : mode === 0 && paired(e)
                    ? 2
                    : 1,
              estimated: sled ? estimated : undefined,
            };
            if (edit) {
              Object.assign(
                current.find((l) => l.id === edit.id)!,
                measurement,
                { gym: edit.gym ?? measurement.gym },
              );
              mark(undefined);
              setMode(undefined);
              if (s.end) rebuildRecords(d);
              setEdit(undefined);
            } else {
              (cardio ? d.cardio : d.sets).push({
                id: id(),
                session: s.id,
                item: i.id,
                exercise: i.exercise,
                ...measurement,
                interval: method === 8 ? id() : undefined,
                round:
                  i.round !== undefined
                    ? s.circuit?.roundIds?.[i.round]
                    : undefined,
              });
              const rest = i.circuit
                ? s.circuit?.between
                : values["rest sec"]
                  ? +values["rest sec"]
                  : d.seconds;
              if (!cardio && d.auto && rest) s.rest = Date.now() + rest * 1000;
              delete i.draft;
            }
            save();
          }}
        >
          {edit && edit.mode === undefined && (
            <p>
              Legacy entry · Confirm the resistance method before saving. The
              original load had no explicit method.
            </p>
          )}
          {showMode && (
            <label className="full">
              Resistance mode
              <select
                value={mode}
                onChange={(ev) => {
                  const n = +ev.target.value;
                  if (edit) setMode(n);
                  else {
                    i.mode = n;
                    save();
                  }
                }}
              >
                {modes.map((m, n) => (
                  <option key={m} value={n}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          )}
          {sled && (
            <label className="full">
              <input
                type="checkbox"
                checked={estimated}
                onChange={() => {
                  if (edit) mark(!estimated);
                  else {
                    i.estimated = !estimated;
                    save();
                  }
                }}
              />
              Estimated lane length
            </label>
          )}
          {fields.map((k, j) => {
            if (k === "side")
              return (
                <label key={k}>
                  Side
                  <select
                    required
                    aria-label="Side"
                    value={draft.side ?? ""}
                    onChange={(ev) => change(k, ev.target.value)}
                  >
                    <option value="">Choose side</option>
                    <option>Left</option>
                    <option>Right</option>
                  </select>
                </label>
              );
            const quick = !timed && !functional;
            const label =
              k === "lb per dumbbell" && mode !== 0
                ? "lb"
                : k === "lb" && mode === 4
                  ? "stack selection"
                  : k === "lb" && mode === 3
                    ? "added plates lb"
                    : k;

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
                <label htmlFor={i.id + j}>{label}</label>
                <div className="step">
                  {quick && control(-1)}
                  <input
                    aria-label={label}
                    id={i.id + j}
                    value={draft[k] ?? ""}
                    onChange={(ev) => change(k, ev.target.value)}
                    type="number"
                    inputMode={reps ? "numeric" : "decimal"}
                    required={
                      functional
                        ? requiredFields(e).includes(k)
                        : j === 0 || reps
                    }
                    min={
                      reps || ["trips", "implements", "cycles"].includes(k)
                        ? 1
                        : (timed && j === 0) ||
                            (functional &&
                              requiredFields(e).includes(k) &&
                              !k.includes("lb"))
                          ? 0.01
                          : 0
                    }
                    step={
                      reps || ["trips", "implements", "cycles"].includes(k)
                        ? 1
                        : "any"
                    }
                    placeholder={
                      k === "empty sled lb"
                        ? "Unknown"
                        : !timed && !functional && !reps
                          ? "0"
                          : undefined
                    }
                  />
                  {quick && control(1)}
                </div>
              </div>
            );
          })}
          <details className="full effort">
            <summary>Effort, technique & notes</summary>
            {["RIR", "RPE"].map((k) => (
              <label key={k}>
                {k} (0–10)
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="any"
                  value={draft[k] ?? ""}
                  onChange={(ev) => change(k, ev.target.value)}
                />
              </label>
            ))}
            <label>
              Technique
              <select
                value={draft.technique ?? ""}
                onChange={(ev) => change("technique", ev.target.value)}
              >
                <option value="">Not recorded</option>
                <option>Controlled</option>
                <option>Needs practice</option>
              </select>
            </label>
            <label>
              Set notes
              <input
                value={draft.notes ?? ""}
                onChange={(ev) => change("notes", ev.target.value)}
              />
            </label>
          </details>
          <button className="gold">
            {edit
              ? "Save changes"
              : functional
                ? "Log effort"
                : current.length >= i.count
                  ? "Add extra set"
                  : timed
                    ? "Log time"
                    : "Log set"}
          </button>
          {edit && (
            <button
              type="button"
              onClick={() => {
                setEdit(undefined);
                setMode(undefined);
                mark(undefined);
              }}
            >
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
  const legacy = new Set(
    d.sets.filter((l) => l.mode === undefined).map((l) => l.id),
  );
  d.records = d.records.filter((r) => legacy.has(r.log));
  for (const l of d.sets) {
    if (!finished.has(l.session)) continue;
    if (l.mode === undefined || [5, 7, 8].includes(l.mode)) continue;
    const scope = JSON.stringify([
      l.exercise,
      l.gym,
      l.gear,
      l.mode,
      l.implements,
    ]);
    const amount = l.mode === 4 ? load(l) : load(l) / pounds;
    if (amount > (best.get(scope) ?? 0)) {
      best.set(scope, amount);
      d.records.push({
        id: previous.get(l.id) ?? id(),
        exercise: l.exercise,
        log: l.id,
        weight: l.mode === 4 ? 0 : amount,
        selection: l.mode === 4 ? amount : undefined,
        scope,
      });
    }
  }
}
