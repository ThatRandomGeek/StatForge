import { cables } from "./cable";
import { test, expect, type Page } from "@playwright/test";
import { snapshot, reopen, button, jump } from "./ui";
import { hero, stack, party, bands, bandId } from "./adventure";
import { available } from "./catalog";
import { validate, type Log } from "./schema";
import { distance, external } from "./metrics";
import { illustrated, illustratedStarts } from "./illustration";
import { advance } from "./completion";
import { endRest } from "./recovery";
const click = (p: Page, n: string) => button(p, n).click();
const field = (p: Page, n: string) => p.getByLabel(n, { exact: true });
async function begin(p: Page, day = "Saturday") {
  await p.goto("/");
  await click(p, day);
  await click(p, "Start workout");
  await p.locator("article.page").waitFor();
}
test("five future days, party, exclusions and optional rest-day activity", async ({
  page: p,
}) => {
  await p.goto("/");
  await click(p, "Sunday");
  const d = validate(await snapshot(p));
  expect(d.campaign).toBe("adventure");
  expect(d.routines.slice(-7).map((r) => r.rest)).toEqual([
    true,
    false,
    false,
    false,
    true,
    false,
    false,
  ]);
  expect(d.routines.slice(-7).map((r) => hero(r.id))).toEqual(party);
  expect(party[5]).toBe("Tiefling Fighter");
  expect(d.routines.at(-1)?.circuit).toMatchObject({
    target: 3,
    between: 15,
    roundRest: 60,
  });
  for (const i of d.routineExercises.filter((x) =>
    x.routine.startsWith("quest-"),
  )) {
    expect(illustrated).toContain(i.exercise);
    expect(["11", "clunge", "legpress", "recovery"]).not.toContain(i.exercise);
  }
  await expect(button(p, "Start workout")).toHaveCount(0);
  await field(p, "Start unscheduled activity").selectOption("18");
  await click(p, "Substitute");
  await expect(field(p, "Substitute exercise")).not.toContainText(/lunge/i);
  await click(p, "Settings");
  await p.getByText("Exercise preferences", { exact: true }).click();
  await p.getByLabel("Exclude all lunges").uncheck();
  await p.reload();
  expect((await snapshot(p)).noLunges).toBe(false);
});
test("exact pin chart and range validation", () => {
  const selected = [
    12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 72, 85, 97, 110, 122, 135,
  ];
  const effective = [
    6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 43, 49, 55, 61, 68,
  ];
  selected.forEach((n, i) =>
    expect(stack(i + 1)).toEqual({
      pin: i + 1,
      selected: n,
      approximate: effective[i],
    }),
  );
  for (const n of [0, 17, -1, 1.5, Infinity]) expect(() => stack(n)).toThrow();
});
for (const [width, day, name] of [
  [320, "Monday", "Cable lat pulldown"],
  [390, "Tuesday", "Standing cable leg curl"],
  [430, "Wednesday", "Standing cable chest press"],
  [768, "Friday", "Standing cable shoulder press"],
  [1280, "Saturday", "Standing single-arm cable row"],
] as const)
  test(
    "adventurer guide and offline setup " + width,
    async ({ page: p, context }) => {
      await p.setViewportSize({ width, height: 790 });
      if (width === 390) {
        await p.goto("/");
        await click(p, "Campaign");
        await field(p, "Select campaign").selectOption("classic");
        await click(p, "Home");
        await click(p, "Tuesday");
        await click(p, "Start workout");
      } else await begin(p, day);
      await jump(p, name);
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await context.setOffline(true);
      await p.reload();
      const svg = p.locator(".diagram svg.anatomy");
      await expect(svg).toHaveAttribute(
        "data-character",
        party[
          [320, 390, 430, 768, 1280].indexOf(width) + 1 + (width >= 768 ? 1 : 0)
        ],
      );
      await expect(svg).toBeInViewport();
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
        width,
      );
      await click(p, "Open exercise guide");
      await expect(p.locator("dialog svg.anatomy")).toHaveCount(2);
      await click(p, "Show standard anatomy");
      await expect(p.locator("dialog [data-character]")).toHaveCount(0);
      await click(p, "Close guide");
    },
  );
test("independent stacks, same setup remembered, no combined load, verified JSON", async ({
  page: p,
}) => {
  await begin(p, "Wednesday");
  await click(p, "Skip");
  const left = field(p, "Left pin");
  await expect(button(p, "Decrease Left pin")).toBeDisabled();
  await left.fill("9");
  await expect(p.getByText("Stack 56 lb · Actual ≈ 28 lb")).toBeVisible();
  await click(p, "Increase Left pin");
  await field(p, "Right pin").fill("16");
  await expect(button(p, "Increase Right pin")).toBeDisabled();
  await p.reload();
  await expect(left).toHaveValue("10");
  await click(p, "Log set");
  await click(p, "Skip rest");
  await expect(left).toHaveValue("10");
  await expect(field(p, "Right pin")).toHaveValue("16");
  p.once("dialog", (x) => x.accept());
  await click(p, "Finish");
  await click(p, "History");
  const d = validate(await snapshot(p));
  expect(d.sets[0].stacks).toMatchObject({
    first: stack(10),
    second: stack(16),
  });
  expect(external(d.sets[0])).toBeNull();
  expect(d.records.filter((r) => r.stackSide).map((r) => r.selection)).toEqual([
    64, 135,
  ]);
  d.sets[0].stacks!.first.pin = 9;
  expect(() => validate(d)).toThrow();
});
test("Gauntlet full three rounds with transition, round only, zero and direct cooldown", async ({
  page: p,
}) => {
  await begin(p);
  const d = validate(await snapshot(p)),
    s = d.sessions[0];
  expect(s.items).toHaveLength(23);
  const stations = [
    "push",
    "farmer",
    "ballcarry",
    "onerow",
    "pallof",
    "15",
    "12",
  ];
  for (let r = 0; r < 3; r++)
    expect(s.items.filter((i) => i.round === r).map((i) => i.exercise)).toEqual(
      stations,
    );
  for (const i of s.items.slice(0, -1)) {
    const exercise = d.exercises.find((e) => e.id === i.exercise)!;
    const log = {
      id: crypto.randomUUID(),
      exercise: i.exercise,
      item: i.id,
      session: s.id,
      values: {},
    } as Log;
    (exercise.type >= 3 ? d.cardio : d.sets).push(log);
    advance(d, s, i, true);
    if (i.exercise === "0" || (i.exercise === "12" && i.round === 2))
      expect(s.rest).toBe(0);
    else {
      expect(s.recoveries!.at(-1)!.planned).toBe(i.exercise === "12" ? 60 : 15);
      expect(s.cursor).toBe(i.id);
      endRest(s);
    }
  }
  expect(s.circuit!.completed).toBe(3);
  expect(s.recoveries).toHaveLength(20);
  expect(s.recoveries!.filter((r) => r.kind === "round")).toHaveLength(2);
  expect(s.cursor).toBe(s.items.at(-1)?.id);
  s.circuit!.between = 0;
  s.circuit!.roundRest = 0;
  d.sets = [];
  s.cursor = s.items[1].id;
  advance(d, s, s.items[1], true);
  expect(s.rest).toBe(0);
  expect(s.cursor).toBe(s.items[2].id);
});
test("bands require safe row anchor, preserve setup and never imply calibrated weight", async ({
  page: p,
}) => {
  await p.goto("/");
  await click(p, "Campaign");
  await field(p, "Select campaign").selectOption("classic");
  await click(p, "Home");
  await click(p, "Tuesday");
  await click(p, "Start workout");
  await p.locator("article.page").waitFor();
  const d = await snapshot(p);
  for (const c of bands)
    expect(d.equipment.find((g) => g.id === bandId(c))?.range).toBeUndefined();
  const row = d.exercises.find((e) => e.id === "loop-row")!;
  expect(available(d, row)).toBe(false);
  d.anchorChecked = true;
  expect(available(d, row)).toBe(true);
  await jump(p, "Band glute bridge");
  await field(p, "Band color").selectOption("Red");
  await click(p, "Log set");
  await click(p, "Skip rest");
  const x = validate(await snapshot(p)).sets[0];
  expect(x.values.color).toBe("Red");
  expect(x.values.lb).toBeUndefined();
  expect(x.gear).toBe(bandId("Red"));
});
test("paused transition survives closure, extends, fires once and skips silently", async ({
  page: p,
}) => {
  await begin(p);
  await click(p, "Skip");
  await expect(field(p, "ft per trip")).toHaveValue("30");
  await field(p, "added plates lb").fill("0");
  await field(p, "duration sec").fill("12");
  await click(p, "Log effort");
  await click(p, "Pause rest");
  await click(p, "+15s");
  await p.reload();
  await p.evaluate(() =>
    window.addEventListener(
      "statforge-timer",
      (ev) => (document.title += "|" + (ev as CustomEvent).detail),
    ),
  );
  await click(p, "Resume rest");
  const session = (await snapshot(p)).sessions[0];
  expect(session.recoveries).toMatchObject([
    { planned: 15, extended: 15, kind: "transition" },
  ]);
  await p.clock.setFixedTime(session.rest + 50);
  await p.evaluate(() => {
    for (let i = 0; i < 3; i++)
      document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(field(p, "ft per trip")).toHaveValue("60");
  await click(p, "One way · 30 ft");
  await field(p, "lb per implement").fill("10");
  await click(p, "Log effort");
  await click(p, "Skip rest");
  await expect(field(p, "ft per trip")).toHaveValue("60");
  expect((await p.title()).split("|").slice(1)).toEqual(["transition"]);
  expect(validate(await snapshot(p)).sessions[0].recoveries).toMatchObject([
    { actual: 30, skipped: false },
    { skipped: true },
  ]);
});
test("legacy two-round snapshot keeps index, old trips, unknown ball and total work", async ({
  page: p,
}) => {
  await begin(p);
  const d = await snapshot(p),
    s = d.sessions[0];
  d.version = "0.1.5";
  d.campaign = "cable";
  d.routines = d.routines.slice(0, 21);
  d.routineExercises = d.routineExercises.filter(
    (i) => !i.routine.startsWith("quest-"),
  );
  s.routine = "forge-hd-6";
  s.items = s.items.filter((i) => i.round !== 2);
  const c = s.circuit!;
  c.completed = c.target = 2;
  c.roundIds = c.roundIds!.slice(0, 2);
  s.end = Date.now();
  s.running = 0;
  s.cursor = "review";
  for (const i of s.items) {
    if (i.round === undefined) continue;
    const e = d.exercises.find((x) => x.id === i.exercise)!;
    const values: Record<string, string> = {};
    let implementsCount;
    if (e.id === "push")
      Object.assign(values, {
        "ft per trip": "30",
        trips: "6",
        "empty sled lb": "50",
        "added plates lb": "0",
        "duration sec": "30",
      });
    else if (e.category === "Carry") {
      implementsCount = e.id === "farmer" ? 2 : 1;
      Object.assign(values, {
        implements: String(implementsCount),
        "ft per trip": "30",
        trips: "4",
        "duration sec": "20",
      });
      if (implementsCount === 2) values["lb per implement"] = "30";
    } else if (e.id === "15") values.reps = "10";
    else if (e.id === "12") values["duration sec"] = i.round ? "27" : "22";
    else
      Object.assign(values, {
        "left reps": "12",
        "right reps": "12",
        "stack selection": "15",
        unit: "index",
        station: "dual",
        pulley: "Mid-height",
        attachment: "handle",
        cables: "1",
      });
    d.sets.push({
      id: crypto.randomUUID(),
      session: s.id,
      item: i.id,
      exercise: e.id,
      values,
      implements: implementsCount,
      gear: e.gear,
      gym: d.gym,
      mode: e.mode,
      method: e.method,
      round: c.roundIds[i.round],
    });
  }
  const restored = validate(JSON.parse(JSON.stringify(d)));
  expect(restored.sessions[0].circuit?.completed).toBe(2);
  expect(restored.routines.at(-1)?.circuit?.target).toBe(3);
  for (const id of [
    "push",
    "farmer",
    "ballcarry",
    "onerow",
    "pallof",
    "12",
    "15",
  ]) {
    const logs = restored.sets.filter((l) => l.exercise === id);
    expect(logs).toHaveLength(2);
    const sum = (k: string) =>
      logs.reduce((n, l) => n + Number(l.values[k]), 0);
    if (["push", "farmer", "ballcarry"].includes(id)) {
      expect(logs.reduce((n, l) => n + distance(l), 0)).toBe(
        id === "push" ? 360 : 240,
      );
      expect(external(logs[0])).toBe(
        id === "push" ? 50 : id === "farmer" ? 60 : null,
      );
      expect(sum("duration sec")).toBe(id === "push" ? 60 : 40);
    } else if (id === "12") expect(sum("duration sec")).toBe(49);
    else if (id === "15") expect(sum("reps")).toBe(20);
    else {
      expect(sum("left reps") + sum("right reps")).toBe(48);
      expect(logs[0].values).toMatchObject({
        "stack selection": "15",
        unit: "index",
      });
      expect(logs[0].stacks).toBeUndefined();
    }
  }
});
test("every HOIST entry has both frames", () => {
  expect(illustratedStarts.sort()).toEqual(Object.keys(cables).sort());
  expect(illustratedStarts).toHaveLength(36);
  for (const id of illustratedStarts) expect(illustrated).toContain(id);
});
test("refined Tuesday, independent distances, three sets and machine isolation on mobile", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 740 });
  await begin(p, "Tuesday");
  const d = validate(await snapshot(p)),
    s = d.sessions[0];
  expect(s.items.map((i) => [i.exercise, i.count])).toEqual([
    ["0", 1],
    ["push", 3],
    ["legcurl", 3],
    ["legext", 3],
    ["dbcalf", 3],
    ["farmer", 3],
    ["12", 3],
    ["7", 1],
  ]);
  expect(s.items[1].distance).toBe("30");
  expect(s.items[5].distance).toBe("60");
  expect(s.items.slice(2, 5).map((i) => i.target)).toEqual(
    Array(3).fill("12–15"),
  );
  expect(s.items.at(-1)?.target).toBe("5–10");
  await jump(p, "Lying leg curl");
  await expect(field(p, "Pin")).toHaveCount(0);
  await field(p, "stack selection").fill("20");
  for (let n = 1; n <= 3; n++) {
    await click(p, "Log set");
    await click(p, "Skip rest");
    if (n < 3) {
      await expect(p.locator(".exercise-top")).toContainText(n + " of 3");
      await expect(field(p, "stack selection")).toHaveValue("20");
    }
  }
  await expect(p.locator(".exercise-top")).toContainText("Leg extension");
  await expect(field(p, "stack selection")).toHaveValue("");
  await jump(p, "Standing dumbbell calf raise");
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await expect(p.locator(".diagram svg.anatomy")).toHaveAttribute(
    "data-character",
    "Half-Orc Barbarian",
  );
});
test("three unilateral sets log both sides before advancement", async ({
  page: p,
}) => {
  await begin(p, "Monday");
  await jump(p, "Standing single-arm cable row");
  for (let n = 1; n <= 3; n++) {
    for (const side of ["left", "right"])
      await field(p, side + " reps").fill("12");
    await click(p, "Log set");
    await click(p, "Skip rest");
    if (n !== 3)
      await expect(p.locator(".exercise-top")).toContainText(n + " of 3");
  }
  await expect(p.locator(".exercise-top")).toContainText("Cable biceps curl");
  const d = validate(await snapshot(p));
  expect(d.sets).toHaveLength(3);
  for (const l of d.sets)
    expect(l.values).toMatchObject({ "left reps": "12", "right reps": "12" });
  const carry = d.sessions[0].items.find((i) => i.exercise === "suitcase");
  expect(carry).toMatchObject({ count: 3, perSide: true });
});
test("v016 migration keeps edited routines and active progress, with idempotent JSON restore", async ({
  page: p,
}) => {
  await p.goto("/");
  await click(p, "Campaign");
  await field(p, "Select campaign").selectOption("classic");
  await click(p, "Home");
  await click(p, "Monday");
  await click(p, "Start workout");
  await click(p, "Skip");
  await field(p, "Pin").fill("8");
  await click(p, "Log set");
  await click(p, "Pause rest");
  const d = await snapshot(p);
  d.version = "0.1.6";
  d.campaign = "adventure";
  d.routines = d.routines.slice(0, 28);
  d.routineExercises = d.routineExercises.filter(
    (i) => !i.routine.startsWith("quest-v7-"),
  );
  d.routineExercises.find((i) => i.id === "quest-2-belt")!.target = "custom";
  d.exercises = d.exercises.filter((e) => e.id !== "dbcalf");
  const result = validate(d);
  expect(result.sessions).toEqual(d.sessions);
  expect(result.sets).toEqual(d.sets);
  expect(result.routineExercises.slice(0, d.routineExercises.length)).toEqual(
    d.routineExercises,
  );
  expect(result.routines).toHaveLength(35);
  expect(validate(JSON.parse(JSON.stringify(result)))).toEqual(result);
  await reopen(p, d);
  await expect(p.locator(".exercise-top")).toContainText("1 of 2");
  await expect(button(p, "Resume rest")).toBeVisible();
});
