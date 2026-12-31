import { test, expect } from "@playwright/test";
test("fresh project, edit, reorder, approval, message and evidence", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) => errors.push(r.url()));
  const result = await page.goto("./");
  expect(result?.ok()).toBe(true);
  const text =
    "Build a bilingual website for the lighthouse museum with tour booking ASAP. We provide photos. No online payments at launch. Maybe add reminders later.";
  await page.getByLabel("Client request", { exact: true }).fill(text);
  await page
    .getByRole("button", { name: /^Limited review|^Analyse with local rules/ })
    .click();
  await page.getByText(/Approve all verified/).click();
  const line = page.getByLabel("Edit Deliverables line 1", { exact: true });
  await line.fill("Build a bilingual museum website.");
  await page.getByRole("button", { name: "Copy all", exact: true }).click();
  const read = () => page.evaluate(() => navigator.clipboard.readText());
  expect(await read()).toContain("Build a bilingual museum website.");
  await page
    .getByRole("button", { name: "Show source 1 in Deliverables" })
    .click();
  await expect(page.locator("mark.current").first()).toContainText(
    "lighthouse",
  );
  await page.getByRole("button", { name: "Move down" }).first().click();
  await page.getByText("Client-ready message").click();
  await page.getByRole("button", { name: "Copy message" }).click();
  const message = await read();
  expect(message).toContain("Hi,");
  expect(message).toContain("staff approval");
  expect(message).not.toContain("P0");
  await expect(line).toHaveValue("Build a bilingual museum website.");
  console.log("Fresh signed-out review", page.url(), errors);
  expect(errors).toEqual([]);
});
test("selection by keyboard, manual clipboard recovery and undo", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw Error("blocked");
        },
      },
    }),
  );
  await page.goto("./");
  await page.getByLabel("Client request", { exact: true }).fill("Make a sign.");
  await page.getByRole("button", { name: "Review manually" }).press("Enter");
  const b = page.getByLabel("Select source text");
  await b.focus();
  await page.keyboard.press("Control+a");
  await expect(b).toHaveJSProperty("selectionEnd", 12);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: "Approve", exact: true })
    .press("Enter");
  await page.getByRole("button", { name: "Copy checklist" }).press("Enter");
  await expect(page.getByLabel("Text to copy")).toHaveValue(/Make a sign/);
  await page.getByRole("button", { name: "Close" }).press("Enter");
  await page.keyboard.press("Control+z");
  await expect(
    page.getByRole("button", { name: "Approve", exact: true }),
  ).toBeVisible();
});
