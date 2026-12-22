import type { RequestHandler } from "express";
import { z } from "zod";
import {
  getUserProfile,
  updateUserProfile,
  type ProfileUpdate,
} from "./user.service.js";

const profileSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    image: z.string().url().or(z.literal("")).optional(),
    phone: z.string().trim().optional(),
    district: z.string().trim().optional(),
    address: z.string().trim().optional(),
    farmName: z.string().trim().optional(),
  })
  .passthrough();

export const getMe: RequestHandler = async (req, res, next) => {
  try {
    const user = await getUserProfile(req.user!.email);
    if (!user) {
      res.status(404).json({ status: "error", message: "User not found" });
      return;
    }
    res.json({ user });
  } catch (error) {
    next(error);
  }
};

export const patchMe: RequestHandler = async (req, res, next) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid profile data",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const updates: ProfileUpdate = {};
  const editableFields = [
    "name",
    "image",
    "phone",
    "district",
    "address",
    "farmName",
  ] as const;
  for (const field of editableFields) {
    const value = parsed.data[field];
    if (value !== undefined) {
      updates[field] = value;
    }
  }
  if (Object.keys(updates).length === 0) {
    res.status(400).json({
      status: "error",
      message: "No editable profile fields provided",
    });
    return;
  }

  try {
    const user = await updateUserProfile(req.user!.email, updates);
    if (!user) {
      res.status(404).json({ status: "error", message: "User not found" });
      return;
    }
    res.json({ user });
  } catch (error) {
    next(error);
  }
};
