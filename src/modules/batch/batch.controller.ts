import type { RequestHandler } from "express";
import { z } from "zod";
import { batchStatusValues } from "./batch.model.js";
import {
  changeBatchStatus,
  createBatch,
  deleteBatch,
  getBatch,
  getBatchOrders,
  listBatches,
  listOperatorBatches,
  updateBatch,
} from "./batch.service.js";

const batchInputSchema = z.object({
  cropId: z.string().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  image: z.string().trim().url(),
  district: z.string().trim().min(1),
  harvestDate: z.coerce.date(),
  totalKg: z.number().finite().int().positive(),
  pricePerKg: z.number().finite().positive(),
  minOrderKg: z.number().finite().int().positive(),
  deliveryCharge: z.number().finite().nonnegative(),
}).strict();
const batchUpdateSchema = batchInputSchema.partial();

const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().min(1).optional(),
  district: z.string().trim().min(1).optional(),
  status: z.enum(batchStatusValues).default("open"),
  availableOnly: z.enum(["true", "false"]).default("false"),
  sort: z.enum(["newest", "price-asc", "price-desc", "harvest-asc"]).default("newest"),
  page: z.string().regex(/^\d+$/).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
}).strict();

function getRouteId(req: Parameters<RequestHandler>[0]) {
  return typeof req.params.id === "string" ? req.params.id : "";
}

export const getBatches: RequestHandler = async (req, res, next) => {
  const parsed = querySchema.safeParse({
    search: req.query.search,
    category: req.query.category,
    district: req.query.district,
    status: req.query.status,
    availableOnly: req.query.availableOnly,
    sort: req.query.sort,
    page: req.query.page,
    limit: req.query.limit,
  });
  if (!parsed.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid batch query parameters",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }
  const page = parsed.data.page === undefined ? 1 : Number(parsed.data.page);
  const limit = parsed.data.limit === undefined ? 9 : Number(parsed.data.limit);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    !Number.isSafeInteger((page - 1) * limit)
  ) {
    res.status(400).json({ status: "error", message: "page and limit must be positive integers" });
    return;
  }
  try {
    res.json(await listBatches({
      ...parsed.data,
      availableOnly: parsed.data.availableOnly === "true",
      page,
      limit,
    }));
  } catch (error) {
    next(error);
  }
};

export const getMyBatches: RequestHandler = async (req, res, next) => {
  try {
    res.json({ batches: await listOperatorBatches(req.user!.email) });
  } catch (error) {
    next(error);
  }
};

export const getBatchById: RequestHandler = async (req, res, next) => {
  try {
    res.json({ batch: await getBatch(getRouteId(req)) });
  } catch (error) {
    next(error);
  }
};

export const postBatch: RequestHandler = async (req, res, next) => {
  const parsed = batchInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid batch data",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }
  try {
    res.status(201).json({
      batch: await createBatch(parsed.data, req.user!.email),
    });
  } catch (error) {
    next(error);
  }
};

export const patchBatch: RequestHandler = async (req, res, next) => {
  const parsed = batchUpdateSchema.safeParse(req.body);
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
    res.status(400).json({ status: "error", message: "Invalid or empty batch updates" });
    return;
  }
  try {
    res.json({
      batch: await updateBatch(getRouteId(req), req.user!.email, parsed.data),
    });
  } catch (error) {
    next(error);
  }
};

export const removeBatch: RequestHandler = async (req, res, next) => {
  try {
    await deleteBatch(getRouteId(req), req.user!.email);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const patchBatchStatus: RequestHandler = async (req, res, next) => {
  const parsed = z.object({ status: z.enum(batchStatusValues) }).strict().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ status: "error", message: "Invalid batch status" });
    return;
  }
  try {
    res.json({
      batch: await changeBatchStatus(getRouteId(req), req.user!.email, parsed.data.status),
    });
  } catch (error) {
    next(error);
  }
};

export const getOrdersForBatch: RequestHandler = async (req, res, next) => {
  try {
    res.json(await getBatchOrders(getRouteId(req), req.user!.email));
  } catch (error) {
    next(error);
  }
};
