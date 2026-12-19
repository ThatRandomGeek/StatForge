import { progress, logsFor } from "./completion";
import { external, functional } from "./metrics";
import { stamp } from "./metadata";
import { useState } from "react";
import { id, local, type Session, type Data } from "./data";
import { type Props } from "./library";
import { pounds, validate } from "./schema";
export const round = (n: number) => +n.toFixed(2);
function totals(d: Data, sessions: Session[]) {
  const ids = new Set(sessions.map((s) => s.id));
  const sets = d.sets.filter((l) => ids.has(l.session)),
    cardio = d.cardio.filter((l) => ids.has(l.session));
  let bodyReps = 0,
    reps = 0,
    volume = 0,
    min = 0,
    km = 0;
  for (const l of sets) {
    const v = l.values,
      n =
        Number(v.reps || 0) +
        Number(v["left reps"] || 0) +
        Number(v["right reps"] || 0);
    reps += n;
    if (l.mode === 5) bodyReps += n;
    volume += n * (external(l) ?? 0);
  }
  for (const { values: v } of cardio) {
    min += Number(v.min);
    km += Number(v.km || 0);
  }
  return {
    uncertain: sets.some((l) => external(l) === null || l.mode === 3),
    reps,
    bodyReps,
    volume: round(volume),
    min: round(min),
    km: round(km),
    sets: sets.length,
    completed: new Set([...sets, ...cardio].map((l) => l.item)).size,
    records: d.records.filter((r) => sets.some((l) => l.id === r.log)),
  };
}
export function Summary({
  d,
  s,
  save,
  duration,
}: Props & { s: Session; duration: string }) {
  const t = totals(d, [s]);
  const name = (x: string) => d.exercises.find((e) => e.id === x)?.name;
  return (
    <div className="report">
      <h2>Workout Summary</h2>
      {!!s.recoveries?.length && (
        <details>
          <summary>
            Recovery ·{" "}
            {Math.round(s.recoveries.reduce((a, r) => a + (r.actual ?? 0), 0))}s
            elapsed
          </summary>
          {s.recoveries.map((r) => (
            <p key={r.id}>
              {r.kind} · {r.planned}s planned · +{r.extended}s ·{" "}
              {r.actual === undefined ? "running" : r.actual + "s actual"}{" "}
              {r.skipped ? "· skipped" : ""}
            </p>
          ))}
        </details>
      )}
      {s.circuit && (
        <p>
          {s.circuit.completed} of {s.circuit.target} rounds complete
        </p>
      )}
      {s.guided && (
        <p>
          {s.items.filter((i) => progress(d, i).done).length} completed ·{" "}
          {
            s.items.filter((i) => !progress(d, i).done && logsFor(d, i).length)
              .length
          }{" "}
          partial · {s.items.filter((i) => i.skip).length} skipped ·{" "}
          {
            s.items.filter((i) => progress(d, i).status === "Not started")
              .length
          }{" "}
          not started
        </p>
      )}
      <FunctionalStats d={d} sessions={[s]} compact />
      <p>
        {duration} ·{" "}
        {s.guided
          ? s.items.filter((i) => progress(d, i).done).length
          : t.completed}{" "}
        exercises · {t.sets} sets
      </p>
      <p>
        {t.reps} reps · {t.volume} lb lifted
      </p>
      {t.bodyReps > 0 && <p>Bodyweight · {t.bodyReps} reps</p>}
      {t.uncertain && (
        <p>
          Known load only · machine selections, assistance, unknown bases and
          unspecified legacy loads excluded.
        </p>
      )}
      <p>
        Cardio · {t.min} min · {t.km} km
      </p>
      <p>
        Personal records ·{" "}
        {t.records
          .map((r) =>
            r.performance
              ? [
                  name(r.exercise),
                  r.performance.side,
                  r.performance.amount,
                  r.performance.unit,
                ]
                  .filter(Boolean)
                  .join(" ")
              : name(r.exercise) +
                " " +
                round(r.selection ?? r.weight * pounds) +
                (!r.verified && d.sets.find((l) => l.id === r.log)?.mode === 4
                  ? " stack selection" +
                    (r.stackSide ? " · " + r.stackSide : "")
                  : " lb"),
          )
          .join(", ") || "None"}
      </p>
      <p>
        Skipped ·{" "}
        {s.items
          .filter((i) => i.skip)
          .map((i) => name(i.exercise))
          .join(", ") || "None"}
      </p>
      <label>
        Workout notes
        <textarea
          value={s.notes ?? ""}
          onChange={(ev) => {
            s.notes = ev.target.value;
            save();
          }}
        />
      </label>
    </div>
  );
}
function localDate(date: Date) {
  return new Date(+date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function Character({ d, save }: Props) {
  const done = d.sessions.filter((s) => s.end),
    t = totals(d, done);
  const rows = [...d.measurements].reverse().sort((a, b) => b.date - a.date);
  function trend(k: "lb" | "waist") {
    const values = rows
      .map((m) => (k === "lb" ? (m.lb ?? (m.kg && m.kg * pounds)) : m.waist))
      .filter((v): v is number => !!v);
    const diff = round(values[0] - values.at(-1)!);
    return values.length
      ? round(values[0]) +
          " " +
          (k === "lb" ? "lb" : "in") +
          (values.length > 1
            ? " (" + (diff > 0 ? "+" : "") + diff + " since first)"
            : "")
      : "—";
  }
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 27);
  return (
    <section>
      <h2>Character Sheet</h2>
      <FunctionalStats d={d} sessions={done} />
      <p>
        <b>Strength</b>
        {t.sets} sets · {t.volume} lb lifted · {t.bodyReps} bodyweight reps
      </p>
      <p>
        <b>Endurance</b>
        {t.min} min · {t.km} km
      </p>
      <p>
        <b>Discipline</b>
        {
          new Set(
            done
              .filter((s) => s.end >= +cutoff)
              .map((s) => localDate(new Date(s.end))),
          ).size
        }{" "}
        training days in 28 days
      </p>
      <p>
        <b>Vitality</b>Weight {trend("lb")} · Waist {trend("waist")}
      </p>
      <p>
        <b>Experience</b>
        {done.length} workouts
      </p>
      <details>
        <summary>Body measurements · {rows.length}</summary>
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            const f = new FormData(ev.currentTarget);
            if (!f.get("lb") && !f.get("waist"))
              return alert("Enter a weight or waist measurement.");
            d.measurements.push({
              id: id(),
              date: +new Date(f.get("date") + "T12:00:00"),
              lb: Number(f.get("lb")) || undefined,
              waist: Number(f.get("waist")) || undefined,
              notes: String(f.get("notes")),
            });
            ev.currentTarget.reset();
            save();
          }}
        >
          <label>
            Date
            <input
              type="date"
              name="date"
              required
              defaultValue={localDate(new Date())}
            />
          </label>
          <label>
            Weight (lb)
            <input type="number" name="lb" step="any" min="0.01" />
          </label>
          <label>
            Waist (in)
            <input type="number" name="waist" step="any" min="0.01" />
          </label>
          <label>
            Notes
            <input name="notes" />
          </label>
          <button>Save measurement</button>
        </form>
        {rows.map((m) => (
          <article key={m.id}>
            {localDate(new Date(m.date))} ·{" "}
            {m.lb ?? (m.kg && round(m.kg * pounds)) ?? "—"} lb ·{" "}
            {m.waist ?? "—"} in<p>{m.notes}</p>
          </article>
        ))}
      </details>
    </section>
  );
}
export function Restore() {
  const [preview, set] = useState<Data>(),
    [message, status] = useState("");
  return (
    <>
      <label>
        Restore JSON backup
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (ev) => {
            const file = ev.target.files?.[0];
            ev.target.value = "";
            set(undefined);
            status("");
            if (!file) return;
            try {
              set(validate(JSON.parse(await file.text())));
            } catch {
              status(
                "Invalid, incompatible or duplicate records. Nothing changed.",
              );
            }
          }}
        />
      </label>
      <span role="status">{message}</span>
      {preview && (
        <div className="report">
          <h2>Backup preview</h2>
          <p>
            {Object.entries(preview)
              .filter(([, list]) => Array.isArray(list))
              .map(([k, list]) => k + " " + (list as unknown[]).length)
              .join(" · ")}
          </p>
          <button
            onClick={async () => {
              if (
                !confirm(
                  "Replace all local data including any active workout? This cannot be undone.",
                )
              )
                return;
              try {
                stamp(preview, true);
                await local.save(preview);
                location.reload();
              } catch {
                status("Restore failed. Check storage space.");
              }
            }}
          >
            Replace local data
          </button>{" "}
          <button onClick={() => set(undefined)}>Cancel</button>
        </div>
      )}
    </>
  );
}

export function FunctionalStats({
  d,
  sessions,
  compact = false,
}: {
  d: Data;
  sessions: Session[];
  compact?: boolean;
}) {
  const f = functional(d, sessions),
    t = totals(d, sessions);
  if (compact && !f.sledFt && !f.carryFt && !f.minutes) return null;
  const rows = [
    ["Sled distance", f.sledFt + " ft" + (f.estimated ? " est." : "")],
    ["Sled sessions", f.sessions],
    ["Heaviest plates", f.plates === null ? "—" : f.plates + " lb"],
    ["Carry distance", f.carryFt + " ft"],
    ["Longest carry set", f.longest + " ft"],
    ["Conditioning", f.minutes + " min"],
    ["Circuits finished", f.circuits],
  ];
  if (!compact) {
    rows.push(
      ["Cardio minutes", t.min],
      ["Known volume", t.volume + " lb"],
      [
        "Training days",
        new Set(sessions.map((s) => new Date(s.end).toDateString())).size,
      ],
    );
    for (const [key, label] of [
      ["lb", "Weight"],
      ["waist", "Waist"],
    ]) {
      const v = [...d.measurements]
        .sort((a, b) => a.date - b.date)
        .map((m) =>
          key === "lb" ? (m.lb ?? (m.kg && m.kg * pounds)) : m.waist,
        )
        .filter((n): n is number => !!n);
      if (v.length)
        rows.push([
          label,
          (v.length > 1 ? round(v[0]) + " → " : "") +
            round(v.at(-1)!) +
            (key === "lb" ? " lb" : " in"),
        ]);
    }
  }
  return (
    <div className="metrics">
      {rows.map(([label, value]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
