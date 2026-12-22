import { Router } from "express";
import {
  requireVerifiedOperator,
  verifyOperator,
} from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import {
  getBatchById,
  getBatches,
  getMyBatches,
  getOrdersForBatch,
  patchBatch,
  patchBatchStatus,
  postBatch,
  removeBatch,
} from "./batch.controller.js";

export const batchRouter = Router();

batchRouter.get("/", getBatches);
batchRouter.get("/my", verifyToken, verifyOperator, getMyBatches);
batchRouter.get("/:id/orders", verifyToken, verifyOperator, getOrdersForBatch);
batchRouter.get("/:id", getBatchById);
batchRouter.post("/", verifyToken, requireVerifiedOperator, postBatch);
batchRouter.patch("/:id/status", verifyToken, verifyOperator, patchBatchStatus);
batchRouter.patch("/:id", verifyToken, requireVerifiedOperator, patchBatch);
batchRouter.delete("/:id", verifyToken, verifyOperator, removeBatch);
