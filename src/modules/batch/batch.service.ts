import { Types, type FilterQuery } from "mongoose";
import type { SortOrder } from "mongoose";
import { HttpError } from "../../utils/httpError.js";
import { isObjectId } from "../../utils/objectId.js";
import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { User } from "../user/user.model.js";
import { Batch, type Batch as BatchDocument } from "./batch.model.js";

export type BatchInput = {
  cropId: string;
  title: string;
  description: string;
  image: string;
  district: string;
  harvestDate: Date;
  totalKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
};

export type BatchListQuery = {
  search?: string;
  category?: string;
  district?: string;
  status: BatchDocument["status"];
  availableOnly: boolean;
  sort: string;
  page: number;
  limit: number;
};

function assertObjectId(id: string) {
  if (!isObjectId(id)) {
    throw new HttpError(404, "Batch not found");
  }
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function getOwnedBatch(id: string, email: string) {
  assertObjectId(id);
  const batch = await Batch.findOne({ _id: id, operatorEmail: email });
  if (!batch) {
    throw new HttpError(404, "Batch not found");
  }
  return batch;
}

export async function listBatches(query: BatchListQuery) {
  const filter: FilterQuery<BatchDocument> = { status: query.status };
  if (query.category) filter.category = query.category;
  if (query.district) filter.district = query.district;
  if (query.availableOnly) filter.availableKg = { $gt: 0 };
  if (query.search) {
    const expression = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ title: expression }, { cropName: expression }];
  }

  const sort: Record<string, SortOrder> = {};
  if (query.sort === "price-asc") sort.pricePerKg = 1;
  else if (query.sort === "price-desc") sort.pricePerKg = -1;
  else if (query.sort === "harvest-asc") sort.harvestDate = 1;
  else sort.createdAt = -1;
  const [batches, total] = await Promise.all([
    Batch.find(filter)
      .sort(sort)
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Batch.countDocuments(filter),
  ]);
  return {
    batches,
    total,
    page: query.page,
    totalPages: Math.ceil(total / query.limit),
  };
}

export async function listOperatorBatches(email: string) {
  const batches = await Batch.find({ operatorEmail: email })
    .sort({ createdAt: -1 })
    .lean();
  const ids = batches.map((batch) => batch._id);
  const confirmedOrders = ids.length
    ? await Order.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { batchId: { $in: ids }, status: "confirmed" } },
        { $group: { _id: "$batchId", count: { $sum: 1 } } },
      ])
    : [];
  const counts = new Map(confirmedOrders.map((entry) => [String(entry._id), entry.count]));
  return batches.map((batch) => ({
    ...batch,
    soldKg: batch.totalKg - batch.availableKg,
    confirmedOrderCount: counts.get(String(batch._id)) ?? 0,
  }));
}

export async function getBatch(id: string) {
  assertObjectId(id);
  const batch = await Batch.findById(id).lean();
  if (!batch) throw new HttpError(404, "Batch not found");
  return batch;
}

export async function createBatch(input: BatchInput, email: string) {
  if (!isObjectId(input.cropId)) {
    throw new HttpError(400, "Invalid cropId");
  }
  const [user, crop] = await Promise.all([
    User.findOne({ email }).select("name farmName role isVerified").lean(),
    Crop.findOne({ _id: input.cropId }).lean(),
  ]);
  if (!user || user.role !== "operator" || user.isVerified !== true) {
    throw new HttpError(403, "Verified operator account required");
  }
  if (!crop || !crop.isActive) {
    throw new HttpError(400, "An active crop is required");
  }
  if (input.harvestDate <= new Date()) {
    throw new HttpError(400, "Harvest date must be in the future");
  }
  if (input.minOrderKg > input.totalKg) {
    throw new HttpError(400, "minOrderKg cannot exceed totalKg");
  }
  return Batch.create({
    ...input,
    cropId: crop._id,
    cropName: crop.name,
    category: crop.category,
    availableKg: input.totalKg,
    status: "open",
    operatorName: user.name,
    operatorEmail: user.email,
    farmName: user.farmName ?? "",
  });
}

export async function updateBatch(
  id: string,
  email: string,
  updates: Partial<Omit<BatchInput, "cropId">> & { cropId?: string },
) {
  const batch = await getOwnedBatch(id, email);
  if (batch.status !== "open") {
    throw new HttpError(400, "Only open batches can be edited");
  }

  const changes: Record<string, unknown> = { ...updates };
  if (updates.cropId !== undefined) {
    if (!isObjectId(updates.cropId)) {
      throw new HttpError(400, "Invalid cropId");
    }
    const crop = await Crop.findOne({ _id: updates.cropId, isActive: true }).lean();
    if (!crop) throw new HttpError(400, "An active crop is required");
    changes.cropId = crop._id;
    changes.cropName = crop.name;
    changes.category = crop.category;
  }

  const totalKg = updates.totalKg ?? batch.totalKg;
  const minOrderKg = updates.minOrderKg ?? batch.minOrderKg;
  if (minOrderKg > totalKg) {
    throw new HttpError(400, "minOrderKg cannot exceed totalKg");
  }
  if (updates.harvestDate && updates.harvestDate <= new Date()) {
    throw new HttpError(400, "Harvest date must be in the future");
  }
  const soldKg = batch.totalKg - batch.availableKg;
  if (totalKg < soldKg) {
    throw new HttpError(400, "totalKg cannot be less than the quantity already sold");
  }
  if (updates.totalKg !== undefined) {
    changes.availableKg = totalKg - soldKg;
  }

  const updated = await Batch.findOneAndUpdate(
    {
      _id: batch._id,
      operatorEmail: email,
      status: "open",
      totalKg: batch.totalKg,
      availableKg: batch.availableKg,
    },
    { $set: changes },
    { new: true, runValidators: true },
  );
  if (updated) return updated;

  const current = await Batch.findOne({ _id: batch._id, operatorEmail: email }).lean();
  if (!current) throw new HttpError(404, "Batch not found");
  throw new HttpError(409, "Batch changed while the update was being applied; retry");
}

export async function deleteBatch(id: string, email: string) {
  const batch = await getOwnedBatch(id, email);
  const protectedOrder = await Order.exists({
    batchId: batch._id,
    status: { $in: ["confirmed", "dispatched", "delivered"] },
  });
  if (protectedOrder) {
    throw new HttpError(400, "Cannot delete a batch with confirmed or fulfilled orders");
  }
  await Batch.deleteOne({ _id: batch._id, operatorEmail: email });
}

export async function changeBatchStatus(
  id: string,
  email: string,
  nextStatus: string,
) {
  const batch = await getOwnedBatch(id, email);
  const allowed =
    (batch.status === "open" && (nextStatus === "dispatched" || nextStatus === "cancelled")) ||
    (batch.status === "dispatched" && nextStatus === "delivered");
  if (!allowed) {
    throw new HttpError(400, `Cannot transition batch from ${batch.status} to ${nextStatus}`);
  }

  const updated = await Batch.findOneAndUpdate(
    { _id: batch._id, operatorEmail: email, status: batch.status },
    { $set: { status: nextStatus } },
    { new: true, runValidators: true },
  );
  if (!updated) throw new HttpError(409, "Batch status changed; reload and retry");

  if (nextStatus === "dispatched") {
    await Order.updateMany(
      { batchId: batch._id, status: "confirmed" },
      { $set: { status: "dispatched" } },
    );
  } else if (nextStatus === "cancelled") {
    await Order.updateMany(
      { batchId: batch._id, status: "confirmed" },
      { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
    );
  } else {
    await Order.updateMany(
      { batchId: batch._id, status: "dispatched" },
      { $set: { status: "delivered" } },
    );
  }
  return updated;
}

export async function getBatchOrders(id: string, email: string) {
  const batch = await getOwnedBatch(id, email);
  const [orders, orderTotals, revenue] = await Promise.all([
    Order.find({ batchId: batch._id }).sort({ createdAt: -1 }).lean(),
    Order.aggregate<{ totalKgSold: number }>([
      {
        $match: {
          batchId: batch._id,
          status: { $in: ["confirmed", "dispatched", "delivered"] },
        },
      },
      { $group: { _id: null, totalKgSold: { $sum: "$quantityKg" } } },
    ]),
    Payment.aggregate<{ totalRevenue: number }>([
      { $match: { batchId: batch._id, status: "VALID" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
    ]),
  ]);
  return {
    orders,
    summary: {
      totalOrders: orders.length,
      totalKgSold: orderTotals[0]?.totalKgSold ?? 0,
      availableKg: batch.availableKg,
      totalRevenue: revenue[0]?.totalRevenue ?? 0,
    },
  };
}
