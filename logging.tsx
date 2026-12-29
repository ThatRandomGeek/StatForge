import { Pin } from "./pins";
import {
  bands,
  isBand,
  bandId,
  bandKeys,
  stack,
  pinProfile,
  pinSource,
} from "./adventure";
import { checkTimers, recovery, alertTimer, unlock, endRest } from "./recovery";
import {
  cables,
  gear,
  attachments,
  stations,
  ready,
  setupKeys,
  conversion,
  cableBests,
  configKey,
} from "./cable";
import { bodyBest } from "./bodyweight";
import { advance, progress, recount } from "./completion";
import { Work } from "./work";
import {
  description,
  distance,
  round,
  load,
  progression,
  progressNote,
} from "./metrics";
import { paired } from "./library";
import { modes, resistance, tracking, isBall } from "./catalog";
import { extraFields, requiredFields } from "./schema";
import { pounds, type Data } from "./schema";
import { useEffectEvent, useEffect, useState } from "react";
import { id, type Session, type Entry, type Log } from "./data";
import type { Props } from "./library";
export const submissions = new WeakMap<Entry, number>();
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
      <label>
        <input
          type="checkbox"
          checked={d.sound}
          onChange={() => {
            d.sound = !d.sound;
            if (d.sound) unlock();
            save();
          }}
        />{" "}
        Timer sounds
      </label>
      <label>
        Alert volume
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={d.volume}
          onChange={(ev) => {
            d.volume = +ev.target.value;
            save();
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={d.countdown}
          onChange={() => {
            d.countdown = !d.countdown;
            save();
          }}
        />{" "}
        Final three-second countdown
      </label>
      <button
        type="button"
        onClick={() => {
          unlock();
          setTimeout(() => alertTimer(d, "set", true), 100);
        }}
      >
        Test sound
      </button>
      <small className="wrap">
        Keep the app visible for sounds. Silent mode, backgrounding or screen
        lock can suppress alerts.
      </small>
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
export function useDeadline(
  active: Session | undefined,
  d: Data,
  save: () => void,
) {
  const [, tick] = useState(0);
  const persist = useEffectEvent(save);
  useEffect(() => {
    const prime = () => {
      if (d.sound) unlock();
    };
    document.addEventListener("click", prime, true);
    document.addEventListener("touchend", prime, true);
    return () => {
      document.removeEventListener("click", prime, true);
      document.removeEventListener("touchend", prime, true);
    };
  }, [d]);
  useEffect(() => {
    if (!active) return;
    const refresh = () => {
      if (!active.end && checkTimers(d, active)) persist();
      else tick((t) => t + 1);
    };
    const timer = setInterval(refresh, 500);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [active, d]);
}
export function Logger({
  d,
  save,
  s,
  i,
  fields,
  current,
  details,
  blocked = false,
}: {
  blocked?: boolean;
  s: Session;
  i: Entry;
  fields: string[];
  current: Log[];
  details: (l: Log) => string;
} & Props) {
  const [extra, requestExtra] = useState(false);
  const state = progress(d, i, current);
  const [edit, setEdit] = useState<Log>();
  const e = d.exercises.find((x) => x.id === i.exercise)!;
  const method = tracking(e),
    functional = [1, 2, 3, 8].includes(method),
    timed = fields[0] === "min" || !!i.seconds;
  const ball = isBall(e.id);
  const carry = e.category === "Carry",
    sled = e.category === "Sled";
  const [editingMode, setMode] = useState<number>();
  const mode =
    editingMode ?? edit?.mode ?? i.mode ?? (i.seconds ? 5 : resistance(e));
  const [corrected, mark] = useState<boolean>();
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
  const cable = cables[e.id];
  const gym = s.gym ?? d.gym;
  const band = isBand(e.id);
  const colors = bands.filter((c) => ready(d, bandId(c), gym));
  const color = band
    ? (edit?.values.color ??
      i.draft?.color ??
      d.sets
        .slice()
        .reverse()
        .find(
          (l) =>
            l.exercise === e.id &&
            l.gym === gym &&
            colors.includes(l.values.color),
        )?.values.color ??
      colors[0] ??
      "Green")
    : "";
  if (band) {
    defaults.color = color;
    if (e.type === 1) defaults["duration sec"] = i.duration ?? "20";
  }
  const machines = stations(d, e, gym);
  const choices = cable?.attachments.filter((x) => ready(d, x, gym)) ?? [];
  const configured = cable && mode === 4 && (!edit || edit.values.attachment);
  const recent = configured
    ? d.sets
        .slice()
        .reverse()
        .find(
          (l) =>
            l.exercise === e.id &&
            l.gym === gym &&
            l.mode === 4 &&
            machines.includes(l.gear!) &&
            choices.includes(l.values.attachment),
        )
    : undefined;
  const saved = edit?.values ?? i.draft ?? recent?.values;
  const station = band
    ? bandId(color)
    : configured
      ? (saved?.station ??
        (i.draft && !i.draft.station ? e.gear : recent?.gear) ??
        machines[0] ??
        e.gear)
      : e.gear;
  if (configured)
    Object.assign(defaults, {
      station,
      attachment: saved?.attachment ?? choices[0] ?? cable.attachments[0],
      pulley: saved?.pulley ?? cable.height,
      cables: saved?.cables ?? (cable.pair ? "2" : "1"),
      unit: saved?.unit ?? "index",
      position: saved?.position ?? "",
      setup: saved?.setup ?? "",
    });
  const hoist = configured && station === gear(d, "dual")?.id;
  const usePins =
    hoist &&
    (saved?.selectionMode === "pin" ||
      (!saved?.selectionMode && !edit && !i.draft));
  if (usePins) {
    defaults.unit = "lb";
    defaults.selectionMode = "pin";
    defaults.pin = "1";
    if (defaults.cables === "2") defaults.pin2 = "1";
  }
  const comparable = [...d.sets, ...d.cardio]
    .reverse()
    .find(
      (l) =>
        l.exercise === e.id &&
        l.gym === (s.gym ?? d.gym) &&
        l.mode === mode &&
        l.method === method &&
        l.gear === station &&
        !!l.stacks === !!usePins &&
        (!configured ||
          setupKeys.every(
            (k) => k === "setup" || (l.values[k] ?? "") === defaults[k],
          )),
    );
  const estimated =
    corrected ??
    edit?.estimated ??
    (!i.draft && i.estimated && (sled || carry)
      ? comparable?.estimated
      : undefined) ??
    i.estimated ??
    (sled && s.gym === "bartolo");
  const prev = { ...comparable?.values };
  if (usePins && saved?.selectionMode === "pin") {
    defaults.pin = saved.pin;
    if (defaults.cables === "2") defaults.pin2 = saved.pin2 ?? "1";
  }
  if (band) delete prev.manufacturer;
  delete prev["rest sec"];

  for (const k of fields)
    if (k.includes("reps")) defaults[k] = i.target.match(/\d+/)?.[0] ?? "";
  if (i.seconds)
    defaults["duration sec"] = i.target.match(/[0-9.]+/)?.[0] ?? "";
  else if (e.id === "7" && i.target === "5–10") defaults.min = "5";
  else if (timed && !isNaN(+i.target)) defaults.min = i.target;
  if ((sled || carry) && fields.includes("ft per trip")) {
    if (!comparable && carry && s.gym === "bartolo")
      defaults["ft per trip"] = "60";
    if (
      i.distance &&
      !current.length &&
      (!comparable || !i.estimated || i.distance !== (carry ? "60" : "30"))
    )
      prev["ft per trip"] = i.distance;
  }
  if ((state.both || e.id === "anti") && !edit) prev.side = state.nextSide;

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
    if (k === "color") {
      values.configuration = "";
      values.anchor = "";
    }
    if (
      k === "selectionMode" ||
      k === "station" ||
      k === "unit" ||
      k === "attachment" ||
      k === "pulley" ||
      k === "position" ||
      k === "cables"
    ) {
      delete values.pin;
      delete values.pin2;
      values.lb = "";
      values.selectionMode =
        k === "selectionMode"
          ? v
          : k === "station"
            ? v === gear(d, "dual")?.id
              ? "pin"
              : "manual"
            : k === "unit"
              ? "manual"
              : usePins
                ? "pin"
                : "manual";
      if (values.selectionMode === "pin") {
        values.pin = "1";
        values.unit = "lb";
        if (values.cables === "2") values.pin2 = "1";
      } else if (k === "selectionMode" || k === "station")
        values.unit = "index";
    }
    if (
      configured &&
      [
        "station",
        "attachment",
        "unit",
        "cables",
        "pulley",
        "position",
      ].includes(k)
    ) {
      values.lb = "";
      delete values["stack selection"];
      if (k === "station") {
        values.position = "";
        values.setup = "";
      }
    }
    if (configured && k === "position" && v && !/^[0-9]+$/.test(v)) return;
    if (edit) setEdit({ ...edit, values });
    else {
      if (sled) i.estimated = estimated;
      i.draft = values;
      save();
    }
  }
  const cardio = e.type >= 3;
  const compactCarry = carry && !s.end && !state.done;
  function carryRow(l: Log) {
    const v = l.values;
    return [
      v.side,
      ball && !v["lb per implement"]
        ? "Weight unknown"
        : v.implements + " × " + v["lb per implement"] + " lb",
      v.trips && round(distance(l)) + " ft",
      v["duration sec"] && v["duration sec"] + "s",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  const showMode = !band && !functional && !timed && !ball && !cable;
  return (
    <>
      {current.map((l, j) => (
        <div className="record" key={l.id}>
          <span>
            ✓ {j + 1} · {compactCarry ? carryRow(l) : details(l)}
          </span>
          {!s.end && j === current.length - 1 && (
            <small className="logmeta">{progressNote(d, l)}</small>
          )}
          {!timed && !compactCarry && (
            <small className="logmeta">{description(l)}</small>
          )}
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
              if (!s.end) endRest(s);
              requestExtra(false);
              submissions.delete(i);
              d.sets = d.sets.filter((x) => x !== l);
              d.cardio = d.cardio.filter((x) => x !== l);
              if (s.guided) recount(d, s);
              if (s.end) rebuildRecords(d);
              if (edit?.id === l.id) setEdit(undefined);
              save();
            }}
          >
            Undo
          </button>
        </div>
      ))}
      {!s.end && state.done && !edit && !extra && (
        <button
          className="gold extra"
          onClick={() => {
            submissions.delete(i);
            requestExtra(true);
          }}
        >
          Add Extra Set
        </button>
      )}
      {(edit || (!s.end && !blocked && (!state.resolved || extra))) && (
        <form
          className={timed ? "" : "quick"}
          onSubmit={(ev) => {
            ev.preventDefault();
            if (
              !edit &&
              (!s.running ||
                s.cursor !== i.id ||
                performance.now() - (submissions.get(i) ?? -Infinity) < 400)
            )
              return;
            const values = Object.fromEntries(
              [...fields, ...extraFields.filter((k) => draft[k])].map((k) => [
                k,
                draft[k] ?? "",
              ]),
            );
            if (mode === 5 && !edit) delete values.lb;
            if (mode === 4 && loadKey in values) {
              values["stack selection"] = values[loadKey];
              delete values[loadKey];
            }
            if (configured)
              for (const key of ["station", ...setupKeys])
                values[key] = draft[key] ?? "";
            const stacks: Log["stacks"] = usePins
              ? {
                  profile: pinProfile,
                  source: pinSource,
                  unit: "lb",
                  first: stack(+draft.pin),
                  second: draft.cables === "2" ? stack(+draft.pin2) : undefined,
                }
              : undefined;
            if (configured) values.selectionMode = usePins ? "pin" : "manual";
            if (stacks) {
              values.pin = draft.pin;
              values["stack selection"] = String(stacks.first.selected);
              if (stacks.second) values.pin2 = draft.pin2;
            }
            if (band) {
              for (const k of bandKeys) if (draft[k]) values[k] = draft[k];
              const g = gear(d, station);
              if (g?.manufacturer) values.manufacturer = g.manufacturer;
              if (g?.range) values.range = g.range;
            }
            const measurement = {
              stacks,
              actual:
                configured && !usePins
                  ? conversion(station, values)
                  : undefined,
              values,
              mode,
              method,
              gear: station,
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
              if (s.guided) {
                recount(d, s);
                if (!s.end && !state.resolved && progress(d, i).done)
                  advance(d, s, i, false);
              }
              if (s.end) rebuildRecords(d);
              setEdit(undefined);
            } else {
              submissions.set(i, performance.now());
              delete s.notice;
              const optional = state.done;
              requestExtra(false);
              delete i.work;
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
              delete i.draft;
              if (!optional && progress(d, i).done) advance(d, s, i, true);
              else if (!optional) recovery(d, s, i, i);
              else endRest(s);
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
          {configured && (
            <details className="full cable-setup">
              <summary>
                {gear(d, station)?.name} · {attachments[draft.attachment]} ·{" "}
                {draft.pulley} {draft.position} · {draft.cables}× {draft.unit} ·
                {usePins ? "HOIST chart" : "Actual resistance unknown"}
                {!edit &&
                (!choices.includes(draft.attachment) ||
                  !machines.includes(station))
                  ? " · Unavailable. Change setup or substitute."
                  : ""}
              </summary>
              <p>
                Recommended · {cable.height}. {cable.start} {cable.exercise.cue}
              </p>
              {comparable && (
                <p>
                  Previous · {comparable.values.pulley}{" "}
                  {comparable.values.position} ·{" "}
                  {comparable.values["stack selection"]}{" "}
                  {comparable.values.unit}
                </p>
              )}
              {(
                [
                  ["station", "Machine", machines],
                  ["attachment", "Attachment", choices],
                  [
                    "pulley",
                    "Pulley height",
                    ["Low", "Mid-height", "High", "Custom"],
                  ],
                  ["cables", "Cable count", ["1", "2"]],
                  ...(!usePins
                    ? [["unit", "Stack units", ["index", "lb", "kg"]] as const]
                    : []),
                ] as const
              ).map(([key, label, options]) => (
                <label key={key}>
                  {label}
                  <select
                    aria-label={label}
                    value={draft[key]}
                    onChange={(ev) => change(key, ev.target.value)}
                  >
                    {[...new Set([...options, draft[key]])].map((v) => (
                      <option key={v} value={v}>
                        {key === "station"
                          ? gear(d, v)?.name
                          : key === "attachment"
                            ? attachments[v]
                            : v}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Position number
                <input
                  type="number"
                  min="0"
                  value={draft.position}
                  onChange={(ev) => change("position", ev.target.value)}
                />
              </label>
              <label>
                Setup notes
                <input
                  value={draft.setup}
                  onChange={(ev) => change("setup", ev.target.value)}
                />
              </label>
            </details>
          )}
          {band && (
            <div className="full">
              <label>
                Long-loop band
                <select
                  aria-label="Band color"
                  value={color}
                  onChange={(ev) => change("color", ev.target.value)}
                >
                  {[...new Set([...colors, color])].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <small>
                {gear(d, station)?.range ?? "Resistance unknown"} · No inferred
                load
              </small>
              <details>
                <summary>Band setup</summary>
                {["configuration", "anchor"].map((k) => (
                  <label key={k}>
                    {k}
                    <input
                      value={draft[k] ?? ""}
                      onChange={(ev) => change(k, ev.target.value)}
                    />
                  </label>
                ))}
              </details>
            </div>
          )}
          {hoist && (
            <label className="full">
              <input
                type="checkbox"
                checked={!usePins}
                onChange={(ev) =>
                  change("selectionMode", ev.target.checked ? "manual" : "pin")
                }
              />{" "}
              Custom / unknown resistance
            </label>
          )}
          {usePins && (
            <>
              <Pin
                value={+draft.pin}
                label={draft.cables === "2" ? "Left pin" : "Pin"}
                set={(n) => change("pin", String(n))}
              />
              {draft.cables === "2" && (
                <>
                  <Pin
                    value={+draft.pin2}
                    label="Right pin"
                    set={(n) => change("pin2", String(n))}
                  />
                  <small className="full">
                    Independent stacks · combined resistance unknown
                  </small>
                </>
              )}
            </>
          )}
          {showMode && e.id !== "stepup" && (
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
          {carry && fields.includes("ft per trip") && s.gym === "bartolo" && (
            <div className="trip full">
              <button
                type="button"
                aria-pressed={draft["ft per trip"] === "30"}
                onClick={() => change("ft per trip", "30")}
              >
                One way · 30 ft
              </button>
              <button
                type="button"
                aria-pressed={draft["ft per trip"] === "60"}
                onClick={() => change("ft per trip", "60")}
              >
                Round trip · 60 ft
              </button>
            </div>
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
                    i.draft = draft;
                    save();
                  }
                }}
              />
              Estimated lane length
            </label>
          )}
          {fields.map((k, j) => {
            if (usePins && k === "lb") return null;
            if (k === "rest sec" && !edit) return null;
            if (ball && k === "implements" && !edit) return null;
            if (k === "lb" && mode === 5 && !edit) return null;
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
                <label htmlFor={i.id + j}>
                  {(
                    {
                      "lb per implement":
                        e.gear === "1" ? "Weight / hand (lb)" : "Weight (lb)",
                      implements: e.gear === "1" ? "Dumbbells" : "Implements",
                      "ft per trip": "Feet / trip",
                      "duration sec": "Work (sec)",
                      "rest sec": "Rest (sec)",
                      trips: "Trips",
                      min: "Minutes",
                    } as Record<string, string>
                  )[k] ?? (ball && k === "lb" ? "Ball weight (lb)" : label)}
                </label>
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
                      configured && k === "lb"
                        ? true
                        : functional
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
                      k === "empty sled lb" || (ball && k.includes("lb"))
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
          {(sled || carry) && (
            <div className="live full">
              {ball && !draft["lb per implement"]
                ? "Weight unknown"
                : carry
                  ? Number(draft.implements || 0) *
                      Number(draft["lb per implement"] || 0) +
                    " lb combined"
                  : draft["empty sled lb"]
                    ? Number(draft["added plates lb"]) +
                      Number(draft["empty sled lb"]) +
                      " lb combined"
                    : "Empty weight unknown"}
              {fields.includes("trips") &&
                " · " +
                  Number(draft.trips) * Number(draft["ft per trip"] || 0) +
                  " ft total"}
            </div>
          )}
          {!edit &&
            (timed || fields.includes("duration sec") || method === 8) && (
              <Work
                i={i}
                goal={
                  Number(
                    timed && !i.seconds
                      ? Number(draft.min) * 60
                      : draft[method === 8 ? "work sec" : "duration sec"],
                  ) || 0
                }
                before={() => endRest(s)}
                save={save}
                onTime={(n) =>
                  change(
                    timed && !i.seconds
                      ? "min"
                      : method === 8
                        ? "work sec"
                        : "duration sec",
                    String(timed && !i.seconds ? +(n / 60).toFixed(3) : n),
                  )
                }
              />
            )}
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
          <button
            onClick={(ev) => {
              if (ev.detail > 1) ev.preventDefault();
            }}
            disabled={
              (!!i.work?.since && !edit) ||
              (band &&
                !edit &&
                (!colors.includes(color) ||
                  (e.id === "loop-row" && !d.anchorChecked))) ||
              (!!configured &&
                !edit &&
                (!choices.includes(draft.attachment) ||
                  !machines.includes(station)))
            }
            className="gold primary"
          >
            {edit
              ? "Save changes"
              : functional
                ? "Log effort"
                : extra
                  ? "Log extra set"
                  : timed
                    ? "Log time"
                    : "Log set"}
          </button>
          {extra && !edit && (
            <button type="button" onClick={() => requestExtra(false)}>
              Cancel extra set
            </button>
          )}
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
  const previous = new Map(
    d.records
      .filter((r) => !r.verified && (!r.performance || !cables[r.exercise]))
      .map((r) => [r.log, r.id]),
  );
  const previousCable = new Map(d.records.map((r) => [r.log + r.scope, r.id]));
  const best = new Map<string, number>();
  const legacy = new Set(
    d.sets.filter((l) => l.mode === undefined).map((l) => l.id),
  );
  d.records = d.records.filter((r) => legacy.has(r.log));
  for (const l of d.sets) {
    if (!finished.has(l.session)) continue;
    const perf = bodyBest(l);
    if (perf) {
      const scope = JSON.stringify([
        l.exercise,
        l.gym,
        l.gear,
        l.mode,
        perf.unit,
        perf.side,
      ]);
      if (perf.amount > (best.get(scope) ?? 0)) {
        best.set(scope, perf.amount);
        d.records.push({
          id: previous.get(l.id) ?? id(),
          exercise: l.exercise,
          log: l.id,
          weight: 0,
          scope,
          performance: perf,
        });
      }
      continue;
    }
    if (l.mode === undefined || [5, 7, 8].includes(l.mode)) continue;
    const scope = JSON.stringify([
      l.exercise,
      l.gym,
      l.gear,
      l.mode,
      l.implements,
      ...configKey(l),
    ]);
    const amount = l.mode === 4 ? load(l) : load(l) / pounds;
    if (l.stacks?.second) {
      for (const [side, row] of [
        ["Left", l.stacks.first],
        ["Right", l.stacks.second],
      ] as const) {
        const key = JSON.stringify([scope, side]);
        if (row.selected > (best.get(key) ?? 0)) {
          best.set(key, row.selected);
          d.records.push({
            id: previousCable.get(l.id + key) ?? id(),
            exercise: l.exercise,
            log: l.id,
            weight: 0,
            scope: key,
            selection: row.selected,
            stackSide: side,
          });
        }
      }
    } else if (amount > (best.get(scope) ?? 0)) {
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
    for (const perf of cableBests(l)) {
      const key = JSON.stringify([
        scope,
        amount,
        l.stacks?.second?.selected,
        perf.unit,
        perf.side,
      ]);
      if (perf.amount > (best.get(key) ?? 0)) {
        best.set(key, perf.amount);
        d.records.push({
          id: previousCable.get(l.id + key) ?? id(),
          exercise: l.exercise,
          log: l.id,
          weight: 0,
          scope: key,
          performance: perf,
        });
      }
    }
    if (l.actual) {
      const key = JSON.stringify([scope, "verified", l.actual.source]);
      if (l.actual.lb > (best.get(key) ?? 0)) {
        best.set(key, l.actual.lb);
        d.records.push({
          id: previousCable.get(l.id + key) ?? id(),
          exercise: l.exercise,
          log: l.id,
          scope: key,
          weight: l.actual.lb / pounds,
          verified: true,
        });
      }
    }
  }
}
