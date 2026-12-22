import type { RequestHandler } from "express";
import { z } from "zod";
import {
  createOrder,
  getMyOrderByTranId,
  getMyOrderStats,
  listMyOrders,
} from "./order.service.js";

const createOrderSchema = z.object({
  batchId: z.string().min(1),
  buyerPhone: z.string().trim().min(5).max(30),
  deliveryAddress: z.string().trim().min(3).max(300),
  deliveryDistrict: z.string().trim().min(1).max(100),
  quantityKg: z.number().finite().int().positive(),
}).strict();
const statusSchema = z.enum([
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "failed",
  "cancelled",
]);

export const postOrder: RequestHandler = async (req, res, next) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      status: "error",
      message: "Invalid order data",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }
  try {
    res.status(201).json(await createOrder(parsed.data, req.user!.email));
  } catch (error) {
    next(error);
  }
};

export const getMyOrders: RequestHandler = async (req, res, next) => {
  const parsed = z.object({ status: statusSchema.optional() }).safeParse({
    status: req.query.status,
  });
  if (!parsed.success) {
    res.status(400).json({ status: "error", message: "Invalid order status filter" });
    return;
  }
  try {
    res.json({ orders: await listMyOrders(req.user!.email, parsed.data.status) });
  } catch (error) {
    next(error);
  }
};

export const getMyOrderStatsController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await getMyOrderStats(req.user!.email));
  } catch (error) {
    next(error);
  }
};

export const getOrderByTranId: RequestHandler = async (req, res, next) => {
  const tranId = typeof req.params.tranId === "string" ? req.params.tranId : "";
  try {
    res.json({ order: await getMyOrderByTranId(tranId, req.user!.email) });
  } catch (error) {
    next(error);
  }
};
