import type { RequestHandler } from "express";
import { env } from "../../config/env.js";
import { listMyPayments, processFailedPayment, processSuccessfulPayment } from "./payment.service.js";

function getTranId(req: Parameters<RequestHandler>[0]) {
  return typeof req.params.tranId === "string" ? req.params.tranId : "";
}

function getBodyString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export const getMyPayments: RequestHandler = async (req, res, next) => {
  try {
    res.json({ payments: await listMyPayments(req.user!.email) });
  } catch (error) {
    next(error);
  }
};

export const postPaymentSuccess: RequestHandler = async (req, res, next) => {
  const tranId = getTranId(req);
  const valId = getBodyString(req.body?.val_id);
  if (!valId) {
    const url = new URL("/payment/fail", env.CLIENT_URL);
    url.searchParams.set("tranId", tranId);
    url.searchParams.set("reason", "invalid");
    res.redirect(302, url.toString());
    return;
  }
  try {
    res.redirect(302, await processSuccessfulPayment(tranId, {
      valId,
      postedTranId: getBodyString(req.body?.tran_id),
      postedAmount: getBodyString(req.body?.amount),
    }));
  } catch (error) {
    next(error);
  }
};

export const postPaymentFailure: RequestHandler = async (req, res, next) => {
  try {
    res.redirect(302, await processFailedPayment(getTranId(req), "FAILED"));
  } catch (error) {
    next(error);
  }
};

export const postPaymentCancel: RequestHandler = async (req, res, next) => {
  try {
    res.redirect(302, await processFailedPayment(getTranId(req), "CANCELLED"));
  } catch (error) {
    next(error);
  }
};
