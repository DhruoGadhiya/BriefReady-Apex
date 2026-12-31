const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
require("node:fs").mkdirSync("tmp", { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const p = await b.newPage({
      permissions: ["clipboard-write", "clipboard-read"],
    });
    const base = process.argv[2] || "http://127.0.0.1:8012/",
      prefix = process.argv[3] || "test";
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
    const click = async (label) =>
      p.getByRole("button", { name: label, exact: true }).first().click();
    const shot = async (name) => {
      await p.screenshot({
        path: "tmp/" + prefix + name + ".png",
        fullPage: true,
      });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
    };
    const widths = [
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1280, 720],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [375, 812],
      [360, 800],
    ];
    async function views(k) {
      for (const [width, height] of widths) {
        await p.setViewportSize({ width, height });
        await shot(k + width);
      }
      await p.setViewportSize({ width: 1440, height: 900 });
    }
    await p.goto(base);
    await p.getByText("Turn a client request into a project brief").waitFor();
    await views("input");
    await p
      .getByLabel("Sample projects")
      .selectOption({ label: "Salon website" });
    await shot("sample");
    await p
      .getByRole("button", {
        name: /^Limited review|^Analyse with local rules/,
      })
      .click();
    await p.getByText(/Approve all verified/).click();
    await click("Dismiss");
    await views("workspace");
    await p
      .locator("mark")
      .filter({ hasText: "online booking" })
      .first()
      .click();
    await shot("selected");
    const before = await p.locator(".score").innerText();
    await click("Clarifications");
    await p
      .getByLabel("Client clarification")
      .fill(
        "Salon staff will approve bookings manually. The budget is ₹30,000. Launch is required by 15 March 2027.",
      );
    await shot("clarify");
    await click("Approve 3 updates");
    const after = await p.locator(".score").innerText();
    assert.ok(parseInt(after) > parseInt(before));
    console.log(before, after);
    await click("Scope Review");
    await shot("scope");
    await click("Final Brief");
    const doc = p.getByLabel("Final project brief");
    const content = await doc.inputValue();
    for (const phrase of [
      "No online payments at launch",
      "15 March 2027",
      "₹30,000",
      "approve bookings manually",
    ])
      assert.ok(content.includes(phrase), phrase);
    await doc.fill(content + "\nReviewed together.");
    await click("Copy complete brief");
    assert.ok(
      (await p.evaluate(() => navigator.clipboard.readText())).endsWith(
        "Reviewed together.",
      ),
    );
    const dl = p.waitForEvent("download");
    await click("Download Markdown");
    await (await dl).saveAs("tmp/" + prefix + ".md");
    await shot("final");
    await p.setViewportSize({ width: 360, height: 800 });
    await shot("phone");
    await p.reload();
    await p
      .getByLabel("Client request", { exact: true })
      .fill(
        "Build an inventory dashboard with a payment gateway. No login required. Visitors must sign in.",
      );
    await p
      .getByRole("button", {
        name: /^Limited review|^Analyse with local rules/,
      })
      .click();
    await click("Scope Review");
    await shot("conflict");
    assert.ok(await p.getByText(/Which requirement should apply/).count());
    console.log("QA PASS", base);
  } finally {
    await b.close();
  }
})();
