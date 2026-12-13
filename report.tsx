import { stamp } from "./metadata";
import { useState } from "react";
import { id, local, type Session, type Data } from "./data";
import { paired, type Props } from "./library";
import { pounds, validate, weight } from "./schema";
export const round = (n: number) => +n.toFixed(2);
function totals(d: Data, sessions: Session[]) {
  const ids = new Set(sessions.map((s) => s.id));
  const sets = d.sets.filter((l) => ids.has(l.session)),
    cardio = d.cardio.filter((l) => ids.has(l.session));
  let reps = 0,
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
    volume +=
      n *
      weight(v) *
      (paired(d.exercises.find((e) => e.id === l.exercise)!) ? 2 : 1);
  }
  for (const { values: v } of cardio) {
    min += Number(v.min);
    km += Number(v.km || 0);
  }
  return {
    reps,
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
      <p>
        {duration} · {t.completed} exercises · {t.sets} sets
      </p>
      <p>
        {t.reps} reps · {t.volume} lb lifted
      </p>
      <p>
        Cardio · {t.min} min · {t.km} km
      </p>
      <p>
        Personal records ·{" "}
        {t.records
          .map((r) => name(r.exercise) + " " + round(r.weight * pounds) + " lb")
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
      <p>
        <b>Strength</b>
        {t.sets} sets · {t.volume} lb lifted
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
