import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient } from "mongodb";
import { once } from "node:events";
import { createApp } from "../server/app.js";
import { demoItems } from "../server/demo.js";

const database = await MongoMemoryServer.create({
  binary: { version: "7.0.24" },
});
const client = new MongoClient(database.getUri());
let server, browser;
try {
  const items = client.db().collection("items");
  await items.insertMany(demoItems());
  server = createApp(items).listen(0, "127.0.0.1");
  await once(server, "listening");
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 960 },
  });
  page.setDefaultTimeout(5000);
  await page.goto("http://127.0.0.1:" + server.address().port);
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
  const search = async (query = tag) => {
    await page.getByLabel("Search inventory").fill(query);
    await row.waitFor();
    assert.equal(await page.locator(".row:not(.headings)").count(), 1);
  };
  const row = page.locator(".row").filter({ hasText: tag });
  await search();
  await click("Check out", row);
  const borrower = "Reviewer " + tag.slice(2);
  await page.getByLabel("Borrower").fill(borrower);
  await page.getByLabel("Due date (UTC)").fill("2099-01-01");
  await click("Check out", dialog);
  await dialog.waitFor({ state: "hidden" });
  await row.getByText(borrower).waitFor();
  await page.reload();
  await search(borrower.toLowerCase());
  await search();
  await row.getByText(borrower).waitFor();
  await click("Return", row);
  await click("Return item", dialog);
  await dialog.waitFor({ state: "hidden" });
  await search();
  await row.getByText("Available", { exact: true }).waitFor();
  await row.getByRole("button", { name: "Check out", exact: true }).waitFor();
  console.log("Browser flow passed");
} finally {
  await browser?.close();
  server?.close();
  await client.close();
  await database.stop();
}
