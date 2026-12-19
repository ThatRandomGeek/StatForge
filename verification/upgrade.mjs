// Pass a locally built, clean v0.1.5 dist directory. No production data is used.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";
import { resolve } from "node:path";
const prior = resolve(process.argv[2]),
  current = resolve("dist");
let root = prior,
  revision = 0;
const srv = createServer(async (req, res) => {
  const name = new URL(req.url, "http://localhost").pathname;
  const path = name === "/" ? "/index.html" : name;
  const mime = {
    html: "text/html",
    js: "text/javascript",
    css: "text/css",
    png: "image/png",
    webmanifest: "application/manifest+json",
    woff2: "font/woff2",
    woff: "font/woff",
    svg: "image/svg+xml",
  };
  try {
    const body = await readFile(root + path);
    res.writeHead(200, {
      "Cache-Control": "no-cache",
      "Content-Type": mime[path.split(".").pop()] || "application/octet-stream",
    });
    res.end(
      path === "/sw.js" && revision
        ? body.toString().replace(/statforge-shell-/, "statforge-shell-next-")
        : body,
    );
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
const url = "http://127.0.0.1:" + srv.address().port + "/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  let page = await ctx.newPage();
  const click = (n) =>
    page.getByRole("button", { name: n, exact: true }).first().click();
  await page.goto(url);
  await page
    .getByText("v0.1.5", { exact: true })
    .waitFor({ state: "attached" });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  for (const n of ["Sunday", "Start workout", "Skip"]) await click(n);
  const weight = () => page.getByLabel("lb per dumbbell", { exact: true });
  await weight().fill("17");
  await click("Log set");
  await click("Pause rest");
  await page.waitForTimeout(300);
  root = current;
  const check = () =>
    page.evaluate(async () => {
      const r = await navigator.serviceWorker.ready;
      await r.update();
    });
  const waiting = () =>
    page.waitForFunction(
      async () => !!(await navigator.serviceWorker.ready).waiting,
    );
  await check();
  await waiting();
  await expect(weight()).toHaveValue("17");
  await page.close();
  await new Promise((r) => setTimeout(r, 800));
  page = await ctx.newPage();
  await page.goto(url);
  await expect(page.locator("header small")).toHaveText("v0.1.6");
  await expect(weight()).toHaveValue("17");
  await expect(page.getByText("1 of 2 sets completed")).toBeVisible();
  console.log(
    "PASS installed 0.1.5 → 0.1.6 at same URL with active draft and paused timer",
  );
  revision++;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await waiting();
  await expect(page.getByText("Update ready after workout")).toBeVisible();
  await click("Resume rest");
  await click("Pause rest");
  await page.waitForTimeout(2200);
  await waiting();
  await click("Skip rest");
  await click("Log set");
  page.once("dialog", (d) => d.accept());
  const reloading = page.waitForEvent("load");
  await click("Finish");
  await reloading;
  await page.waitForTimeout(2200);
  await expect
    .poll(() => page.evaluate(() => caches.keys()))
    .toEqual([expect.stringContaining("statforge-shell-next-")]);
  const time = await page.evaluate(() => performance.timeOrigin);
  await page.waitForTimeout(2400);
  expect(await page.evaluate(() => performance.timeOrigin)).toEqual(time);
  await ctx.setOffline(true);
  await page.reload();
  await click("History");
  await expect(page.locator("summary").first()).toContainText("Vanguard");
  console.log(
    "PASS online detection, active deferral, automatic safe activation, cache cleanup, no loop, offline history",
  );
} finally {
  await browser.close();
  srv.close();
}
