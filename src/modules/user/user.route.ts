import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { getMe, patchMe } from "./user.controller.js";

export const userRouter = Router();

userRouter.get("/me", verifyToken, getMe);
userRouter.patch("/me", verifyToken, patchMe);
