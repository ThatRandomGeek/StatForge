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
  await expect(p.locator(".exercise-top h2")).toHaveText("Cool-down");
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
