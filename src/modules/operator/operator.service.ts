import { Batch } from "../batch/batch.model.js";
import { Payment } from "../payment/payment.model.js";

export async function getOperatorStats(email: string) {
  const [batchStats, revenueStats] = await Promise.all([
    Batch.aggregate<{
      totalBatches: number;
      openBatches: number;
      totalKgSold: number;
    }>([
      { $match: { operatorEmail: email } },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          openBatches: {
            $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
          },
          totalKgSold: {
            $sum: { $subtract: ["$totalKg", "$availableKg"] },
          },
        },
      },
    ]),
    Payment.aggregate<{ totalRevenue: number }>([
      { $match: { operatorEmail: email, status: "VALID" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
    ]),
  ]);
  return {
    totalBatches: batchStats[0]?.totalBatches ?? 0,
    openBatches: batchStats[0]?.openBatches ?? 0,
    totalKgSold: batchStats[0]?.totalKgSold ?? 0,
    totalRevenue: revenueStats[0]?.totalRevenue ?? 0,
  };
}
