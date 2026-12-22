import { Router } from "express";
import { verifyUser } from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { postAssistantMessage } from "./ai.controller.js";

export const aiRouter = Router();

aiRouter.post("/assistant", verifyToken, verifyUser, postAssistantMessage);
