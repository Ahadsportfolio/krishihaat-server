import type { RequestHandler } from "express";
import { z } from "zod";
import { cropCategories } from "./crop.model.js";
import { createCrop, deleteCrop, listCrops, setCropStatus, updateCrop } from "./crop.service.js";

const cropInputSchema = z.object({
  name: z.string().trim().min(1).optional(),
  category: z.enum(cropCategories).optional(),
  image: z.string().trim().url().optional(),
  season: z.string().trim().min(1).optional(),
  description: z.string().trim().min(1).optional(),
}).strict();

const createCropSchema = cropInputSchema.required();

function getRouteId(req: Parameters<RequestHandler>[0]) {
  return typeof req.params.id === "string" ? req.params.id : "";
}

export const getCrops: RequestHandler = async (req, res, next) => {
  const parsed = z.enum(["true", "false"]).optional().safeParse(req.query.activeOnly);
  if (!parsed.success) {
    res.status(400).json({ status: "error", message: "activeOnly must be true or false" });
    return;
  }
  try {
    res.json({ crops: await listCrops(parsed.data === "true") });
  } catch (error) {
    next(error);
  }
};

export const postCrop: RequestHandler = async (req, res, next) => {
  const parsed = createCropSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid crop data",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }
  try {
    res.status(201).json({ crop: await createCrop(parsed.data) });
  } catch (error) {
    next(error);
  }
};

export const patchCrop: RequestHandler = async (req, res, next) => {
  const parsed = cropInputSchema.safeParse(req.body);
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
    res.status(400).json({ status: "error", message: "Invalid or empty crop updates" });
    return;
  }
  try {
    res.json({ crop: await updateCrop(getRouteId(req), parsed.data) });
  } catch (error) {
    next(error);
  }
};

export const patchCropStatus: RequestHandler = async (req, res, next) => {
  const parsed = z.object({ isActive: z.boolean() }).strict().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ status: "error", message: "isActive must be a boolean" });
    return;
  }
  try {
    res.json({ crop: await setCropStatus(getRouteId(req), parsed.data.isActive) });
  } catch (error) {
    next(error);
  }
};

export const removeCrop: RequestHandler = async (req, res, next) => {
  try {
    await deleteCrop(getRouteId(req));
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
