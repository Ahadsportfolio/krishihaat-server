import { Router } from "express";
import { verifyUser } from "../../middlewares/verifyRole.js";
import { verifyToken } from "../../middlewares/verifyToken.js";
import {
  getMyPayments,
  postPaymentCancel,
  postPaymentFailure,
  postPaymentSuccess,
} from "./payment.controller.js";

export const paymentRouter = Router();

paymentRouter.get("/payments/my", verifyToken, verifyUser, getMyPayments);
paymentRouter.post("/payment/success/:tranId", postPaymentSuccess);
paymentRouter.post("/payment/fail/:tranId", postPaymentFailure);
paymentRouter.post("/payment/cancel/:tranId", postPaymentCancel);
