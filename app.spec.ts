import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
for (const width of [320, 390, 430, 1280])
  test("layout " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 850 });
    await p.goto("/");
    await p.getByLabel("Sunday", { exact: true }).click();
    await p.screenshot({ path: test.info().outputPath("home.png") });
    for (const name of [
      "Home",
      "Campaign",
      "History",
      "Stats",
      "Settings",
      "Train",
      "Start workout",
    ]) {
      await p.getByRole("button", { name, exact: true }).click();
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
        width,
      );
    }
  });
test("recover and complete offline", async ({ page: p, context }) => {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("/");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click("Campaign");
  await click("Sunday");
  await p.getByLabel("Target minutes").fill("55");
  await click("Start workout");
  await p.getByLabel("min", { exact: true }).first().fill("5");
  await click("Log time");
  await p.getByLabel("reps", { exact: true }).first().fill("9");
  await p.getByLabel("kg per dumbbell").first().fill("12");
  await click("Log set");
  await click("Pause");
  await expect(p.getByText(/9 reps/)).toBeVisible();
  await context.setOffline(true);
  await p.reload();
  await expect(p.getByText(/9 reps/)).toBeVisible();
  await click("Resume");
  p.on("dialog", (dialog) => dialog.accept());
  await click("Finish");
  await p.locator("summary").click();
  await expect(p.getByText(/5 min/)).toBeVisible();
  await p.reload();
  await click("Sunday");
  await expect(p.getByText("55 min", { exact: false }).first()).toBeVisible();
  await click("History");
  await expect(p.locator("summary")).toHaveCount(1);
  await click("Stats");
  await expect(p.getByText(/12 kg each/)).toBeVisible();
  await click("Settings");
  for (const ext of ["CSV", "JSON"]) {
    const download = p.waitForEvent("download");
    await click("Export " + ext);
    const contents = readFileSync(await (await download).path(), "utf8");
    if (ext === "JSON") {
      const data = JSON.parse(contents);
      expect(data.sessions).toHaveLength(1);
      expect(data.cardio[0].values.min).toBe("5");
      expect(data.sets[0].values.reps).toBe("9");
    } else expect(contents).toContain("kg per dumbbell=12");
  }
});
test("recover draft inputs, switch cardio and log each side", async ({
  page: p,
}) => {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("/");
  await click("Sunday");
  await click("Start workout");
  await click("Use StairMaster");
  await p.getByLabel("floors").fill("24");
  await p.reload();
  await expect(p.getByLabel("floors")).toHaveValue("24");
  const stairs = p.locator("article").filter({ has: p.getByLabel("floors") });
  await stairs.getByLabel("min", { exact: true }).fill("10");
  await stairs.getByLabel("level").fill("5");
  await stairs.getByText("Log time").click();
  await expect(stairs.getByText(/24 floors/)).toBeVisible();
  await p
    .getByLabel("+ Add exercise")
    .selectOption({ label: "One-arm dumbbell row" });
  await p.getByLabel("left reps").fill("8");
  await p.getByLabel("right reps").fill("9");
  await p.locator("article").last().getByText("Log set").click();
  await expect(p.getByText(/8 left reps/)).toBeVisible();
});
