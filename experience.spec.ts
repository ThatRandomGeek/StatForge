import { previousWeek } from "./ui";
import { button } from "./ui";
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function backup(p: Page) {
  const file = p.waitForEvent("download");
  await click(p, "Export JSON");
  return JSON.parse(readFileSync(await (await file).path(), "utf8"));
}
test.beforeEach(async ({ page: p }) => {
  await previousWeek(p);
  await p.getByText("v0.1.6").waitFor();
});
test("quick sets, edits, timer recovery and summary", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 660 });
  await click(p, "Sunday");
  await click(p, "Start workout");
  await click(p, "Skip");
  const press = p.locator("article");
  await click(p, "Open exercise guide");
  await expect(press.getByText(/flat bench/).first()).toBeVisible();
  await click(p, "Close guide");
  await press.getByLabel("reps", { exact: true }).fill("8");
  await click(p, "Increase reps");
  await click(p, "Decrease reps");
  await click(p, "Increase lb per dumbbell");
  await expect(
    press.getByLabel("lb per dumbbell", { exact: true }),
  ).toHaveValue("5");
  await click(p, "Log set");
  await expect(press.getByLabel("reps", { exact: true })).toHaveValue("8");
  await click(p, "+30s");
  await expect(p.getByText(/Rest (90|8\d)s/)).toBeVisible();
  await p.clock.setFixedTime(new Date(Date.now() + 60000));
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(p.getByText(/Rest [23]\ds/)).toBeVisible();
  await click(p, "Skip rest");
  await click(p, "Log set");
  await click(p, "Skip rest");
  await click(p, "Previous Exercise");
  await click(p, "Undo");
  await click(p, "Edit set");
  await click(p, "Increase reps");
  await click(p, "Save changes");
  await expect(press.getByText(/9 reps/)).toBeVisible();
  await button(p, "+ Add exercise").click();
  await p
    .getByLabel("Add exercise")
    .selectOption({ label: "One-arm dumbbell row" });
  const row = p.locator("article").last();
  await row.getByLabel("left reps", { exact: true }).fill("4");
  await row.getByLabel("right reps", { exact: true }).fill("6");
  await row.getByLabel("lb per dumbbell", { exact: true }).fill("10");
  await row.getByText("Log set").click();

  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  p.on("dialog", (dialog) => dialog.accept());
  await click(p, "Finish");
  await expect(p.getByText("19 reps · 190 lb lifted")).toBeVisible();
  await expect(p.getByText("Skipped · Treadmill warm-up")).toBeVisible();
  await p.getByLabel("Workout notes").fill("Test session");
  await p.reload();
  await click(p, "History");
  await p.locator("summary").first().click();
  await expect(p.getByLabel("Workout notes")).toHaveValue("Test session");
  await click(p, "Edit set");
  await click(p, "Decrease lb per dumbbell");
  await click(p, "Save changes");
  await expect(p.getByText("19 reps · 100 lb lifted")).toBeVisible();
  await expect(p.getByText(/Personal records ·/)).not.toContainText(
    "bench press",
  );
  await click(p, "Undo");
  await expect(p.getByText("10 reps · 100 lb lifted")).toBeVisible();
});
test("search, combine filters, archive and restore visibility", async ({
  page: p,
}) => {
  await click(p, "Settings");
  await p.getByPlaceholder("Search exercises").fill("press");
  await p.getByLabel("Filter muscle").selectOption({ label: "Triceps" });
  await p.getByLabel("Filter type").selectOption({ label: "Strength" });
  await p.getByLabel("Filter equipment").selectOption({ label: "Dumbbells" });
  const bench = p.getByText("Dumbbell bench press", { exact: true });
  await expect(bench).toBeVisible();
  await expect(p.getByText("Dumbbell fly", { exact: true })).toHaveCount(0);
  await click(p, "Archive");
  await expect(bench).toHaveCount(0);
  await p.getByLabel("View archived").check();
  await expect(bench).toBeVisible();
  await click(p, "Unarchive");
});
test("measurement history and guarded restore", async ({ page: p }) => {
  await click(p, "Stats");
  await p.getByText(/Body measurements/).click();
  for (const [date, lb] of [
    ["2026-12-01", "160"],
    ["2026-12-02", "161"],
  ]) {
    await p.getByLabel("Date", { exact: true }).fill(date);
    await p.getByLabel("Weight (lb)").fill(lb);
    await p.getByLabel("Waist (in)").fill("32");
    await click(p, "Save measurement");
  }
  await expect(p.getByText(/161 lb .*\+1 since first/)).toBeVisible();
  await click(p, "Settings");
  const data = await backup(p);
  expect(data.version).toBe("0.1.6");
  const upload = (raw: unknown) =>
    p.getByLabel("Restore JSON backup").setInputFiles({
      name: "backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(raw)),
    });
  for (const bad of [
    {},
    { ...data, version: "5" },
    { ...data, measurements: [data.measurements[0], data.measurements[0]] },
  ]) {
    await upload(bad);
    await expect(p.getByRole("status")).toContainText("Invalid");
    await expect(p.getByText("Replace local data")).toHaveCount(0);
  }
  data.measurements.pop();
  await upload(data);
  await expect(p.getByText(/measurements 1/)).toBeVisible();
  p.once("dialog", (dialog) => dialog.dismiss());
  await click(p, "Replace local data");
  expect((await backup(p)).measurements).toHaveLength(2);
  p.once("dialog", (dialog) => dialog.accept());
  await Promise.all([p.waitForEvent("load"), click(p, "Replace local data")]);
  await click(p, "Stats");
  await p.getByText("Body measurements · 1").click();
  await expect(p.getByText(/2026-12-01 · 160 lb/)).toBeVisible();
});
test("migrate unversioned v0.1.0 IndexedDB including active drafts and kg history", async ({
  page: p,
}) => {
  await click(p, "Settings");
  const d = await backup(p);
  for (const k of ["version", "increment", "auto", "buzz"]) delete d[k];
  d.routines = d.routines.slice(0, 7);
  d.routineExercises = d.routineExercises.filter(
    (r: { routine: string }) =>
      !r.routine.startsWith("forge-") && !r.routine.startsWith("quest-"),
  );
  d.equipment = d.equipment.slice(0, 5);
  d.exercises = d.exercises.slice(0, 22);
  const item = { id: "bench", exercise: "1", count: 3, target: "10" };
  const session = {
    id: "old",
    name: "Legacy",
    start: 1000,
    end: 2000,
    running: 0,
    elapsed: 1000,
    rest: 0,
    items: [item],
  };
  d.sessions = [
    session,
    {
      ...session,
      id: "open",
      end: 0,
      items: [{ ...item, id: "new", draft: { "kg per dumbbell": "10" } }],
    },
  ];
  d.sets = [
    {
      id: "set",
      session: "old",
      item: "bench",
      exercise: "1",
      values: { reps: "8", "kg per dumbbell": "10" },
    },
  ];
  d.records = [{ id: "best", log: "set", exercise: "1", weight: 10 }];
  await p.evaluate(
    (raw) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("statforge");
        req.onsuccess = () => {
          const tx = req.result.transaction("state", "readwrite");
          tx.objectStore("state").put(raw, "v1");
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    d,
  );
  await p.reload();
  await expect(p.getByText(/Previous · 8 reps · 10 kg/)).toBeVisible();
  expect(
    Number(await p.getByLabel("lb per dumbbell", { exact: true }).inputValue()),
  ).toBeCloseTo(22.046);
  await click(p, "Settings");
  const updated = await backup(p);
  expect(updated.sets).toEqual(d.sets);
  expect(updated.records).toEqual(d.records);
  expect(updated.sessions).toHaveLength(2);
  expect(updated.increment).toBe(5);
});
test("custom increment, timer presets, substitution and bodyweight", async ({
  page: p,
}) => {
  await click(p, "Settings");
  await p.getByLabel("Weight step (lb)").fill("2.5");
  await click(p, "30s");
  await click(p, "Train");
  await click(p, "Sunday");
  await click(p, "Start workout");
  await click(p, "Skip");
  await click(p, "Increase lb per dumbbell");
  await expect(
    p.getByLabel("lb per dumbbell", { exact: true }).first(),
  ).toHaveValue("2.5");
  await click(p, "Substitute");
  await p.getByLabel("Substitute exercise").selectOption({ label: "Push-up" });
  const push = p.locator("article");
  await push.getByLabel("reps", { exact: true }).fill("5");
  await expect(push.getByLabel("lb", { exact: true })).toHaveCount(0);
  await push.getByText("Log set").click();
  await expect(p.getByText(/Rest (30|2\d)s/)).toBeVisible();
  await click(p, "Skip rest");
  await p.getByText(/Logging settings/).click();
  await p.getByLabel("Auto-start rest").uncheck();
  await push.getByText("Log set").click();
  await expect(p.getByRole("button", { name: "Skip rest" })).toHaveCount(0);
});
test("custom guidance and local reference survive an offline reload", async ({
  page: p,
  context,
}) => {
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click(p, "Settings");
  await p.getByPlaceholder("Exercise name").fill("Demo movement");
  await click(p, "Add exercise");
  const card = p.locator("article").last();
  await card.getByText("Edit guidance & image").click();
  await card.getByLabel("Name", { exact: true }).fill("Demo squat");
  await card.getByLabel("Primary muscle").fill("Quads");
  await card
    .getByLabel("Instructions and cues")
    .fill("Keep both feet planted.");
  await card
    .getByLabel(/Local reference image/)
    .setInputFiles("public/icon-192.png");
  await card.getByText("Remove image").waitFor();
  await context.setOffline(true);
  await p.reload();
  await click(p, "Sunday");
  await click(p, "Start workout");
  await button(p, "+ Add exercise").click();
  await p.getByLabel("Add exercise").selectOption({ label: "Demo squat" });
  await click(p, "Open exercise guide");
  await expect(card.locator(".diagram")).toContainText("Text guide");
  await expect(card.getByText("Keep both feet planted.")).toBeVisible();
  await expect(card.locator("dialog img")).toHaveJSProperty(
    "naturalWidth",
    192,
  );
});
