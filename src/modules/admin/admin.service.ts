import { HttpError } from "../../utils/httpError.js";
import { isObjectId } from "../../utils/objectId.js";
import { Batch, batchStatusValues } from "../batch/batch.model.js";
import { Payment } from "../payment/payment.model.js";
import { User } from "../user/user.model.js";

export async function getAdminStats() {
  const [
    totalUsers,
    totalOperators,
    pendingOperators,
    totalBatches,
    revenueStats,
    revenueByCategory,
    ordersPerMonth,
  ] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "operator" }),
    User.countDocuments({ role: "operator", isVerified: { $ne: true } }),
    Batch.countDocuments(),
    Payment.aggregate<{ totalRevenue: number }>([
      { $match: { status: "VALID" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
    ]),
    Payment.aggregate<{ category: string; revenue: number; orders: number }>([
      { $match: { status: "VALID" } },
      {
        $lookup: {
          from: "batches",
          localField: "batchId",
          foreignField: "_id",
          as: "batch",
        },
      },
      { $unwind: { path: "$batch", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ["$batch.category", "Unknown"] },
          revenue: { $sum: "$amount" },
          orders: { $addToSet: "$orderId" },
        },
      },
      {
        $project: {
          _id: 0,
          category: "$_id",
          revenue: 1,
          orders: { $size: "$orders" },
        },
      },
      { $sort: { category: 1 } },
    ]),
    Payment.aggregate<{ month: string; orders: number; revenue: number }>([
      { $match: { status: "VALID" } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          orders: { $addToSet: "$orderId" },
          revenue: { $sum: "$amount" },
        },
      },
      {
        $project: {
          _id: 0,
          month: "$_id",
          orders: { $size: "$orders" },
          revenue: 1,
        },
      },
      { $sort: { month: 1 } },
    ]),
  ]);
  return {
    totalUsers,
    totalOperators,
    pendingOperators,
    totalBatches,
    totalRevenue: revenueStats[0]?.totalRevenue ?? 0,
    revenueByCategory,
    ordersPerMonth,
  };
}

export async function listUsers(role?: string) {
  const filter: Record<string, string> = {};
  if (role) {
    if (!["user", "operator", "admin"].includes(role)) {
      throw new HttpError(400, "Invalid role filter");
    }
    filter.role = role;
  }
  return User.find(filter)
    .select("name email image role phone district address farmName isVerified createdAt")
    .sort({ createdAt: -1 })
    .lean();
}

export async function verifyOperatorById(id: string, isVerified: boolean) {
  if (!isObjectId(id)) {
    throw new HttpError(404, "Operator not found");
  }
  const user = await User.findOneAndUpdate(
    { _id: id, role: "operator" },
    { $set: { isVerified } },
    { new: true, runValidators: true },
  )
    .select("name email role isVerified")
    .lean();
  if (!user) throw new HttpError(404, "Operator not found");
  return user;
}

export async function listAdminBatches(status?: string) {
  const filter: Record<string, string> = {};
  if (status) {
    if (!(batchStatusValues as readonly string[]).includes(status)) {
      throw new HttpError(400, "Invalid batch status filter");
    }
    filter.status = status;
  }
  return Batch.find(filter).sort({ createdAt: -1 }).lean();
}

export async function listAdminPayments(status?: string) {
  const filter: Record<string, string> = {};
  if (status) {
    if (!["VALID", "FAILED", "CANCELLED"].includes(status)) {
      throw new HttpError(400, "Invalid payment status filter");
    }
    filter.status = status;
  }
  const [payments, revenue] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).lean(),
    Payment.aggregate<{ totalValidRevenue: number }>([
      { $match: { status: "VALID" } },
      { $group: { _id: null, totalValidRevenue: { $sum: "$amount" } } },
    ]),
  ]);
  return {
    payments,
    totalValidRevenue: revenue[0]?.totalValidRevenue ?? 0,
  };
}
