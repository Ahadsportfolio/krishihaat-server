import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { app } from "./app.js";

export { app };
export default app;

if (process.env.VERCEL !== "1") {
  async function startServer(): Promise<void> {
    await connectDB();
    app.listen(env.PORT, () => {
      console.log(`KrishiHaat server running on port ${env.PORT}`);
    });
  }

  startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
}
