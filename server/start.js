import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";
import { createApp, day } from "./app.js";
let temporary;
if (process.argv.includes("--demo")) {
  const { MongoMemoryServer } = await import("mongodb-memory-server-core");
  temporary = await MongoMemoryServer.create({ binary: { version: "7.0.24" } });
}
const client = new MongoClient(
  temporary?.getUri() ||
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017/kitdesk",
  { serverSelectionTimeoutMS: 5000 },
);
try {
  await client.connect();
  const items = client.db().collection("items");
  if (temporary)
    await items.insertMany(
      [
        ["Sony Alpha A7 IV", "Camera", "Maya Patel", 2],
        ["RØDE Wireless GO II", "Audio"],
        ["MacBook Pro 14″", "Computer", "Alex Chen", -2],
        ["Manfrotto Tripod", "Accessory"],
        ["Canon EOS R6", "Camera"],
        ["Zoom H6 Recorder", "Audio", "Sam Rivera", 4],
        ["USB-C Dock", "Accessory"],
        ["Dell XPS 13", "Computer"],
      ].map(([name, category, borrower, offset], i) => ({
        _id: "KD-00" + (i + 1),
        name,
        category,
        loan: borrower
          ? { borrower, due: day(offset), id: randomUUID() }
          : null,
      })),
    );
  const port = Number(process.env.PORT || 3000);
  const server = createApp(items).listen(port, "127.0.0.1", () =>
    console.log("Kitdesk http://127.0.0.1:" + port),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, async () => {
      server.close();
      await client.close();
      await temporary?.stop();
    });
} catch {
  console.error("Startup failed. Check MongoDB and MONGODB_URI.");
  await client.close();
  await temporary?.stop();
  process.exitCode = 1;
}
