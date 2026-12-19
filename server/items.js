import { Router } from "express";
import { randomUUID } from "node:crypto";
import {
  categories,
  limits,
  tagPattern,
  validDueDate,
} from "../shared/inventory.js";
const assetTag = new RegExp("^" + tagPattern + "$");
function validText(value, max) {
  return (
    typeof value === "string" && value.trim().length > 0 && value.length <= max
  );
}
export function itemRoutes(items) {
  const router = Router();
  router.get("/", async (req, res) =>
    res.json(await items.find().sort({ _id: 1 }).toArray()),
  );
  router.post("/", async (req, res) => {
    const { tag, name, category } = req.body ?? {};
    if (
      !validText(tag, limits.tag) ||
      !assetTag.test(tag) ||
      !validText(name, limits.name) ||
      !categories.includes(category)
    )
      return res.status(400).json({
        error:
          "Enter a name, category and tag using letters, numbers or hyphens.",
      });
    const item = {
      _id: tag.toUpperCase(),
      name: name.trim(),
      category,
      loan: null,
    };
    await items.insertOne(item);
    res.status(201).json(item);
  });
  router.post("/:tag/checkout", async (req, res) => {
    const { borrower, due } = req.body ?? {};
    if (!validText(borrower, limits.borrower) || !validDueDate(due))
      return res.status(400).json({
        error: "Enter a borrower and a valid due date from today onward (UTC).",
      });
    await transition(
      items,
      res,
      req.params.tag,
      { loan: null },
      { id: randomUUID(), borrower: borrower.trim(), due },
    );
  });
  router.post("/:tag/return", async (req, res) => {
    if (!validText(req.body?.id, 36))
      return res.status(400).json({ error: "Loan ID required." });
    await transition(
      items,
      res,
      req.params.tag,
      { "loan.id": req.body.id },
      null,
    );
  });

  return router;
}
// Match the current loan in the write itself so two desks cannot overwrite each other.
async function transition(items, res, _id, expected, loan) {
  const item = await items.findOneAndUpdate(
    { _id, ...expected },
    { $set: { loan } },
    { returnDocument: "after" },
  );
  if (item) return res.json(item);
  if (await items.findOne({ _id }))
    return res
      .status(409)
      .json({ error: "Loan changed. Close and refresh the inventory." });
  res.status(404).json({ error: "Item not found." });
}
