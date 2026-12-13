import type { Props } from "./library";
import { id, type Entry, type Session } from "./data";
type Circuit = NonNullable<Session["circuit"]>;
export function CircuitSettings({ c, save }: { c: Circuit; save: () => void }) {
  return (
    <div className="report">
      <h2>Circuit plan</h2>
      {(["target", "between", "roundRest"] as const).map((k, j) => (
        <label key={k}>
          {
            [
              "Target rounds",
              "Rest between exercises (sec)",
              "Rest between rounds (sec)",
            ][j]
          }
          <input
            type="number"
            min={j ? 0 : 1}
            value={c[k]}
            onChange={(ev) => {
              c[k] = Math.max(j ? 0 : 1, Math.floor(+ev.target.value));
              save();
            }}
          />
        </label>
      ))}
    </div>
  );
}
export function Round({ d, save, s }: { s: Session } & Props) {
  const c = s.circuit!;
  const current = s.items.filter((i) => i.circuit && i.round === c.completed);
  const logs = new Set([...d.sets, ...d.cardio].map((l) => l.item));
  const ready =
    current.some((i) => logs.has(i.id)) &&
    current.every((i) => i.skip || logs.has(i.id));
  function another() {
    const template = s.items.filter(
      (i) => i.circuit && i.round === c.completed - 1,
    );
    c.roundIds!.push(id());
    s.items.push(
      ...template.map((i): Entry => ({
        ...i,
        id: id(),
        draft: undefined,
        skip: false,
        round: c.completed,
      })),
    );
  }
  return (
    <div className="report">
      <h2>The Gauntlet</h2>
      <p>
        {c.completed} of {c.target} rounds complete · {c.between}s between
        stations · {c.roundRest}s between rounds
      </p>
      {current.length ? (
        <>
          <p>
            Round {c.completed + 1} · Log or skip each station. Move at a
            comfortable pace.
          </p>
          <button
            className="gold"
            disabled={!ready}
            onClick={() => {
              c.completed++;
              if (c.completed < c.target) another();
              if (d.auto) s.rest = Date.now() + c.roundRest * 1000;
              save();
            }}
          >
            Complete round
          </button>
        </>
      ) : (
        <button
          onClick={() => {
            another();
            save();
          }}
        >
          Add optional round
        </button>
      )}
    </div>
  );
}
