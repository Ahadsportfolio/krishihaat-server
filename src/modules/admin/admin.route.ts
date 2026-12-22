import { Router } from "express";
import { verifyAdmin } from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import {
  getBatches,
  getPayments,
  getStats,
  getUsers,
  patchOperatorVerification,
} from "./admin.controller.js";

export const adminRouter = Router();

adminRouter.use(verifyToken, verifyAdmin);
adminRouter.get("/stats", getStats);
adminRouter.get("/users", getUsers);
adminRouter.patch("/users/:id/verify", patchOperatorVerification);
adminRouter.get("/batches", getBatches);
adminRouter.get("/payments", getPayments);
