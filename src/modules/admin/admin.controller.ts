import type { RequestHandler } from "express";
import { z } from "zod";
import {
  getAdminStats,
  listAdminBatches,
  listAdminPayments,
  listUsers,
  verifyOperatorById,
} from "./admin.service.js";

function getRouteId(req: Parameters<RequestHandler>[0]) {
  return typeof req.params.id === "string" ? req.params.id : "";
}

export const getStats: RequestHandler = async (_req, res, next) => {
  try {
    res.json(await getAdminStats());
  } catch (error) {
    next(error);
  }
};

export const getUsers: RequestHandler = async (req, res, next) => {
  const role = req.query.role;
  if (role !== undefined && typeof role !== "string") {
    res.status(400).json({ status: "error", message: "Invalid role filter" });
    return;
  }
  try {
    res.json({ users: await listUsers(role) });
  } catch (error) {
    next(error);
  }
};

export const patchOperatorVerification: RequestHandler = async (req, res, next) => {
  const parsed = z.object({ isVerified: z.boolean() }).strict().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ status: "error", message: "isVerified must be a boolean" });
    return;
  }
  try {
    res.json({ user: await verifyOperatorById(getRouteId(req), parsed.data.isVerified) });
  } catch (error) {
    next(error);
  }
};

export const getBatches: RequestHandler = async (req, res, next) => {
  const status = req.query.status;
  if (status !== undefined && typeof status !== "string") {
    res.status(400).json({ status: "error", message: "Invalid batch status filter" });
    return;
  }
  try {
    res.json({ batches: await listAdminBatches(status) });
  } catch (error) {
    next(error);
  }
};

export const getPayments: RequestHandler = async (req, res, next) => {
  const status = req.query.status;
  if (status !== undefined && typeof status !== "string") {
    res.status(400).json({ status: "error", message: "Invalid payment status filter" });
    return;
  }
  try {
    res.json(await listAdminPayments(status));
  } catch (error) {
    next(error);
  }
};
