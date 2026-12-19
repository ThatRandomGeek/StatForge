import type { Entry } from "./data";
import { pauseWork } from "./completion";
export const seconds = (n: number) =>
  Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
export function Work({
  goal,
  before,
  i,
  save,
  onTime,
}: {
  goal: number;
  before: () => void;
  i: Entry;
  save: () => void;
  onTime: (seconds: number) => void;
}) {
  const timer = i.work;
  const total = Math.floor(
    ((timer?.elapsed ?? 0) + (timer?.since ? Date.now() - timer.since : 0)) /
      1000,
  );
  return (
    <div className="work full">
      <b>
        Work {seconds(total)}{" "}
        {timer?.goal ? " / " + seconds(Math.round(timer.goal)) : ""}
      </b>
      <button
        type="button"
        onClick={() => {
          if (timer?.since) pauseWork(i);
          else {
            before();
            i.work = {
              elapsed: timer?.elapsed ?? 0,
              since: Date.now(),
              goal: timer?.goal ?? goal,
              alerted: timer?.alerted,
            };
          }
          save();
        }}
      >
        {timer?.since ? "Pause work" : timer ? "Resume work" : "Start work"}
      </button>
      {timer && (
        <>
          <button
            type="button"
            onClick={() => {
              pauseWork(i);
              // Stop may fall between display ticks or follow a background suspension.
              const measured = Math.floor(timer.elapsed / 1000);
              if (measured > 0) onTime(measured);
              delete i.work;
              save();
            }}
          >
            Stop
          </button>
          <button
            type="button"
            onClick={() => {
              delete i.work;
              save();
            }}
          >
            Reset
          </button>
        </>
      )}
    </div>
  );
}
