import cors from "cors";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { getAuth } from "./config/auth.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { notFound } from "./middlewares/notFound.js";
import { adminRouter } from "./modules/admin/admin.route.js";
import { aiRouter } from "./modules/ai/ai.route.js";
import { batchRouter } from "./modules/batch/batch.route.js";
import { cropRouter } from "./modules/crop/crop.route.js";
import { orderRouter } from "./modules/order/order.route.js";
import { operatorRouter } from "./modules/operator/operator.route.js";
import { paymentRouter } from "./modules/payment/payment.route.js";
import { issueJwt } from "./modules/user/auth.controller.js";
import { userRouter } from "./modules/user/user.route.js";

export const app = express();

const clientOrigin = env.CLIENT_URL.trim().replace(/\/+$/, "");
const allowedOrigins = new Set([
  "http://localhost:3000",
  "https://ahadsportfolio-krishihaat-client.vercel.app",
  clientOrigin,
].filter(Boolean));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "KrishiHaat API" });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/jwt", issueJwt);
app.all("/api/auth/*", async (req, res, next) => {
  try {
    const auth = await getAuth();
    await toNodeHandler(auth)(req, res);
  } catch (error) {
    next(error);
  }
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use("/api/users", userRouter);
app.use("/api/crops", cropRouter);
app.use("/api/batches", batchRouter);
app.use("/api/orders", orderRouter);
app.use("/api", paymentRouter);
app.use("/api/ai", aiRouter);
app.use("/api/operator", operatorRouter);
app.use("/api/admin", adminRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
