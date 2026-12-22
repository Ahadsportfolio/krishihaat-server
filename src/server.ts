import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

async function startServer(): Promise<void> {
  await connectDatabase();
  const { app } = await import("./app.js");
  app.listen(env.PORT, () => {
    console.log(`KrishiHaat server running on port ${env.PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
