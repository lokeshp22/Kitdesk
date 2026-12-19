import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 960 },
  });
  page.setDefaultTimeout(5000);
  await page.goto("http://127.0.0.1:3000");
  await page.getByText("KD-008", { exact: false }).waitFor();
  if (process.env.CAPTURE)
    await page.screenshot({ path: "docs/inventory.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  if (process.env.CAPTURE) await page.screenshot({ path: "docs/mobile.png" });
  const click = (name, root = page) =>
    root.getByRole("button", { name, exact: true }).click();
  const dialog = page.getByRole("dialog");
  const tag = "T-" + Date.now();
  await click("Add item");
  await page.getByLabel("Equipment name").fill("Test camera");
  await page.getByLabel("Asset tag").fill(tag);
  await click("Add item", dialog);
  await dialog.waitFor({ state: "hidden" });
  const search = () => page.getByLabel("Search inventory").fill(tag);
  await search();
  const row = page.locator(".row").filter({ hasText: tag });
  await click("Check out", row);
  await page.getByLabel("Borrower").fill("Test user");
  await page.getByLabel("Due date (UTC)").fill("2099-01-01");
  await click("Check out", dialog);
  await dialog.waitFor({ state: "hidden" });
  await row.getByText("Test user").waitFor();
  await page.reload();
  await search();
  await row.getByText("Test user").waitFor();
  await click("Return", row);
  await click("Return item", dialog);
  await dialog.waitFor({ state: "hidden" });
  await search();
  await row.getByText("Available", { exact: true }).waitFor();
  await row.getByRole("button", { name: "Check out", exact: true }).waitFor();
  console.log("Browser flow passed");
} finally {
  await browser.close();
}
