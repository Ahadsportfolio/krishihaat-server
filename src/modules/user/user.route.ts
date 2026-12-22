import { Router } from "express";
import { verifyAuthenticatedRole } from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { getMe, patchMe } from "./user.controller.js";

export const userRouter = Router();

userRouter.get("/me", verifyToken, verifyAuthenticatedRole, getMe);
userRouter.patch("/me", verifyToken, verifyAuthenticatedRole, patchMe);
