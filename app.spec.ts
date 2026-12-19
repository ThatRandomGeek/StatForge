import { previousWeek } from "./ui";
import { button, jump } from "./ui";
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
for (const width of [320, 390, 430, 1280])
  test("layout " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 850 });
    await previousWeek(p);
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
  await previousWeek(p);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click("Campaign");
  await click("Sunday");
  await p.getByLabel("Target minutes").fill("55");
  await click("Start workout");
  await p.getByLabel("min", { exact: true }).first().fill("5");
  await click("Log time");
  await p.getByLabel("reps", { exact: true }).first().fill("9");
  await p.getByLabel("lb per dumbbell", { exact: true }).first().fill("12");
  await click("Log set");
  await click("Pause");
  await expect(p.getByText(/9 reps/)).toBeVisible();
  await context.setOffline(true);
  await p.reload();
  await expect(p.getByText(/9 reps/)).toBeVisible();
  await click("Resume");
  p.on("dialog", (dialog) => dialog.accept());
  await click("Finish");
  await expect(p.getByText("Workout Summary")).toBeVisible();
  await expect(p.getByText(/✓ 1 · 5 min/)).toBeVisible();
  await p.reload();
  await click("Sunday");
  await expect(p.getByText("55 min", { exact: false }).first()).toBeVisible();
  await click("History");
  await expect(
    p.locator("summary").filter({ hasText: "The Vanguard" }),
  ).toHaveCount(1);
  await click("Stats");
  await expect(p.getByText(/12 lb each/)).toBeVisible();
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
    } else expect(contents).toContain("lb per dumbbell=12");
  }
});
test("recover draft inputs, switch cardio and log each side", async ({
  page: p,
}) => {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await previousWeek(p);
  await click("Campaign");
  await p.getByLabel("Select campaign").selectOption("original");
  await click("Sunday");
  await click("Start workout");
  await click("Substitute");
  await p
    .getByLabel("Substitute exercise")
    .selectOption({ label: "StairMaster" });
  await p.getByLabel("floors").fill("24");
  await p.reload();
  await expect(p.getByLabel("floors")).toHaveValue("24");
  const stairs = p.locator("article").filter({ has: p.getByLabel("floors") });
  await stairs.getByLabel("min", { exact: true }).fill("10");
  await stairs.getByLabel("level").fill("5");
  await stairs.getByText("Log time").click();
  await jump(p, "StairMaster");
  await expect(p.getByText(/24 floors/)).toBeVisible();
  await button(p, "+ Add exercise").click();
  await p
    .getByLabel("Add exercise")
    .selectOption({ label: "One-arm dumbbell row" });
  await p.getByLabel("left reps", { exact: true }).fill("8");
  await p.getByLabel("right reps", { exact: true }).fill("9");
  await p.locator("article").last().getByText("Log set").click();
  await jump(p, "One-arm");
  await expect(p.getByText(/8 left reps/)).toBeVisible();
});

test.describe("iPhone navigation", () => {
  test.use({ isMobile: true, hasTouch: true });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
  ]) {
    test("safe area and external badge " + width, async ({ page, context }) => {
      await page.setViewportSize({ width, height });
      const client = await context.newCDPSession(page);
      await client.send("Emulation.setSafeAreaInsetsOverride", {
        insets: { bottom: 34, top: 44 },
      });
      await page.goto("/");
      const nav = page.locator("nav");
      await expect(nav).toHaveCSS("padding-bottom", "34px");
      await expect(page.locator("header")).toHaveCSS("padding-top", "44px");
      await expect(nav.locator("button")).toHaveCount(6);
      await page.evaluate(() => {
        const badge = document.createElement("a");
        badge.id = "test-badge";
        badge.textContent = "Powered by Netlify";
        badge.style.cssText =
          "position:fixed;right:8px;bottom:18px;height:38px;width:154px;background:black;z-index:99999";
        document.body.append(badge);
      });
      await expect(nav).toHaveCSS("padding-bottom", "60px");
      for (const name of [
        "Home",
        "Campaign",
        "Train",
        "History",
        "Stats",
        "Settings",
      ]) {
        const button = nav.getByRole("button", { name, exact: true });
        await expect(button).toBeInViewport({ ratio: 1 });
        const box = (await button.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.y + box.height).toBeLessThanOrEqual(height - 56);
        await button.tap();
        await expect(button).toHaveAttribute("aria-pressed", "true");
        await page.evaluate(() =>
          scrollTo(0, document.documentElement.scrollHeight),
        );
        const last = await page.locator("main section").last().boundingBox();
        if (last)
          expect(last.y + last.height).toBeLessThanOrEqual(
            (await nav.boundingBox())!.y,
          );
      }
      await page.locator("#test-badge").evaluate((el) => el.remove());
      await expect(nav).toHaveCSS("padding-bottom", "34px");
    });
  }
});
