import { previousWeek } from "./ui";
import { button, jump } from "./ui";
import { test, expect, type Page, type Locator } from "@playwright/test";
import { readFileSync } from "node:fs";
import { external, progression, distance } from "./metrics";
import type { Log, Data } from "./schema";
const click = (p: Page | Locator, name: string) =>
  p.getByRole("button", { name, exact: true }).first().click();
const field = (p: Locator, name: string) => p.getByLabel(name, { exact: true });
const card = (p: Page, name: string) =>
  p
    .locator("article")
    .filter({ has: p.locator("strong").filter({ hasText: name }) })
    .first();
async function download(p: Page, ext = "JSON") {
  await click(p, "Settings");
  const file = p.waitForEvent("download");
  await click(p, "Export " + ext);
  return readFileSync(await (await file).path(), "utf8");
}
async function restore(p: Page, data: unknown) {
  await p.getByLabel("Restore JSON backup").setInputFiles({
    name: "restore.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
}
test("resistance and safe progression", () => {
  const base: Log = {
    id: "l",
    item: "i",
    session: "s",
    exercise: "1",
    mode: 0,
    implements: 2,
    values: {
      "lb per dumbbell": "30",
      reps: "15",
      technique: "Controlled",
      RIR: "3",
    },
  };
  expect(external(base)).toBe(60);
  expect(
    external({ ...base, mode: 1, implements: 1, values: { lb: "20" } }),
  ).toBe(20);
  for (const mode of [4, 7, undefined])
    expect(external({ ...base, mode })).toBeNull();
  const sled = {
    ...base,
    mode: 3,
    implements: 1,
    values: { "added plates lb": "45", "ft per trip": "30", trips: "3" },
  };
  expect(distance(sled)).toBe(90);
  expect(external(sled)).toBeNull();
  expect(
    external({ ...sled, values: { ...sled.values, "empty sled lb": "50" } }),
  ).toBe(95);
  expect(progression(base, "10–15")).toContain("optional");
  for (const change of [{ RIR: "0" }, { technique: "" }, { reps: "14" }])
    expect(
      progression({ ...base, values: { ...base.values, ...change } }, "10–15"),
    ).toBe("");
});
test("survey, conditional availability, optional rest and selectable legacy campaign", async ({
  page: p,
}) => {
  await previousWeek(p);
  await click(p, "Campaign");
  await click(p, "Wednesday");
  await p.getByLabel("Optional Wednesday rest").check();
  await p.reload();
  await click(p, "Wednesday");
  await expect(p.getByRole("heading", { name: "Rest day" })).toBeVisible();
  await click(p, "Campaign");
  await click(p, "Sunday");
  await p.getByLabel("Select campaign").selectOption("original");
  await expect(p.getByLabel("Routine", { exact: true })).toHaveValue(
    "Chest and Triceps",
  );
  await p.getByLabel("Select campaign").selectOption("forge");
  await expect(p.getByLabel("Routine", { exact: true })).toHaveValue(
    "The Vanguard",
  );
  const d: Data = JSON.parse(await download(p));
  expect(d.sessions).toHaveLength(0);
  expect(d.gyms[0].name).toBe("Bartolo Forte");
  expect(d.equipment.find((g) => g.id === "ball")?.unverified).toBe(false);
  for (const id of ["second", "belt", "step", "shrug"])
    expect(d.equipment.find((g) => g.id === id)?.available).toBe(true);
  expect(d.equipment.find((g) => g.id === "neck")?.excluded).toBe(true);
  expect(d.routineExercises.some((i) => i.exercise === "stepup")).toBe(true);
  for (const key of ["strap", "kb", "battle", "box"])
    expect(d.equipment.find((g) => g.id === key)?.gyms).toEqual([]);
  for (const key of ["pull", "drag", "legpress", "ballsquat", "slam"]) {
    expect(d.exercises.some((e) => e.id === key)).toBeTruthy();
    expect(d.routineExercises.some((i) => i.exercise === key)).toBeFalsy();
  }
  await p.getByText("Rogue weighted push sled · Available").click();
  await p
    .locator("details")
    .filter({ has: p.getByText("Rogue weighted push sled · Available") })
    .getByLabel("Disabled in all gyms")
    .check();
  await click(p, "Home");
  await click(p, "Tuesday");
  await expect(card(p, "Sled push")).toHaveCount(0);
});
test("circuit, carries, sled, recovery, completion and exports", async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 320, height: 680 });
  await previousWeek(p);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click(p, "Saturday");
  await click(p, "Start workout");
  const sled = card(p, "Sled push");
  await expect(field(sled, "ft per trip")).toHaveValue("30");
  await expect(field(sled, "Estimated lane length")).toBeChecked();
  await field(sled, "added plates lb").fill("45");
  await field(sled, "trips").fill("3");
  await field(sled, "duration sec").fill("65");
  await click(sled, "Log effort");
  await click(p, "Skip rest");
  await click(p, "Previous Exercise");
  await expect(sled.locator(".aggregate")).toContainText("90 ft total");
  await jump(p, "Farmer’s carry");
  const carry = card(p, "Farmer’s carry");
  await field(carry, "lb per implement").fill("20");
  await field(carry, "ft per trip").fill("40");
  await field(carry, "trips").fill("2");
  await click(carry, "Log effort");
  await click(p, "Skip rest");
  await click(p, "Previous Exercise");
  await expect(carry.locator(".aggregate")).toContainText("80 ft total");
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await click(p, "Pause");
  await context.setOffline(true);
  await p.reload();
  await click(p, "Resume");
  await jump(p, "Low step-ups");
  for (const name of [
    "Low step-ups",
    "Pallof press",
    "Medicine ball bear-hug carry",
    "Push-up",
    "Front plank",
  ])
    await click(card(p, name), "Skip");

  await expect(p.getByText(/0 of 2 rounds/)).toBeVisible();
  await p.reload();
  await field(sled, "ft per trip").fill("25");
  await field(sled, "Estimated lane length").uncheck();
  await field(sled, "added plates lb").fill("20");
  await field(sled, "duration sec").fill("25");
  await field(sled, "trips").fill("1");
  await click(sled, "Log effort");
  await click(p, "Skip rest");
  for (const name of [
    "Farmer’s carry",
    "Low step-ups",
    "Pallof press",
    "Medicine ball bear-hug carry",
    "Push-up",
    "Front plank",
  ])
    await click(card(p, name), "Skip");

  await expect(p.getByText("Add optional round")).toHaveCount(0);
  p.once("dialog", (dialog) => dialog.accept());
  await click(p, "Finish");
  await expect(p.getByText(/0 of 2 rounds/)).toBeVisible();
  await expect(p.getByText("115 ft est.")).toBeVisible();
  const csv = await download(p, "CSV");
  expect(csv).toContain("Total ft");
  expect(csv).toContain("ft per trip=25");
  expect(csv).toContain("implements=2");
  const data: Data = JSON.parse(await download(p));
  expect(data.sessions[0].circuit?.completed).toBe(0);
  expect(data.sets).toHaveLength(3);
  expect(data.metadata["sets/" + data.sets[0].id].createdAt).toBeTruthy();
  await restore(p, { ...data, sets: [...data.sets, data.sets[0]] });
  await expect(p.getByRole("status")).toContainText("Invalid");
  await restore(p, data);
  p.once("dialog", (dialog) => dialog.accept());
  await Promise.all([p.waitForEvent("load"), click(p, "Replace local data")]);
  expect(JSON.parse(await download(p)).sets).toHaveLength(3);
});
test("v0.1.1 backup keeps records, custom settings and original plan", async ({
  page: p,
}) => {
  await previousWeek(p);
  const d = JSON.parse(await download(p));
  d.version = "0.1.1";
  d.increment = 2.5;
  d.auto = false;
  d.routines = d.routines.slice(0, 7);
  d.routines[0].name = "Saved Sunday";
  d.routineExercises = d.routineExercises.filter(
    (r: { routine: string }) =>
      !r.routine.startsWith("forge-") && !r.routine.startsWith("quest-"),
  );
  d.exercises = d.exercises.slice(0, 22);
  d.equipment = d.equipment.slice(0, 5);
  d.measurements = [{ id: "m", date: 1000, waist: 32 }];
  d.sessions = [
    {
      id: "first",
      name: "Saved Sunday",
      start: 1000,
      end: 2000,
      running: 0,
      elapsed: 1000,
      rest: 0,
      items: [{ id: "extension", exercise: "5", count: 2, target: "12" }],
    },
  ];
  d.sets = [
    {
      id: "set",
      session: "first",
      exercise: "5",
      item: "extension",
      values: { reps: "12", "lb per dumbbell": "20" },
    },
  ];
  d.records = [{ id: "record", log: "set", exercise: "5", weight: 9.0718474 }];
  await restore(p, d);
  p.once("dialog", (dialog) => dialog.accept());
  await Promise.all([p.waitForEvent("load"), click(p, "Replace local data")]);
  await click(p, "History");
  await p.locator("summary").first().click();
  await expect(p.getByText(/Legacy · resistance unspecified/)).toBeVisible();
  const migrated = JSON.parse(await download(p));
  for (const k of [
    "sessions",
    "sets",
    "records",
    "measurements",
    "increment",
    "auto",
  ])
    expect(migrated[k]).toEqual(d[k]);
  expect(migrated.routines[0].name).toBe("Saved Sunday");
  expect(migrated.routines).toHaveLength(28);
});
test("work intervals and a unilateral carry preserve units and IDs", async ({
  page: p,
}) => {
  await previousWeek(p);
  await click(p, "Monday");
  await click(p, "Start workout");
  await jump(p, "Suitcase carry");
  const suit = card(p, "Suitcase carry");
  await field(suit, "Side").selectOption("Left");
  await field(suit, "lb per implement").fill("15");
  await field(suit, "ft per trip").fill("20");
  await field(suit, "trips").fill("2");
  await click(suit, "Log effort");
  await button(p, "+ Add exercise").click();
  await p
    .getByLabel("Add exercise")
    .selectOption({ label: "Walking intervals" });
  const walk = card(p, "Walking intervals");
  for (const [k, v] of [
    ["work sec", "40"],
    ["recovery sec", "20"],
    ["cycles", "3"],
  ])
    await field(walk, k).fill(v);
  await click(walk, "Log effort");
  p.once("dialog", (dialog) => dialog.accept());
  await click(p, "Finish");
  const d: Data = JSON.parse(await download(p));
  expect(d.sets[0].values.side).toBe("Left");
  expect(distance(d.sets[0])).toBe(40);
  expect(d.metadata["intervals/" + d.sets[1].interval]).toBeDefined();
  await restore(p, d);
  await expect(p.getByText("Backup preview")).toBeVisible();
});
test("equipment photo can be compressed, replaced and removed offline", async ({
  page: p,
  context,
}) => {
  await previousWeek(p);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click(p, "Settings");
  const ball = p
    .locator("details")
    .filter({ has: p.getByText("Medicine balls · Available") });
  await ball.locator("summary").click();
  await ball.getByLabel(/Local reference/).setInputFiles("public/icon-512.png");
  await expect(ball.locator("img")).toHaveAttribute("src", /^data:image\/jpeg/);
  await context.setOffline(true);
  await p.reload();
  await click(p, "Settings");
  await ball.locator("summary").click();
  await expect(ball.locator("img")).toHaveJSProperty("naturalWidth", 512);
  await ball.getByLabel(/Local reference/).setInputFiles("public/icon-192.png");
  await expect(ball.locator("img")).toHaveJSProperty("naturalWidth", 192);
  await click(ball, "Remove image");
  await expect(ball.locator("img")).toHaveCount(0);
});
test("single dumbbell, paired press and stack selections are separate in history", async ({
  page: p,
}) => {
  await previousWeek(p);
  await click(p, "Sunday");
  await click(p, "Start workout");
  await click(p, "Skip");
  const press = card(p, "Dumbbell bench press");
  await field(press, "reps").fill("10");
  await field(press, "lb per dumbbell").fill("30");
  await click(press, "Log set");
  await expect(press.getByText(/60 lb combined/)).toBeVisible();
  await button(p, "+ Add exercise").click();
  await p
    .getByLabel("Add exercise")
    .selectOption({ label: "Overhead triceps extension" });
  const extension = card(p, "Overhead triceps extension");
  await field(extension, "reps").fill("10");
  await field(extension, "lb").fill("20");
  await click(extension, "Log set");
  await click(p, "Skip rest");
  await jump(p, "Overhead triceps");
  await expect(extension.getByText(/20 lb combined/)).toBeVisible();
  await jump(p, "Cable chest fly");
  const fly = card(p, "Cable chest fly");
  await p.getByLabel("Custom / unknown resistance").check();
  await field(fly, "reps").fill("15");
  await field(fly, "stack selection").fill("7");
  await click(fly, "Log set");
  await click(p, "Skip rest");
  await click(p, "Previous Exercise");
  await click(fly, "Edit set");
  await expect(field(fly, "stack selection")).toHaveValue("7");
  await click(fly, "Save changes");
  p.once("dialog", (dialog) => dialog.accept());
  await click(p, "Finish");
  await expect(p.getByText("35 reps · 800 lb lifted")).toBeVisible();
  const d: Data = JSON.parse(await download(p));
  expect(d.records.find((r) => r.exercise === "fly")?.selection).toBe(7);
  expect(new Set(d.records.map((r) => r.scope)).size).toBe(4);
  await restore(p, d);
  await expect(p.getByText("Backup preview")).toBeVisible();
});
