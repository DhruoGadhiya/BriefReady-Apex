import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import example from "../../contracts/audit.json" with { type: "json" };
const sample =
  "Design a one-page website for our pottery studio with workshop booking ASAP. We supply images. No online payments at launch. Maybe add reminders later.";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first();
const input = (page: Page) =>
  page.getByLabel("Client request", { exact: true });
const run = (page: Page) =>
  page
    .getByRole("button", { name: /^Limited review|^Analyse with local rules/ })
    .click();
async function inspect(page: Page, label: string) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "../tmp/" + label + ".png", fullPage: true });
}
test("responsive workflow, navigation, clipboard and reset", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("requestfailed", (r) => errors.push(r.url()));
  await page.goto("./");
  await input(page).fill(sample);
  await page.evaluate(() => document.fonts.ready);
  const sizes = [1440, 1280, 1024, 768, 390];
  for (const width of sizes) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    await inspect(page, "input-" + width);
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await run(page);
  await page
    .locator("mark")
    .filter({ hasText: "workshop booking" })
    .first()
    .click();
  await expect(page.locator(".selected .quote")).toHaveText("workshop booking");
  await expect(page.locator("mark.current").first()).toHaveText(
    "workshop booking",
  );
  await page.locator(".selected .finding").press("ArrowDown");
  await expect(page.locator(".selected .finding")).toBeFocused();
  await page.locator(".selected .finding").click();
  await page
    .getByText("Approve all verified", { exact: false })
    .first()
    .click();
  await button(page, "Copy checklist").click();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain("workshop booking");
  expect(clipboard).toContain("No online payments at launch");
  expect(clipboard).not.toContain("reminders");
  await button(page, "Dismiss").click();
  for (const width of sizes) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    if (width < 1200) await page.getByRole("tab", { name: "Review" }).click();
    await inspect(page, "review-" + width);
    if (width < 1200) {
      await page.getByRole("tab", { name: "Output" }).click();
      await inspect(page, "output-" + width);
    }
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await button(page, "Copy questions").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "staff approval",
  );
  await page.locator(".output").evaluate((e) => (e.scrollTop = e.scrollHeight));
  await inspect(page, "questions");

  page.once("dialog", (d) => d.accept());
  await button(page, "Clear session").click();
  await expect(input(page)).toHaveValue("");
  await input(page).fill("Hidden on reload");
  await page.reload();
  await expect(input(page)).toHaveValue("");
  console.log("Browser errors", errors);
  expect(errors).toEqual([]);
});
test("axe input and workspace", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("./");
  for (const screen of ["input", "review"]) {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    console.log(
      screen,
      JSON.stringify(
        results.violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target).slice(0, 3),
        ]),
      ),
    );
    expect.soft(results.violations.map((v) => v.id)).toEqual([]);
    if (screen === "input") {
      await input(page).fill(sample);
      await run(page);
    }
  }
});
test("manual reply, proposals, undo and scope change", async ({ page }) => {
  await page.goto("./");
  await input(page).fill(sample);
  await run(page);
  await page
    .locator("article")
    .filter({ hasText: "Booking approval" })
    .locator(".finding")
    .click();
  await page.getByText("Attach client reply").click();
  const reply = page.getByLabel("Paste a reply", { exact: false });
  await reply.fill("Staff should approve requests.");
  await reply.press("Control+a");
  await button(page, "Approve reply").click();
  await expect(
    page.locator("article").filter({ hasText: "Booking approval" }),
  ).toHaveCount(0);
  await page.locator(".bar").getByText("Undo").click();
  await expect(
    page.locator("article").filter({ hasText: "Booking approval" }),
  ).toHaveCount(1);
  await page
    .locator("article")
    .filter({ hasText: "No online payments" })
    .locator(".finding")
    .click();
  await page.getByText("Attach client reply").click();
  await reply.fill("Please integrate Razorpay before launch.");
  await reply.press("Control+a");
  await expect(page.getByRole("alert")).toContainText("Scope change");
  await button(page, "Approve scope change").click();
  await button(page, "Copy checklist").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "Razorpay",
  );
});
test("contradictory login remains open and ranked P0", async ({ page }) => {
  await page.goto("./");
  await input(page).fill("No login required. All visitors must sign in.");
  await run(page);
  await expect(page.locator("article.unclear")).toHaveCount(2);
  await expect(page.locator(".p0").first()).toBeVisible();
});
test("masked AI partial batch and stale response", async ({ page }) => {
  test.skip(!!process.env.SITE);
  await page.route("**/api/analyse", async (r) => {
    const x = r.request().postDataJSON();
    expect(x.text).toBe("My maximum budget is [BUDGET_1].");
    const rec = example.response.records[0];
    await r.fulfill({
      json: {
        ...example.response,
        ...x,
        completeness: "partial",
        rejected_count: 2,
        records: [
          {
            ...rec,
            statement: x.text,
            category: "Commercial",
            evidence: [
              {
                ...rec.evidence[0],
                quote: x.text,
                start: 0,
                end: x.text.length,
              },
            ],
          },
        ],
      },
    });
  });
  await page.goto("./");
  await input(page).fill("My maximum budget is ₹50,000.");
  await button(page, "Analyse").click();
  await expect(page.locator("mark")).toHaveText(
    "My maximum budget is ₹50,000.",
  );
  await expect(page.getByText(/2 records rejected/)).toBeVisible();
  await expect(page.locator("article.missing")).toHaveCount(0);
  await button(page, "Reanalyse").click();
  await page.route("**/api/analyse", (r) =>
    r.fulfill({ json: example.response }),
  );
  await button(page, "Analyse").click();
  await expect(page.getByRole("alert")).toContainText("outdated");
});
test("recover from 500, quota, timeout, offline, invalid JSON, cancel and preserve edits", async ({
  page,
}) => {
  test.skip(!!process.env.SITE);
  test.setTimeout(120000);
  await page.goto("./");
  await input(page).fill(sample);
  await run(page);
  await page.getByText(/Approve all verified/).click();
  const edit = page.getByLabel("Edit Deliverables line 1", { exact: true });
  await edit.fill("Build the page.");
  await button(page, "Reanalyse").click();
  for (const [i, status] of [500, 429, 504, 0, 200].entries()) {
    await page.route(
      "**/api/analyse",
      (r) =>
        status
          ? r.fulfill({
              status,
              json: status === 504 ? { error: { code: "timeout" } } : {},
            })
          : r.abort(),
      { times: 1 },
    );
    await button(page, i ? "Retry" : "Analyse").click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(input(page)).toHaveValue(sample);
  }
  await page.route("**/api/analyse", async (r) => {
    await new Promise((resolve) => setTimeout(resolve, 7000));
    await r.abort().catch(() => {});
  });
  await button(page, "Retry").click();
  await expect(page.getByText(/waking up/)).toBeVisible({ timeout: 10000 });
  await button(page, "Cancel").click();
  await button(page, "Back to review").click();
  await expect(edit).toHaveValue("Build the page.");
  await button(page, "Reanalyse").click();
  await run(page);
  await expect(edit).toHaveValue("Build the page.");
});
test("empty, unrelated and length limits", async ({ page }) => {
  await page.goto("./");
  await run(page);
  await expect(page.getByRole("alert")).toBeVisible();
  await input(page).fill("a".repeat(12001));
  await run(page);
  await expect(page.getByRole("alert")).toContainText("Shorten");
  await input(page).fill("a".repeat(12000));
  await run(page);
  await expect(page.getByText(/No project requirements/)).toBeVisible();
});
