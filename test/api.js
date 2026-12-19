import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createApp, day } from "../server/app.js";
test("equipment lifecycle", async (t) => {
  const server = await MongoMemoryServer.create({
    binary: { version: "7.0.24" },
  });
  const client = new MongoClient(server.getUri());
  t.after(async () => {
    await client.close();
    await server.stop();
  });
  const items = client.db().collection("items");
  const api = request(createApp(items));
  const post = (path, data) => api.post("/api/items" + path).send(data);
  const item = { name: "Mic", tag: "a-1", category: "Audio" };
  const checkout = (due = day()) =>
    post("/A-1/checkout", { borrower: "Ray", due });
  await t.test("invalid fields and malformed JSON", async () => {
    await post("", { ...item, name: " " }).expect(400);
    await post("", { ...item, tag: { $ne: null } }).expect(400);
    await post("", "{").type("json").expect(400);
  });
  await t.test("unique normalized tags", async () => {
    await post("", item).expect(201);
    await post("", { ...item, tag: "A-1" }).expect(409);
    assert.equal((await api.get("/api/items").expect(200)).body.length, 1);
  });
  await t.test("missing item and invalid dates", async () => {
    await post("/B/checkout", { borrower: "A", due: day() }).expect(404);
    for (const due of [day(-1), "2099-02-30", "bad"])
      await checkout(due).expect(400);
  });
  await t.test(
    "UTC midnight moves the earliest allowed due date",
    async (t) => {
      const now = t.mock.method(Date, "now", () =>
        Date.parse("2032-02-29T23:59:59.999Z"),
      );
      const { body } = await checkout("2032-02-29").expect(200);
      await post("/A-1/return", { id: body.loan.id }).expect(200);
      now.mock.mockImplementation(() => Date.parse("2032-03-01T00:00:00Z"));
      await checkout("2032-02-29").expect(400);
      assert.equal((await items.findOne({ _id: "A-1" })).loan, null);
    },
  );
  await t.test("concurrent checkout and stale returns", async () => {
    const results = await Promise.all([checkout(), checkout()]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    const { loan } = await items.findOne({ _id: "A-1" });
    assert.equal(loan.borrower, "Ray");
    await post("/A-1/return", {}).expect(400, { error: "Loan ID required." });
    assert.deepEqual((await items.findOne({ _id: "A-1" })).loan, loan);
    const giveBack = () => post("/A-1/return", { id: loan.id });
    await giveBack().expect(200);
    assert.equal((await items.findOne()).loan, null);
    await checkout().expect(200);
    await giveBack().expect(409);
    assert.notEqual((await items.findOne()).loan.id, loan.id);
  });
});
