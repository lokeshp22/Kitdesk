import { MongoClient } from "mongodb";
import { demoItems } from "./demo.js";
import { createApp } from "./app.js";
let temporary;
if (process.argv.includes("--demo")) {
  const { MongoMemoryServer } = await import("mongodb-memory-server-core");
  temporary = await MongoMemoryServer.create({ binary: { version: "7.0.24" } });
}
const client = new MongoClient(
  temporary?.getUri() ||
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017/kitdesk",
  { serverSelectionTimeoutMS: 5000, writeConcern: { j: true } },
);
try {
  await client.connect();
  const items = client.db().collection("items");
  if (temporary) await items.insertMany(demoItems());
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
