import { stack } from "./adventure";
export function Pin({
  value,
  label,
  set,
}: {
  value: number;
  label: string;
  set: (n: number) => void;
}) {
  const { pin, selected, approximate } = stack(value);
  return (
    <div className="pin full">
      <button
        type="button"
        aria-label={"Decrease " + label}
        disabled={pin === 1}
        onClick={() => set(pin - 1)}
      >
        −
      </button>
      <div>
        <strong>
          {label} · {pin}
        </strong>
        <input
          type="range"
          aria-label={label}
          min="1"
          max="16"
          step="1"
          value={pin}
          onChange={(ev) => set(+ev.target.value)}
        />
      </div>
      <button
        type="button"
        aria-label={"Increase " + label}
        disabled={pin === 16}
        onClick={() => set(pin + 1)}
      >
        +
      </button>
      <small>
        Stack {selected} lb · Actual ≈ {approximate} lb
      </small>
    </div>
  );
}
