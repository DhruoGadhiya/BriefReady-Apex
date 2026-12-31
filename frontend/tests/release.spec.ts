import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("review, mobile layout, private comparison and accessibility", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("./");
  await button("Salon").click();
  await button("Limited review").click();
  await button("Expand navigation sidebar").click();
  await button("Collapse navigation sidebar").click();
  const issues: string[] = [];
  for (const name of [
    "Workspace",
    "Requirements",
    "Scope Review",
    "Final Brief",
    "Clarifications",
    "Compare expectations",
  ]) {
    await button(name).click();
    for (const width of [360, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " " + width,
      ).toBeTruthy();
    }
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag21a"])
      .analyze();
    for (const v of scan.violations)
      issues.push(
        name +
          " " +
          v.id +
          " " +
          v.nodes
            .map((n) => n.target.join(" "))
            .slice(0, 3)
            .join(","),
      );
    if (name === "Clarifications") {
      await page
        .getByLabel("Client clarification")
        .fill("Please integrate Razorpay before launch.");
      await expect(
        page.getByText("Possible change to excluded payments"),
      ).toBeVisible();
    }
  }
  await page.getByLabel("Staff approval", { exact: true }).check();
  await button("Lock private choice").click();
  await button("Copy neutral question").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "What should happen when a customer requests a time slot?",
  );
  await page.getByLabel("Instant confirmation", { exact: true }).check();
  await button("Compare answers").click();
  await expect(page.getByText("Mismatch", { exact: true })).toBeVisible();
  expect(issues).toEqual([]);
});
