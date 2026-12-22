import { randomBytes } from "node:crypto";
import { HttpError } from "../../utils/httpError.js";
import { isObjectId } from "../../utils/objectId.js";
import { Batch } from "../batch/batch.model.js";
import { User } from "../user/user.model.js";
import { initializeSslCommerzPayment } from "../payment/payment.service.js";
import { Order } from "./order.model.js";

export type CreateOrderInput = {
  batchId: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  quantityKg: number;
};

function createTranId() {
  return `KH-${Date.now()}-${randomBytes(6).toString("hex")}`;
}

export async function createOrder(input: CreateOrderInput, buyerEmail: string) {
  if (!isObjectId(input.batchId)) throw new HttpError(400, "Invalid batchId");
  const [batch, buyer] = await Promise.all([
    Batch.findById(input.batchId).lean(),
    User.findOne({ email: buyerEmail }).select("name email").lean(),
  ]);
  if (!batch) throw new HttpError(404, "Batch not found");
  if (!buyer) throw new HttpError(404, "Buyer account not found");
  if (batch.status !== "open") throw new HttpError(400, "Batch is not open for orders");
  if (batch.harvestDate <= new Date()) {
    throw new HttpError(400, "Batch harvest date has passed");
  }
  if (
    !Number.isSafeInteger(input.quantityKg) ||
    input.quantityKg < batch.minOrderKg ||
    input.quantityKg > batch.availableKg
  ) {
    throw new HttpError(
      400,
      `quantityKg must be an integer between ${batch.minOrderKg} and ${batch.availableKg}`,
    );
  }

  const totalAmount = input.quantityKg * batch.pricePerKg + batch.deliveryCharge;
  if (!Number.isFinite(totalAmount)) throw new HttpError(400, "Invalid order total");
  const tranId = createTranId();
  const order = await Order.create({
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image,
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail,
    farmName: batch.farmName,
    buyerName: buyer.name,
    buyerEmail: buyer.email,
    buyerPhone: input.buyerPhone,
    deliveryAddress: input.deliveryAddress,
    deliveryDistrict: input.deliveryDistrict,
    quantityKg: input.quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: batch.deliveryCharge,
    totalAmount,
    status: "pending",
    paymentStatus: "unpaid",
    tranId,
  });

  try {
    const GatewayPageURL = await initializeSslCommerzPayment({
      tranId,
      amount: totalAmount,
      productName: batch.title,
      productCategory: batch.category,
      buyerName: buyer.name,
      buyerEmail: buyer.email,
      buyerPhone: input.buyerPhone,
      deliveryAddress: input.deliveryAddress,
      deliveryDistrict: input.deliveryDistrict,
    });
    return { orderId: order._id, tranId, GatewayPageURL };
  } catch (error) {
    await Order.updateOne(
      { _id: order._id, paymentStatus: "unpaid" },
      { $set: { status: "failed" } },
    );
    throw error;
  }
}

export async function listMyOrders(email: string, status?: string) {
  const filter: Record<string, unknown> = { buyerEmail: email };
  if (status) filter.status = status;
  return Order.find(filter).sort({ createdAt: -1 }).lean();
}

export async function getMyOrderStats(email: string) {
  const [result] = await Order.aggregate<{
    totalOrders: number;
    activeOrders: number;
    totalKgPurchased: number;
    totalSpent: number;
  }>([
    { $match: { buyerEmail: email } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        activeOrders: {
          $sum: {
            $cond: [{ $in: ["$status", ["pending", "confirmed", "dispatched"]] }, 1, 0],
          },
        },
        totalKgPurchased: {
          $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$quantityKg", 0] },
        },
        totalSpent: {
          $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
        },
      },
    },
    { $project: { _id: 0 } },
  ]);
  return result ?? {
    totalOrders: 0,
    activeOrders: 0,
    totalKgPurchased: 0,
    totalSpent: 0,
  };
}

export async function getMyOrderByTranId(tranId: string, email: string) {
  const order = await Order.findOne({ tranId, buyerEmail: email }).lean();
  if (!order) throw new HttpError(404, "Order not found");
  return order;
}
