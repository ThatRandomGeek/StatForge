import { isBand } from "./adventure";
import { cables, attachments, ready, gear as lookup } from "./cable";
import { body, lateralHold } from "./bodyweight";
import { useState } from "react";
import { id } from "./data";
import type { Props } from "./library";
import {
  available,
  requirements,
  safety,
  resistance,
  tracking,
  methods,
  modes,
} from "./catalog";
import type { Exercise } from "./schema";

export function Photo({
  target,
  save,
}: {
  target: { image?: string };
  save: () => void;
}) {
  const [message, set] = useState("");
  return (
    <>
      <label>
        Local reference image · PNG, JPEG or WebP
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (ev) => {
            const file = ev.target.files?.[0];
            ev.target.value = "";
            if (!file) return;
            try {
              if (
                !/^image\/(png|jpeg|webp)$/.test(file.type) ||
                file.size > 16000000
              )
                throw Error();
              const bitmap = await createImageBitmap(file);
              const scale = Math.min(
                1,
                960 / Math.max(bitmap.width, bitmap.height),
              );
              const c = document.createElement("canvas");
              c.width = Math.max(1, Math.round(bitmap.width * scale));
              c.height = Math.max(1, Math.round(bitmap.height * scale));
              c.getContext("2d")!.drawImage(bitmap, 0, 0, c.width, c.height);
              bitmap.close();
              target.image = c.toDataURL("image/jpeg", 0.76);
              save();
              set("");
            } catch {
              set("Choose a readable image up to 16 MB.");
            }
          }}
        />
      </label>
      {message}
      {target.image ? (
        <>
          <img
            className="preview"
            loading="lazy"
            src={target.image}
            alt="Local reference"
          />
          <button
            onClick={() => {
              delete target.image;
              save();
            }}
          >
            Remove image
          </button>
        </>
      ) : (
        <small>No photo · text guide available</small>
      )}
    </>
  );
}
export function Gym({ d, save }: Props) {
  const gym = d.gyms.find((g) => g.id === d.gym)!;
  return (
    <section>
      <h2>Gym profile</h2>
      <select
        aria-label="Active gym"
        value={d.gym}
        onChange={(ev) => {
          d.gym = ev.target.value;
          save();
        }}
      >
        {d.gyms.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          const name = String(new FormData(ev.currentTarget).get("gym")).trim();
          if (!name) return;
          d.gym = id();
          d.gyms.push({ id: d.gym, name });
          ev.currentTarget.reset();
          save();
        }}
      >
        <input required name="gym" placeholder="Gym name" />
        <button>Add gym</button>
      </form>
      <h2>Equipment</h2>
      <p>
        Assign items to {gym.name}. Only verified, enabled items are scheduled.
        Changes apply to future sessions.
      </p>
      <p>
        Local images ·{" "}
        {(
          ([...d.exercises, ...d.equipment].reduce(
            (a, x) => a + (x.image?.length ?? 0),
            0,
          ) *
            0.75) /
          1e6
        ).toFixed(2)}{" "}
        MB compressed
      </p>
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          const name = String(
            new FormData(ev.currentTarget).get("gear"),
          ).trim();
          if (!name) return;
          d.equipment.push({ id: id(), name, available: true, gyms: [d.gym] });
          save();
          ev.currentTarget.reset();
        }}
      >
        <input required name="gear" placeholder="Equipment name" />
        <button>Add equipment</button>
      </form>
      {d.equipment.map((g) => (
        <Disclosure
          key={g.id}
          title={
            <>
              {g.name} ·{" "}
              {g.excluded
                ? "Excluded by owner"
                : g.disabled
                  ? "Disabled"
                  : g.unverified
                    ? "Unverified"
                    : g.gyms?.includes(d.gym)
                      ? "Available"
                      : "Unavailable"}
            </>
          }
        >
          {isBand(g.id) && (
            <>
              <p>Long-loop band · color does not identify tension.</p>
              <label>
                Band manufacturer
                <input
                  value={g.manufacturer ?? ""}
                  onChange={(ev) => {
                    g.manufacturer = ev.target.value;
                    save();
                  }}
                />
              </label>
              <label>
                Verified range with units
                <input
                  value={g.range ?? ""}
                  placeholder="Unknown"
                  onChange={(ev) => {
                    g.range = ev.target.value;
                    save();
                  }}
                />
              </label>
            </>
          )}
          <label>
            Equipment name
            <input
              value={g.name}
              onChange={(ev) => {
                g.name = ev.target.value;
                save();
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={g.gyms?.includes(d.gym) ?? false}
              onChange={(ev) => {
                g.gyms = ev.target.checked
                  ? [...(g.gyms ?? []), d.gym]
                  : g.gyms?.filter((x) => x !== d.gym);
                save();
              }}
            />
            Assigned to {gym.name}
          </label>
          <label>
            <input
              type="checkbox"
              checked={!g.unverified}
              onChange={() => {
                g.unverified = !g.unverified;
                save();
              }}
            />
            Verified for use
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!g.disabled}
              onChange={() => {
                g.disabled = !g.disabled;
                save();
              }}
            />
            Disabled in all gyms
          </label>
          {g.category && <p>{g.category}</p>}
          <Photo target={g} save={save} />
        </Disclosure>
      ))}
    </section>
  );
}
export function Guidance({ d, e }: { d: Props["d"]; e: Exercise }) {
  const cable = cables[e.id];
  const alternate = d.exercises.find((x) => x.name === e.alternative);
  const gear = (
    cable
      ? [...new Set([d.gearAliases.dual ?? "dual", e.gear])]
      : requirements(e)
  ).map((x) => d.equipment.find((g) => g.id === (d.gearAliases[x] ?? x)));
  return (
    <>
      <p>
        {e.category ?? (e.type >= 3 ? "Cardio" : "Strength")} ·{" "}
        {methods[tracking(e)]} ·{" "}
        {e.difficulty ??
          ([2, 3].includes(e.method ?? 0) || e.gear === "2"
            ? "Intermediate"
            : "Beginner")}{" "}
        · {e.type === 2 || lateralHold(e.id) ? "Unilateral" : "Bilateral"}
      </p>
      <p>
        {gear.map((g) => g?.name).join(" + ")} · {modes[resistance(e)]}{" "}
        {!available(d, e) && "· Unavailable in active gym"}
      </p>
      {cable && (
        <p>
          {cable.height} · {cable.pair ? "Two cables" : "One cable"} ·{" "}
          {cable.start}{" "}
          {["clat", "vlat"].includes(e.id)
            ? "Sit upright with knees soft."
            : cable.attachments.includes("ankle")
              ? "Keep the support foot planted and knee soft."
              : "Plant feet about hip-width or use a stable split stance."}
          <br />
          {cable.attachments
            .map(
              (id) =>
                attachments[id] +
                " · " +
                (ready(d, id)
                  ? "Confirmed"
                  : lookup(d, id)?.unverified
                    ? "Unverified"
                    : "Missing"),
            )
            .join(" / ")}
        </p>
      )}
      {gear.map(
        (g) =>
          g?.image && (
            <img key={g.id} alt={g.name} loading="lazy" src={g.image} />
          ),
      )}
      <p>Solo · {body[e.id]?.safety ?? safety(e)}</p>
      {body[e.id] ? (
        <>
          <p>Easier · {body[e.id].easier}</p>
          <p>Harder · {body[e.id].harder}</p>
          <p>
            Keep 3–4 reps in reserve. Add one controlled rep or a few seconds at
            a time. Try a harder variation only when the upper target feels
            comfortable.
          </p>
        </>
      ) : (
        <>
          <p>
            Alternative ·{" "}
            {e.id === "1" &&
            d.exercises.some(
              (x) => x.id === "jammer" && !x.archived && available(d, x),
            )
              ? "Standing bilateral jammer press"
              : alternate && (alternate.archived || !available(d, alternate))
                ? "Choose an available movement in Substitute or rest"
                : (e.alternative ??
                  (e.type >= 3
                    ? "Comfortable walking"
                    : e.gear === "1"
                      ? "Cable exercise for the same muscle group"
                      : "Bodyweight variation or rest"))}
          </p>
        </>
      )}{" "}
    </>
  );
}

// Large catalogs should not instantiate every editor and decode all images on first paint.
export function Disclosure({
  title,
  children,
  className,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [expanded, set] = useState(false);
  return (
    <details
      className={className}
      onToggle={(ev) => set(ev.currentTarget.open)}
    >
      <summary>{title}</summary>
      {expanded && children}
    </details>
  );
}
