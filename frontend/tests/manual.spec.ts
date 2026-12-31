import { test, expect } from "@playwright/test";
test("manual-flow without server", async ({ page }) => {
  await page.route("**/api/**", (route) => route.abort());
  await page.goto("./");
  await page
    .getByLabel("Client request", { exact: true })
    .fill("Paint a mural.");
  await page.getByRole("button", { name: "Review manually" }).click();
  const source = page.getByLabel("Select source text");
  await source.focus();
  await source.press("Control+a");
  await page.getByRole("button", { name: "Add selection" }).click();
  await page
    .getByRole("button", { name: "Approve", exact: true })
    .first()
    .click();
  const line = page.getByLabel("Edit Deliverables line 1", { exact: true });
  await expect(line).toHaveValue("Paint a mural.");
  await line.fill("Paint one mural.");
  await page
    .getByRole("button", { name: "Copy checklist", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("Paint one mural.");
});
