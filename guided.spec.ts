import { test, expect, type Page } from "@playwright/test";
import { button, jump } from "./ui";
import { validate, type Data } from "./schema";
import { progress } from "./completion";
import { illustrated } from "./illustration";
import { distance, external } from "./metrics";
const click = (p: Page, n: string) => button(p, n).click();
const field = (p: Page, n: string) => p.getByLabel(n, { exact: true });
async function begin(p: Page, day = "Monday") {
  await p.goto("/");
  await click(p, day);
  await click(p, "Start workout");
  await expect(p.locator("article")).toHaveCount(1);
}
async function snapshot(p: Page): Promise<Data> {
  return p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("statforge");
      r.onsuccess = () => resolve(r.result);
    });
    return new Promise<Data>((resolve) => {
      const r = db.transaction("state").objectStore("state").get("v1");
      r.onsuccess = () => {
        resolve(r.result);
        db.close();
      };
    });
  });
}
async function reopen(p: Page, d: Data) {
  await p.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("statforge");
      r.onsuccess = () => resolve(r.result);
    });
    await new Promise<void>((resolve) => {
      const tx = db.transaction("state", "readwrite");
      tx.objectStore("state").put(d, "v1");
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
    });
  }, d);
  await p.reload();
}
test("two carry efforts, balanced sides, extra work, edit and undo", async ({
  page: p,
}) => {
  await begin(p);
  await jump(p, "Farmer’s carry");
  const ft = field(p, "ft per trip");
  await expect(ft).toHaveValue("60");
  await click(p, "One way · 30 ft");
  await expect(ft).toHaveValue("30");
  await click(p, "Round trip · 60 ft");
  await field(p, "lb per implement").fill("30");
  await field(p, "trips").fill("2");
  await expect(p.locator(".live")).toContainText(
    "60 lb combined · 120 ft total",
  );
  await click(p, "Log effort");
  await expect(p.getByText("1 of 2 efforts completed")).toBeVisible();
  await click(p, "Skip rest");
  await click(p, "Log effort");
  await expect(p.locator(".exercise-top h2")).toHaveText("Suitcase carry");
  await expect(p.locator(".notice")).toContainText("Completed 2/2");
  await expect(button(p, "Log effort")).toHaveCount(0);
  await click(p, "Pause rest");
  await click(p, "+15s");
  await p.reload();
  await click(p, "Resume rest");
  await click(p, "Skip rest");
  await click(p, "Previous Exercise");
  await expect(p.locator(".aggregate")).toContainText(/240 ft total.*40s work/);
  await expect(button(p, "Log effort")).toHaveCount(0);
  const d = validate(await snapshot(p));
  expect(d.sets.map(distance)).toEqual([120, 120]);
  expect(d.sets.map((l) => external(l))).toEqual([60, 60]);
  await click(p, "Edit set");
  await click(p, "Save changes");
  await expect(p.locator(".record")).toHaveCount(2);
  await click(p, "Add Extra Set");
  await expect(button(p, "Log effort")).toBeVisible();
  await click(p, "Undo");
  await expect(p.getByText("1 of 2 efforts completed")).toBeVisible();
  await click(p, "Log effort");
  await click(p, "Skip rest");
  await expect(field(p, "Side")).toHaveValue("Left");
  await field(p, "lb per implement").fill("15");
  await click(p, "Log effort");
  await click(p, "Skip rest");
  await expect(field(p, "Side")).toHaveValue("Right");
  await click(p, "Log effort");
  await expect(p.locator(".exercise-top h2")).toHaveText("Sit-up");
  const saved = validate(await snapshot(p));
  const suit = saved.sessions[0].items.find((i) => i.exercise === "suitcase")!;
  expect(progress(saved, suit).done).toBe(true);
  expect(progress(saved, { ...suit, perSide: true }).done).toBe(false);
});
test("row remains active after set one, rejects duplicate submissions, warns before early finish", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 730 });
  await begin(p);
  await jump(p, "Seated cable row");
  await field(p, "stack selection").fill("5");
  await p.locator("article form").evaluate((el: HTMLFormElement) => {
    el.requestSubmit();
    el.requestSubmit();
  });
  await expect(p.getByText("1 of 2 sets completed")).toBeVisible();
  await expect(p.locator(".exercise-top h2")).toHaveText("Seated cable row");
  p.once("dialog", async (dialog) => {
    expect(dialog.message()).toContain("Seated cable row (1/2)");
    await dialog.dismiss();
  });
  await click(p, "Finish");
  await click(p, "Skip rest");
  await click(p, "Log set");
  await expect(p.locator(".exercise-top h2")).toHaveText("Preacher curl");
  await expect.poll(() => p.evaluate(() => scrollY)).toBe(0);
  await click(p, "Skip rest");
  await field(p, "left reps").fill("14");
  await field(p, "right reps").fill("14");
  await click(p, "Log set");
  p.once("dialog", (dialog) => dialog.accept());
  await click(p, "Finish");
  await expect(p.getByText(/1 completed · 1 partial/)).toBeVisible();
  expect(validate(await snapshot(p)).sets).toHaveLength(3);
});
test("offline timer survives closing the page, final effort opens review", async ({
  page: p,
  context,
}) => {
  await begin(p);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const d = await snapshot(p);
  d.sessions[0].items.splice(1);
  await reopen(p, d);
  await click(p, "Start work");
  await click(p, "Reset");
  await click(p, "Start work");
  await p.waitForTimeout(1100);
  await context.setOffline(true);
  await p.close();
  const q = await context.newPage();
  await q.goto("/");
  await click(q, "Pause work");
  await expect(q.locator(".work b")).not.toHaveText("Work 0:00");
  await click(q, "Resume work");
  await click(q, "Stop");
  await expect(field(q, "min")).not.toHaveValue("5");
  await click(q, "Log time");
  await expect(q.getByText("Workout Summary")).toBeVisible();
  await expect(q.locator("article")).toHaveCount(0);
  expect((await snapshot(q)).cardio).toHaveLength(1);
});
test("two full rounds require every station, optional work follows", async ({
  page: p,
}) => {
  await begin(p, "Saturday");
  const d = await snapshot(p);
  const s = d.sessions[0];
  s.items = s.items.filter((i) => ["farmer", "push"].includes(i.exercise));
  d.auto = false;
  await reopen(p, d);
  for (let r = 1; r <= 2; r++) {
    await expect(p.locator(".roundline")).toContainText("Round " + r);
    await field(p, "added plates lb").fill("0");
    await field(p, "duration sec").fill("12");
    await click(p, "Log effort");
    await expect(field(p, "ft per trip")).toHaveValue(r === 1 ? "60" : "30");
    await click(p, "One way · 30 ft");
    await field(p, "lb per implement").fill("10");
    await click(p, "Log effort");
    await expect(p.locator(".roundline")).toContainText(r + " of 2 rounds");
  }
  await click(p, "Add optional round");
  await expect(field(p, "ft per trip")).toHaveValue("30");
  expect(validate(await snapshot(p)).sessions[0].circuit?.completed).toBe(2);
});
test("v0.1.2 in progress and customized targets survive migration, poses cover defaults", async ({
  page: p,
}) => {
  await begin(p);
  await jump(p, "Farmer’s carry");
  await field(p, "lb per implement").fill("10");
  await field(p, "ft per trip").fill("47");
  await click(p, "Log effort");
  const d = await snapshot(p);
  const s = d.sessions[0];
  expect(
    d.routineExercises.filter(
      (i) =>
        i.routine.startsWith("forge-") && !illustrated.includes(i.exercise),
    ),
  ).toEqual([]);
  expect(d.equipment.find((g) => g.id === "shrug")?.name).toContain(
    "Ground Base Jammer",
  );
  d.version = "0.1.2";
  delete s.cursor;
  delete s.guided;
  s.items = s.items.slice(5);
  const custom = d.routineExercises.find((i) => i.id === "forge-5-ballcarry")!;
  custom.exercise = "ballcarry";
  custom.count = 4;
  d.exercises = d.exercises.filter(
    (e) => !["jammer", "jammer-one", "pulldown2"].includes(e.id),
  );
  const updated = validate(d);
  expect(updated.sets).toEqual(d.sets);
  expect(updated.routineExercises).toContainEqual(custom);
  await reopen(p, d);
  await expect(p.locator(".exercise-top h2")).toHaveText("Farmer’s carry");
  await expect(field(p, "ft per trip")).toHaveValue("47");
  await expect(p.locator(".diagram svg.anatomy")).toHaveAttribute(
    "data-pose",
    "farmer",
  );
  await click(p, "Open exercise guide");
  await expect(p.locator("dialog")).toContainText("Primary · Grip");
  await expect(p.locator("dialog")).toContainText("Secondary · Core");
});
for (const width of [320, 390, 430, 1280])
  test(
    "active controls, drawing and keyboard " + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 780 });
      await begin(p);
      await jump(p, "Farmer’s carry");
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
        width,
      );
      const svg = p.locator(".diagram svg.anatomy");
      await expect(svg).toBeInViewport();
      expect((await svg.boundingBox())!.width).toBeLessThan(220);
      await field(p, "ft per trip").focus();
      if (width < 800) {
        await p.evaluate(() => {
          Object.defineProperty(visualViewport, "height", {
            value: 430,
            configurable: true,
          });
          visualViewport!.dispatchEvent(new Event("resize"));
        });
        await expect(p.locator("nav")).toBeHidden();
        await p.evaluate(() => {
          Reflect.deleteProperty(visualViewport!, "height");
          visualViewport!.dispatchEvent(new Event("resize"));
        });
        await expect(p.locator("nav")).toBeVisible();
      }
      await button(p, "Log effort").click({ trial: true });
    },
  );
test("replace remaining carry work with a timed hold and preserve the original log", async ({
  page: p,
}) => {
  await begin(p);
  await jump(p, "Farmer’s carry");
  await field(p, "lb per implement").fill("10");
  await click(p, "Log effort");
  await click(p, "Skip rest");
  await click(p, "Substitute");
  const picker = field(p, "Substitute exercise");
  await expect(picker).not.toContainText("Medicine ball");
  await picker.selectOption({ label: "Farmer’s hold" });
  await expect(field(p, "ft per trip")).toHaveCount(0);
  await field(p, "lb per implement").fill("10");
  await field(p, "duration sec").fill("15");
  await click(p, "Log effort");
  await click(p, "Skip rest");
  await click(p, "Previous Exercise");
  await expect(button(p, "Add Extra Set")).toBeVisible();
  await click(p, "Add Extra Set");
  await click(p, "Log effort");
  await expect(p.locator(".record")).toHaveCount(2);
  await click(p, "Overview");
  await expect(
    p.locator(".exercise-list button").filter({ hasText: "Farmer’s carry" }),
  ).toContainText("Substituted");
  const d = validate(await snapshot(p));
  expect(d.sets.map((l) => l.exercise)).toEqual(["farmer", "hold", "hold"]);
});
test("bodyweight set targets, timed plank, records, previous performance and offline history", async ({
  page: p,
  context,
}) => {
  await begin(p, "Sunday");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload();
  await jump(p, "Push-up");
  await expect(field(p, "reps")).toHaveValue("8");
  await click(p, "Log set");
  await expect(p.getByText("1 of 2 sets completed")).toBeVisible();
  await click(p, "Skip rest");
  await field(p, "reps").fill("10");
  await click(p, "Log set");
  await expect(p.locator(".exercise-top h2")).toHaveText("Front plank");
  await click(p, "Skip rest");
  await expect(field(p, "duration sec")).toHaveValue("20");
  await click(p, "Start work");
  await p.waitForTimeout(1100);
  await click(p, "Stop");
  const seconds = Number(await field(p, "duration sec").inputValue());
  expect(seconds).toBeGreaterThan(0);
  expect(seconds).toBeLessThan(20);
  await click(p, "Log time");
  await click(p, "Skip rest");
  await field(p, "duration sec").fill("25");
  await click(p, "Log time");
  await expect(p.locator(".exercise-top h2")).toHaveText("Cool-down");
  p.once("dialog", (d) => d.accept());
  await click(p, "Finish");
  await expect(p.getByText("18 reps · 0 lb lifted")).toBeVisible();
  await expect(p.getByText("Bodyweight · 18 reps")).toBeVisible();
  const d = validate(await snapshot(p));
  expect(d.records.map((r) => r.performance?.amount)).toEqual([
    8,
    10,
    seconds,
    25,
  ]);
  await p.reload();
  await click(p, "Sunday");
  await click(p, "Start workout");
  await jump(p, "Push-up");
  await expect(p.locator(".previous summary")).toContainText("10 reps");
  await jump(p, "Front plank");
  await expect(p.locator(".previous summary")).toContainText("25");
});
test("left and right plank quotas, duration records and safe effort", async ({
  page: p,
}) => {
  await begin(p);
  await jump(p, "Side plank");
  const side = field(p, "Side");
  for (const [n, s] of ["Left", "Left", "Right", "Right"].entries()) {
    await side.selectOption(s);
    await field(p, "duration sec").fill(String(15 + n));
    if (n === 3) {
      await p.locator(".effort summary").click();
      await p.getByLabel("RIR (0–10)").fill("0");
    }
    await click(p, "Log time");
    if (n < 3) {
      await expect(p.locator(".exercise-top h2")).toHaveText("Side plank");
      await click(p, "Skip rest");
      await p.reload();
    }
  }
  await expect(p.locator(".exercise-top h2")).toHaveText("Cool-down");
  p.once("dialog", (d) => d.accept());
  await click(p, "Finish");
  await expect(p.getByText(/Personal records ·/)).toContainText(
    "Side plank Right 17 s",
  );
  const d = validate(await snapshot(p));
  expect(d.records.map((r) => r.performance?.amount)).toEqual([15, 16, 17]);
  expect(d.sets).toHaveLength(4);
});
test("offline bodyweight guide coverage and campaign distribution", async ({
  page: p,
  context,
}) => {
  await begin(p, "Saturday");
  const d = await snapshot(p);
  const targets = [
    ["15", "12"],
    ["situp", "side-full"],
    ["12"],
    ["situp", "15", "12"],
    [],
    ["15", "situp"],
    ["15", "12"],
  ];
  targets.forEach((expected, day) => {
    const items = d.routineExercises.filter(
      (i) => i.routine === "forge-" + day,
    );
    for (const key of expected)
      expect(items.find((i) => i.exercise === key)?.count).toBe(
        day === 6 ? 1 : 2,
      );
  });
  expect(d.routines.find((r) => r.id === "forge-4")?.rest).toBe(true);
  for (const id of targets[6])
    expect(
      d.sessions[0].items.filter((i) => i.exercise === id).map((i) => i.round),
    ).toEqual([0, 1]);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload();
  await click(p, "Settings");
  await p
    .locator("details.guide")
    .evaluateAll((els) =>
      els.forEach((e) => ((e as HTMLDetailsElement).open = true)),
    );
  for (const id of [
    "15",
    "incline-push",
    "knee-push",
    "situp",
    "crunch",
    "12",
    "knee-plank",
    "side-full",
    "side",
  ]) {
    const svg = p.locator('svg[data-pose="' + id + '"]');
    await expect(svg).toBeVisible();
    for (const color of ["#ef4a43", "#f99a45"])
      expect(
        await svg.locator('[fill="' + color + '"]').count(),
      ).toBeGreaterThan(0);
    const guide = svg.locator("..");
    for (const phrase of ["Primary", "Secondary", "Easier", "Harder", "Solo"])
      await expect(guide).toContainText(phrase);
  }
});
test("side plank substitution carries only remaining side targets", async ({
  page: p,
}) => {
  await begin(p);
  await jump(p, "Side plank");
  await click(p, "Log time");
  await click(p, "Skip rest");
  await click(p, "Substitute");
  await field(p, "Substitute exercise").selectOption({
    label: "Modified side plank",
  });
  await expect(field(p, "Side")).toHaveValue("Right");
  for (const side of ["Right", "Left", "Right"]) {
    await field(p, "Side").selectOption(side);
    await click(p, "Log time");
    await click(p, "Skip rest");
  }
  await expect(p.locator(".exercise-top h2")).toHaveText("Cool-down");
  expect(validate(await snapshot(p)).sets).toHaveLength(4);
});
test("v0.1.3 minute logs, custom targets and active workouts remain unchanged", async ({
  page: p,
}) => {
  await begin(p);
  const d = await snapshot(p);
  d.version = "0.1.3";
  d.sessions[0].items = d.sessions[0].items.filter(
    (i) => i.exercise !== "situp" && i.exercise !== "side-full",
  );
  d.routineExercises = d.routineExercises.filter(
    (i) => !i.id.includes("-body-"),
  );
  d.exercises = d.exercises.filter(
    (e) =>
      ![
        "side-full",
        "knee-plank",
        "situp",
        "crunch",
        "incline-push",
        "knee-push",
      ].includes(e.id),
  );
  const custom = d.routineExercises.find((i) => i.id === "forge-0-fly")!;
  custom.count = 3;
  const old = {
    ...d.sessions[0],
    id: "prior",
    end: Date.now(),
    running: 0,
    cursor: "review",
    items: [{ id: "old-hold", exercise: "side", target: "0.25", count: 1 }],
  };
  d.sessions.unshift(old);
  d.sets.push({
    id: "old",
    exercise: "side",
    session: "prior",
    item: "old-hold",
    mode: 5,
    method: 5,
    gear: "0",
    gym: "bartolo",
    values: { min: "0.25" },
  });
  const updated = validate(d);
  expect(updated.sets).toEqual(d.sets);
  expect(updated.sessions).toEqual(d.sessions);
  expect(updated.routineExercises).toContainEqual(custom);
  expect(validate(updated)).toEqual(updated);
});
