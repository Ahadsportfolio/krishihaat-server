import { Router } from "express";
import { verifyUser } from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import {
  getMyOrderStatsController,
  getMyOrders,
  getOrderByTranId,
  postOrder,
} from "./order.controller.js";

export const orderRouter = Router();

orderRouter.use(verifyToken, verifyUser);
orderRouter.post("/", postOrder);
orderRouter.get("/my", getMyOrders);
orderRouter.get("/my/stats", getMyOrderStatsController);
orderRouter.get("/by-tran/:tranId", getOrderByTranId);
