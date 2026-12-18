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
  await expect(picker).toContainText("Medicine ball front carry");
  await expect(picker).not.toContainText("Medicine ball slam");
  await expect(picker).not.toContainText("Leg press");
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
    ["situp", "incline-push", "12"],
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
for (const width of [320, 390, 430])
  test(
    "keyboard dismissal, shifted badge, tab return and repeated advancement " +
      width,
    async ({ page: p, context }) => {
      await p.setViewportSize({ width, height: 800 });
      const client = await context.newCDPSession(p);
      await client.send("Emulation.setSafeAreaInsetsOverride", {
        insets: { top: 44, bottom: 34 },
      });
      await begin(p, "Sunday");
      const nav = p.locator("nav");
      const anchored = async () => {
        await expect(nav).toBeVisible();
        await expect
          .poll(() =>
            nav.evaluate((el) => Math.round(el.getBoundingClientRect().bottom)),
          )
          .toBe(800);
        await expect(nav.locator("button")).toHaveCount(6);
      };
      await p.evaluate(() => {
        const b = document.createElement("div");
        b.id = "netlify-brand";
        b.style.cssText =
          "position:fixed;width:154px;height:38px;bottom:18px;right:8px;z-index:9999";
        b.textContent = "Powered by Netlify";
        document.body.append(b);
      });
      await expect(nav).toHaveCSS("padding-bottom", "60px");
      await click(p, "Start work");
      const keyboard = async (show: boolean) => {
        await p.evaluate((show) => {
          const v = visualViewport!;
          if (show)
            Object.defineProperty(v, "height", {
              configurable: true,
              value: 460,
            });
          else Reflect.deleteProperty(v, "height");
          document.getElementById("netlify-brand")!.style.bottom = show
            ? "310px"
            : "18px";
          v.dispatchEvent(new Event("resize"));
          v.dispatchEvent(new Event("scroll"));
        }, show);
      };
      await field(p, "min").fill("4");
      await keyboard(true);
      await expect(nav).toBeHidden();
      await field(p, "min").blur();
      await expect(nav).toHaveCSS("padding-bottom", "34px");
      await keyboard(false);
      await anchored();
      await expect(nav).toHaveCSS("padding-bottom", "60px");
      await expect(field(p, "min")).toHaveValue("4");
      await expect(button(p, "Pause work")).toBeVisible();
      await click(p, "Reset");
      await click(p, "Log time");
      await expect(p.locator(".exercise-top h2")).toHaveText(
        "Dumbbell bench press",
      );
      await field(p, "lb per dumbbell").fill("12");
      await keyboard(true);
      await expect(nav).toBeHidden();
      await keyboard(false);
      await anchored();
      await click(p, "Log set");
      await click(p, "Pause rest");
      await click(p, "Stats");
      await click(p, "Train");
      await expect(field(p, "lb per dumbbell")).toHaveValue("12");
      await expect(button(p, "Resume rest")).toBeVisible();
      await p.evaluate(() => {
        document.querySelector("nav")!.style.bottom = "290px";
        document.getElementById("netlify-brand")!.style.bottom = "290px";
        document.dispatchEvent(new Event("visibilitychange"));
        window.dispatchEvent(new Event("pageshow"));
      });
      await anchored();
      await expect(nav).toHaveCSS("padding-bottom", "34px");
      await p.evaluate(() => {
        document.querySelector("nav")!.style.removeProperty("bottom");
        document.getElementById("netlify-brand")!.style.bottom = "18px";
        window.dispatchEvent(new Event("orientationchange"));
      });
      await anchored();
      await click(p, "Skip rest");
      await click(p, "Log set");
      await click(p, "Skip rest");
      await anchored();
      await expect(p.locator(".exercise-top h2")).toHaveText(
        "Incline dumbbell press",
      );
      await expect(nav).toHaveCSS("padding-bottom", "60px");
      await button(p, "Log set").click({ trial: true });
      expect((await snapshot(p)).sets).toHaveLength(2);
    },
  );
test("equipment corrections, six offline ball guides and both substitution scopes", async ({
  page: p,
  context,
}) => {
  await begin(p, "Tuesday");
  const d = validate(await snapshot(p));
  for (const id of ["press", "hip", "multi"])
    expect(d.equipment.find((g) => g.id === id)?.unverified).toBe(true);
  const day = (n: number) =>
    d.routineExercises.filter((i) => i.routine === "forge-" + n);
  expect(day(2).map((i) => i.exercise)).toContain("belt");
  expect(day(3).map((i) => i.exercise)).toEqual(
    expect.arrayContaining(["rotate", "ballmarch", "incline-push"]),
  );
  expect(
    day(3)
      .filter((i) => i.optional)
      .map((i) => i.exercise),
  ).toEqual(expect.arrayContaining(["situp", "incline-push", "12"]));
  expect(day(5).map((i) => i.exercise)).toContain("jammer");
  expect(day(6).find((i) => i.exercise === "ballcarry")?.circuit).toBe(true);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload();
  await jump(p, "Belt squat");
  await field(p, "added plates lb").fill("25");
  await click(p, "Log set");
  await click(p, "Skip rest");
  await click(p, "Substitute");
  await expect(field(p, "Substitute exercise")).not.toContainText("Leg press");
  await p.getByLabel(/Also update future/).check();
  await field(p, "Substitute exercise").selectOption({
    label: "Medicine ball squat",
  });
  await expect(field(p, "lb")).toHaveValue("");
  await field(p, "lb").fill("8");
  await click(p, "Log set");
  await click(p, "Skip rest");
  await expect(p.locator(".exercise-top h2")).toHaveText("Lying leg curl");
  await click(p, "Substitute");
  await field(p, "Substitute exercise").selectOption({
    label: "Medicine ball front carry",
  });
  await p.reload();
  await expect(field(p, "ft per trip")).toHaveValue("60");
  await field(p, "lb per implement").fill("10");
  await click(p, "Log effort");
  const next = validate(await snapshot(p));
  expect(
    next.routineExercises.find((i) => i.id === "forge-2-legpress"),
  ).toMatchObject({ exercise: "ballsquat", count: 2 });
  expect(
    next.routineExercises.find((i) => i.id === "forge-2-legcurl")?.exercise,
  ).toBe("legcurl");
  expect(next.sets.map((l) => l.exercise)).toEqual([
    "belt",
    "ballsquat",
    "ballfront",
  ]);
  expect(external(next.sets[2])).toBe(10);
  expect(distance(next.sets[2])).toBe(60);
  await click(p, "Settings");
  await p
    .locator("details.guide")
    .evaluateAll((els) =>
      els.forEach((el) => ((el as HTMLDetailsElement).open = true)),
    );
  await expect(p.locator("svg[data-pose]")).toHaveCount(86);
  for (const id of [
    "ballcarry",
    "ballfront",
    "ballsquat",
    "rotate",
    "ballchop",
    "ballmarch",
  ]) {
    const svg = p.locator('svg[data-pose="' + id + '"]');
    await expect(svg).toBeVisible();
    for (const color of ["#ef4a43", "#f99a45"])
      expect(
        await svg.locator('[fill="' + color + '"]').count(),
      ).toBeGreaterThan(0);
  }
});
test("bodyweight preview migration preserves edited leg press and earlier workout copies", async ({
  page: p,
}) => {
  await begin(p, "Tuesday");
  const d = await snapshot(p);
  delete d.forgeRevision;
  const row = d.routineExercises.find((i) => i.id === "forge-2-legpress")!;
  row.exercise = "legpress";
  row.count = 4;
  row.load = "25";
  d.sessions[0].items.find((i) => i.exercise === "belt")!.exercise = "legpress";
  d.equipment.find((g) => g.id === "ball")!.unverified = true;
  d.equipment.find((g) => g.id === "press")!.unverified = false;
  d.exercises = d.exercises.filter(
    (e) => !["ballfront", "ballmarch"].includes(e.id),
  );
  const upgraded = validate(d);
  expect(upgraded.sessions).toEqual(d.sessions);
  expect(upgraded.routineExercises).toContainEqual(row);
  expect(upgraded.equipment.find((g) => g.id === "press")?.unverified).toBe(
    true,
  );
  expect(upgraded.equipment.find((g) => g.id === "ball")?.unverified).toBe(
    false,
  );
  expect(validate(upgraded)).toEqual(upgraded);
});

import { cables, attachments, gear, profiles, conversion } from "./cable";
import { available } from "./catalog";
async function cableDay(p: Page, day: string) {
  await p.goto("/");
  await click(p, day);
  await click(p, "Switch to HOIST cable week");
  await click(p, "Start workout");
  await p.locator("article.page").waitFor();
}
test("HD1900 inventory, 24 placard guides, 12 functional alternatives and offline artwork", async ({
  page: p,
  context,
}) => {
  await cableDay(p, "Tuesday");
  const d = validate(await snapshot(p));
  expect(d.equipment.filter((g) => g.name.includes("HD1900"))).toHaveLength(1);
  expect(Object.keys(attachments)).toHaveLength(6);
  for (const id of Object.keys(attachments))
    expect(gear(d, id)?.gyms).toContain("bartolo");
  const placard =
    "frontdel lateral clat cext upright cablecurl bent triceps cpress rear cshoulder fly glutekick hack donkey toe ccurl cdead abduct adduct turn morning clunge bend".split(
      " ",
    );
  expect(Object.keys(cables).slice(0, 24)).toEqual(placard);
  expect(Object.keys(cables)).toHaveLength(36);
  for (const [id, c] of Object.entries(cables)) {
    expect(d.exercises.filter((e) => e.id === id)).toHaveLength(1);
    expect(available(d, c.exercise)).toBeTruthy();
    expect(illustrated).toContain(id);
    expect(c.attachments.every((x) => !!attachments[x])).toBeTruthy();
  }
  expect(d.routineExercises.some((i) => i.exercise === "legpress")).toBeFalsy();
  gear(d, "ankle")!.unverified = true;
  gear(d, "rope")!.disabled = true;
  expect(available(d, cables.triceps.exercise)).toBeTruthy();
  expect(available(d, cables.ccurl.exercise)).toBeFalsy();
  gear(d, "bars")!.disabled = true;
  expect(available(d, cables.triceps.exercise)).toBeFalsy();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await reopen(p, d);
  await click(p, "Substitute");
  await expect(field(p, "Substitute exercise")).not.toContainText(
    "Standing cable leg curl",
  );
  await expect(field(p, "Substitute exercise")).not.toContainText(
    "Rope triceps pushdown",
  );
  await click(p, "Settings");
  await p
    .locator("details.guide")
    .evaluateAll((els) =>
      els.forEach((el) => ((el as HTMLDetailsElement).open = true)),
    );
  await expect(p.locator("svg[data-pose]")).toHaveCount(86);
  const colors = await p
    .locator("svg[data-pose]")
    .evaluateAll((els) =>
      els
        .filter(
          (el) =>
            el.querySelector('[fill="#ef4a43"]') &&
            el.querySelector('[fill="#f99a45"]'),
        )
        .map((el) => el.getAttribute("data-pose")),
    );
  expect(colors).toEqual(expect.arrayContaining(Object.keys(cables)));
});
test("HD1900 unilateral row, optional setup memory, offline stack and independent records", async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 320, height: 740 });
  await cableDay(p, "Monday");
  await jump(p, "Standing single-arm cable row");
  await p.locator(".cable-setup summary").click();
  await field(p, "Position number").fill("13");
  await field(p, "Setup notes").fill("Split stance");
  await field(p, "Stack units").selectOption("lb");
  await field(p, "stack selection").fill("16");
  await field(p, "left reps").fill("14");
  await field(p, "right reps").fill("13");
  expect(await p.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(
    320,
  );
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload();
  await expect(field(p, "stack selection")).toHaveValue("16");
  await click(p, "Log set");
  await click(p, "Skip rest");
  await expect(p.locator(".exercise-top")).toContainText("1 of 2");
  await expect(field(p, "stack selection")).toHaveValue("16");
  await p.locator(".cable-setup summary").click();
  await expect(field(p, "Position number")).toHaveValue("13");
  await expect(field(p, "Setup notes")).toHaveValue("Split stance");
  await field(p, "Cable count").selectOption("2");
  await expect(field(p, "stack selection")).toHaveValue("");
  await field(p, "stack selection").fill("12");
  await click(p, "Log set");
  await click(p, "Skip rest");
  await expect(p.locator(".exercise-top")).toContainText("Cable biceps curl");
  p.once("dialog", (dialog) => dialog.accept());
  await click(p, "Finish");
  await click(p, "Home");
  const d = validate(await snapshot(p));
  expect(d.sets.map(external)).toEqual([null, null]);
  expect(d.records.filter((r) => r.selection).map((r) => r.selection)).toEqual([
    16, 12,
  ]);
  expect(d.records.filter((r) => r.performance)).toHaveLength(4);
  expect(validate(JSON.parse(JSON.stringify(d)))).toEqual(d);
  await click(p, "Monday");
  await click(p, "Start workout");
  await jump(p, "Standing single-arm cable row");
  await expect(field(p, "stack selection")).toHaveValue("12");
  await expect(field(p, "right reps")).toHaveValue("13");
});
test("HD1900 mixed rounds count both sides of timed holds and rows", async ({
  page: p,
}) => {
  await cableDay(p, "Saturday");
  const d = await snapshot(p),
    s = d.sessions[0];
  expect(s.items[0].exercise).toBe("0");
  expect(s.items.filter((i) => i.exercise === "onerow")).toHaveLength(2);
  s.items = s.items.filter((i) => ["onerow", "pallof"].includes(i.exercise));
  for (const i of s.items)
    if (i.exercise === "pallof") {
      i.exercise = "anti";
      i.duration = "15";
    }
  s.cursor = s.items[0].id;
  d.auto = false;
  await reopen(p, d);
  for (let round = 0; round < 2; round++) {
    await field(p, "stack selection").fill("4");
    await click(p, "Log set");
    await expect(field(p, "Side")).toHaveValue("Left");
    await field(p, "stack selection").fill("4");
    await click(p, "Log effort");
    await expect(field(p, "Side")).toHaveValue("Right");
    expect((await snapshot(p)).sessions[0].circuit?.completed).toBe(round);
    await p.reload();
    await click(p, "Log effort");
  }
  await expect(p.getByText("Workout Summary")).toBeVisible();
  const after = validate(await snapshot(p));
  expect(after.sessions[0].circuit?.completed).toBe(2);
  expect(after.sets).toHaveLength(6);
});
test("HD1900 selection never implies conversion or a shared configuration", () => {
  const v = { cables: "1", unit: "index", "stack selection": "3" };
  expect(conversion("dual", v)).toBeUndefined();
  profiles.push({
    machine: "fixture",
    cables: "1",
    unit: "index",
    verified: true,
    source: "test only",
    table: { "3": 11 },
  });
  try {
    expect(conversion("fixture", v)?.lb).toBe(11);
    expect(conversion("fixture", { ...v, cables: "2" })).toBeUndefined();
    expect(conversion("dual", v)).toBeUndefined();
  } finally {
    profiles.pop();
  }
});
test("HD1900 changes between machines clear loads and create separate records", async ({
  page: p,
}) => {
  await cableDay(p, "Monday");
  await jump(p, "Cable biceps curl");
  await field(p, "stack selection").fill("6");
  await click(p, "Log set");
  await click(p, "Skip rest");
  await p.locator(".cable-setup summary").click();
  await field(p, "Machine").selectOption("fray");
  await expect(field(p, "stack selection")).toHaveValue("");
  await field(p, "stack selection").fill("3");
  await click(p, "Log set");
  await click(p, "Skip rest");
  p.once("dialog", (d) => d.accept());
  await click(p, "Finish");
  await click(p, "Home");
  const d = validate(await snapshot(p));
  expect(d.sets.map((l) => l.gear)).toEqual(["dual", "fray"]);
  expect(d.records.filter((r) => r.selection).map((r) => r.selection)).toEqual([
    6, 3,
  ]);
  expect(d.sets.every((l) => external(l) === null)).toBeTruthy();
  const forged = structuredClone(d);
  forged.sets[0].actual = { lb: 77, source: "unverified" };
  expect(() => validate(forged)).toThrow();
});
test("HD1900 v0.1.4 upgrade preserves custom plan, legacy active session and machine ID", async ({
  page: p,
}) => {
  await begin(p);
  await jump(p, "Seated cable row");
  await field(p, "stack selection").fill("4");
  const d = await snapshot(p);
  d.version = "0.1.4";
  d.routines = d.routines.slice(0, 14);
  d.routineExercises = d.routineExercises.filter(
    (i) => !i.routine.startsWith("forge-hd-"),
  );
  d.routineExercises[0].target = "custom";
  d.equipment = d.equipment.filter(
    (g) => !["ankle", "longbar", "vbar"].includes(g.id),
  );
  d.exercises = d.exercises.filter(
    (e) =>
      !cables[e.id] ||
      [
        "lateral",
        "fly",
        "cablecurl",
        "triceps",
        "face",
        "pallof",
        "chop",
      ].includes(e.id),
  );
  gear(d, "dual")!.name = "Dual adjustable cable station";
  const result = validate(d);
  expect(result.sessions).toEqual(d.sessions);
  expect(result.routines.slice(0, 14)).toEqual(d.routines);
  expect(result.routineExercises.slice(0, d.routineExercises.length)).toEqual(
    d.routineExercises,
  );
  expect(gear(result, "dual")?.name).toBe("HOIST HD1900");
  expect(validate(result)).toEqual(result);
});
