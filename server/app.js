import express from "express";
import { randomUUID } from "node:crypto";
export const day = (offset = 0) =>
  new Date(Date.now() + 86400000 * offset).toISOString().slice(0, 10);
const valid = (v, max) =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max;
export function createApp(items) {
  const app = express();
  app.use(express.json({ limit: "8kb" }));
  app.get("/api/items", async (req, res) =>
    res.json(await items.find().sort({ _id: 1 }).toArray()),
  );
  app.post("/api/items", async (req, res) => {
    const { tag, name, category } = req.body ?? {};
    if (
      !valid(tag, 16) ||
      !/^[a-z0-9-]+$/i.test(tag) ||
      !valid(name, 60) ||
      !["Camera", "Audio", "Computer", "Accessory"].includes(category)
    )
      return res
        .status(400)
        .json({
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
  app.post("/api/items/:tag/checkout", async (req, res) => {
    const { borrower, due } = req.body ?? {};
    if (
      !valid(borrower, 50) ||
      typeof due !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(due) ||
      due < day() ||
      !Number.isFinite(Date.parse(due)) ||
      new Date(due).toISOString().slice(0, 10) !== due
    )
      return res
        .status(400)
        .json({
          error:
            "Enter a borrower and a valid due date from today onward (UTC).",
        });
    await transition(
      items,
      res,
      req.params.tag,
      { loan: null },
      { id: randomUUID(), borrower: borrower.trim(), due },
    );
  });
  app.post("/api/items/:tag/return", async (req, res) => {
    if (!valid(req.body?.id, 36))
      return res.status(400).json({ error: "Loan ID required." });
    await transition(
      items,
      res,
      req.params.tag,
      { "loan.id": req.body.id },
      null,
    );
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Unknown endpoint." }),
  );
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err.code === 11000)
      return res
        .status(409)
        .json({ error: "That asset tag is already registered." });
    if ([400, 413].includes(err.status))
      return res
        .status(err.status)
        .json({ error: "Invalid or oversized JSON." });
    res.status(500).json({ error: "Database unavailable. Please retry." });
  });
  return app;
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
