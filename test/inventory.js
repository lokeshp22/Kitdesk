import test from "node:test";
import assert from "node:assert/strict";
import { inventoryView } from "../src/inventory.js";
const items = [
  { _id: "A", name: "Camera", loan: null },
  { _id: "B", loan: { borrower: "Lee", due: "2030-01-01" } },
  { _id: "C", loan: { borrower: "Ray", due: "2030-01-02" } },
];
const view = (filter, query = "") =>
  inventoryView(items, filter, query, "2030-01-02");
test("active loans include overdue equipment but today is still on time", () => {
  const { counts, rows } = view("checkedOut");
  assert.deepEqual(counts, { all: 3, available: 1, checkedOut: 2, overdue: 1 });
  assert.deepEqual(
    rows.map((row) => row.status),
    ["overdue", "checkedOut"],
  );
  assert.equal(view("overdue").rows.length, 1);
});
test("search respects filters and leaves dashboard totals intact", () => {
  assert.equal(view("all", "  lEE ").rows[0].item._id, "B");
  const { rows, counts } = view("available", "Lee");
  assert.equal(rows.length, 0);
  assert.equal(counts.available, 1);
  assert.equal(view("all", "Camera A").rows.length, 1);
});
