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
