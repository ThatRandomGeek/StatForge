import { type Session } from "./data";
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
            max={j ? undefined : 100}
            min={j ? 0 : 1}
            value={c[k]}
            onChange={(ev) => {
              c[k] = Math.max(
                j ? 0 : 1,
                Math.min(j ? Infinity : 100, Math.floor(+ev.target.value)),
              );
              save();
            }}
          />
        </label>
      ))}
    </div>
  );
}
