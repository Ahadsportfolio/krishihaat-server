import type { RequestHandler } from "express";
import { getOperatorStats } from "./operator.service.js";

export const getStats: RequestHandler = async (req, res, next) => {
  try {
    res.json(await getOperatorStats(req.user!.email));
  } catch (error) {
    next(error);
  }
};
