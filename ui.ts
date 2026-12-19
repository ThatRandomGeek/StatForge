import type { Page } from "@playwright/test";
export const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first();
export async function jump(p: Page, name: string) {
  await button(p, "Overview").click();
  await p
    .locator(".exercise-list button")
    .filter({ hasText: name })
    .first()
    .click();
}
// Historical workflow regressions intentionally run against the retained six-day plan.
export async function previousWeek(p: Page) {
  await p.goto("/");
  await button(p, "Campaign").click();
  await p.getByLabel("Select campaign").selectOption("forge");
  await button(p, "Home").click();
}

import type {Data} from "./schema"
export async function snapshot(p: Page): Promise<Data> {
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
export async function reopen(p: Page, d: Data) {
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
