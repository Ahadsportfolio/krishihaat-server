import { HttpError } from "../../utils/httpError.js";
import { env } from "../../config/env.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "./payment.model.js";

type PaymentInitData = {
  tranId: string;
  amount: number;
  productName: string;
  productCategory: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
};

type SslValidation = {
  status?: string;
  tran_id?: string;
  amount?: string | number;
  val_id?: string;
  card_type?: string;
};

function getSslCommerzConfig() {
  if (!env.SSLCOMMERZ_STORE_ID || !env.SSLCOMMERZ_STORE_PASSWORD) {
    throw new HttpError(503, "SSLCommerz is not configured");
  }
  const live = env.SSLCOMMERZ_IS_LIVE === "true";
  return {
    initUrl: live
      ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
      : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php",
    validationUrl: live
      ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
      : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php",
  };
}

export async function initializeSslCommerzPayment(data: PaymentInitData) {
  const { initUrl } = getSslCommerzConfig();
  const form = new URLSearchParams({
    store_id: env.SSLCOMMERZ_STORE_ID!,
    store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!,
    total_amount: data.amount.toFixed(2),
    currency: "BDT",
    tran_id: data.tranId,
    success_url: `${env.SERVER_URL}/api/payment/success/${encodeURIComponent(data.tranId)}`,
    fail_url: `${env.SERVER_URL}/api/payment/fail/${encodeURIComponent(data.tranId)}`,
    cancel_url: `${env.SERVER_URL}/api/payment/cancel/${encodeURIComponent(data.tranId)}`,
    ipn_url: `${env.SERVER_URL}/api/payment/ipn`,
    product_name: data.productName,
    product_category: data.productCategory,
    product_profile: "general",
    cus_name: data.buyerName,
    cus_email: data.buyerEmail,
    cus_phone: data.buyerPhone,
    cus_add1: data.deliveryAddress,
    cus_city: data.deliveryDistrict,
    cus_country: "Bangladesh",
    shipping_method: "NO",
  });

  const response = await fetch(initUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form,
  });
  if (!response.ok) {
    throw new HttpError(502, "SSLCommerz payment initialization failed");
  }
  const result: unknown = await response.json();
  if (
    typeof result !== "object" ||
    result === null ||
    !("status" in result) ||
    result.status !== "SUCCESS" ||
    !("GatewayPageURL" in result) ||
    typeof result.GatewayPageURL !== "string" ||
    !result.GatewayPageURL
  ) {
    throw new HttpError(502, "SSLCommerz did not return a payment URL");
  }
  return result.GatewayPageURL;
}

function getClientPaymentUrl(path: string) {
  return new URL(path, env.CLIENT_URL).toString();
}

function successUrl(tranId: string, refundPending = false) {
  const url = new URL("/payment/success", env.CLIENT_URL);
  url.searchParams.set("tranId", tranId);
  if (refundPending) url.searchParams.set("refund", "pending");
  return url.toString();
}

function failureUrl(tranId: string, batchId?: unknown, reason?: string) {
  const url = new URL("/payment/fail", env.CLIENT_URL);
  if (tranId) url.searchParams.set("tranId", tranId);
  if (batchId) url.searchParams.set("batchId", String(batchId));
  if (reason) url.searchParams.set("reason", reason);
  return url.toString();
}

async function validateSslCommerzTransaction(valId: string): Promise<SslValidation> {
  const { validationUrl } = getSslCommerzConfig();
  const params = new URLSearchParams({
    val_id: valId,
    store_id: env.SSLCOMMERZ_STORE_ID!,
    store_passwd: env.SSLCOMMERZ_STORE_PASSWORD!,
    format: "json",
  });
  const response = await fetch(`${validationUrl}?${params.toString()}`);
  if (!response.ok) throw new HttpError(502, "SSLCommerz validation request failed");
  const result: unknown = await response.json();
  if (typeof result !== "object" || result === null) {
    throw new HttpError(502, "SSLCommerz returned an invalid validation response");
  }
  return result as SslValidation;
}

export async function processSuccessfulPayment(
  tranId: string,
  callback: { valId: string; postedTranId?: string; postedAmount?: string },
) {
  const order = await Order.findOne({ tranId });
  if (!order) return failureUrl(tranId, undefined, "not_found");
  if (order.paymentStatus === "paid") return successUrl(tranId);
  if (order.paymentStatus === "refund_pending") return successUrl(tranId, true);
  if (order.paymentStatus === "processing") return successUrl(tranId);
  if (
    (callback.postedTranId && callback.postedTranId !== tranId) ||
    (callback.postedAmount !== undefined &&
      (!Number.isFinite(Number(callback.postedAmount)) ||
        Math.abs(Number(callback.postedAmount) - order.totalAmount) >= 0.01))
  ) {
    return failureUrl(tranId, order.batchId, "invalid");
  }

  const validation = await validateSslCommerzTransaction(callback.valId);
  const validatedAmount = Number(validation.amount);
  if (
    !["VALID", "VALIDATED"].includes(validation.status ?? "") ||
    validation.tran_id !== order.tranId ||
    !Number.isFinite(validatedAmount) ||
    Math.abs(validatedAmount - order.totalAmount) >= 0.01
  ) {
    return failureUrl(tranId, order.batchId, "invalid");
  }

  const claimedOrder = await Order.findOneAndUpdate(
    { _id: order._id, status: "pending", paymentStatus: "unpaid" },
    { $set: { paymentStatus: "processing" } },
    { new: true },
  );
  if (!claimedOrder) {
    const current = await Order.findById(order._id).lean();
    if (current?.paymentStatus === "paid") return successUrl(tranId);
    if (current?.paymentStatus === "refund_pending") return successUrl(tranId, true);
    if (current?.paymentStatus === "processing") return successUrl(tranId);
    return failureUrl(tranId, order.batchId);
  }

  await Payment.findOneAndUpdate(
    { tranId },
    {
      $setOnInsert: {
        orderId: claimedOrder._id,
        batchId: claimedOrder.batchId,
        tranId,
        valId: validation.val_id || callback.valId,
        amount: claimedOrder.totalAmount,
        currency: "BDT",
        status: "VALID",
        cardType: validation.card_type || "",
        buyerEmail: claimedOrder.buyerEmail,
        operatorEmail: claimedOrder.operatorEmail,
        cropName: claimedOrder.cropName,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const updatedBatch = await Batch.findOneAndUpdate(
    {
      _id: claimedOrder.batchId,
      status: "open",
      availableKg: { $gte: claimedOrder.quantityKg },
    },
    { $inc: { availableKg: -claimedOrder.quantityKg } },
    { new: true },
  );

  if (updatedBatch) {
    await Order.updateOne(
      { _id: claimedOrder._id, paymentStatus: "processing" },
      { $set: { status: "confirmed", paymentStatus: "paid" } },
    );
    return successUrl(tranId);
  }

  await Order.updateOne(
    { _id: claimedOrder._id, paymentStatus: "processing" },
    { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
  );
  return successUrl(tranId, true);
}

export async function processFailedPayment(
  tranId: string,
  paymentStatus: "FAILED" | "CANCELLED",
) {
  const order = await Order.findOne({ tranId });
  if (!order) {
    return getClientPaymentUrl(
      paymentStatus === "FAILED" ? "/payment/fail" : "/payment/cancel",
    );
  }
  if (order.paymentStatus === "paid") return successUrl(tranId);
  if (order.paymentStatus === "refund_pending") return successUrl(tranId, true);
  if (order.paymentStatus === "processing") return successUrl(tranId);

  const failedOrder = await Order.findOneAndUpdate(
    { _id: order._id, status: "pending", paymentStatus: "unpaid" },
    { $set: { status: "failed" } },
    { new: true },
  );
  if (failedOrder) {
    await Payment.findOneAndUpdate(
      { tranId },
      {
        $setOnInsert: {
          orderId: failedOrder._id,
          batchId: failedOrder.batchId,
          tranId,
          amount: failedOrder.totalAmount,
          currency: "BDT",
          status: paymentStatus,
          cardType: "",
          buyerEmail: failedOrder.buyerEmail,
          operatorEmail: failedOrder.operatorEmail,
          cropName: failedOrder.cropName,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }

  const url = new URL(
    paymentStatus === "FAILED" ? "/payment/fail" : "/payment/cancel",
    env.CLIENT_URL,
  );
  url.searchParams.set("tranId", tranId);
  url.searchParams.set("batchId", String(order.batchId));
  return url.toString();
}

export async function listMyPayments(email: string) {
  return Payment.find({ buyerEmail: email }).sort({ createdAt: -1 }).lean();
}
