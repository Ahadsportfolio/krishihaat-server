import { Router } from "express";
import { verifyAdmin } from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import {
  getCrops,
  patchCrop,
  patchCropStatus,
  postCrop,
  removeCrop,
} from "./crop.controller.js";

export const cropRouter = Router();

cropRouter.get("/", getCrops);
cropRouter.post("/", verifyToken, verifyAdmin, postCrop);
cropRouter.patch("/:id/status", verifyToken, verifyAdmin, patchCropStatus);
cropRouter.patch("/:id", verifyToken, verifyAdmin, patchCrop);
cropRouter.delete("/:id", verifyToken, verifyAdmin, removeCrop);
