import { Router } from "express";
import { verifyOperator } from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { getStats } from "./operator.controller.js";

export const operatorRouter = Router();

operatorRouter.get("/stats", verifyToken, verifyOperator, getStats);
