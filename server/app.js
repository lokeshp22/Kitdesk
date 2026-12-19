import express from "express";
import { itemRoutes } from "./items.js";
export function createApp(items) {
  const app = express();
  app.use(express.json({ limit: "8kb" }));

  app.use("/api/items", itemRoutes(items));
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Unknown endpoint." }),
  );
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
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
