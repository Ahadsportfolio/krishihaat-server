import type { RequestHandler } from "express";
import { z } from "zod";
import { askHarvestAssistant } from "./ai.service.js";

const assistantSchema = z.object({
  message: z.string().trim().min(1).max(2000),
}).strict();

export const postAssistantMessage: RequestHandler = async (req, res, next) => {
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      status: "error",
      message: "A message of up to 2000 characters is required",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }
  try {
    res.json(await askHarvestAssistant(parsed.data.message));
  } catch (error) {
    next(error);
  }
};
