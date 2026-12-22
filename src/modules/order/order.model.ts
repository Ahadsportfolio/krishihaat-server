import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const orderStatus = [
  "pending",
  "confirmed",
  "dispatched",
  "delivered",
  "failed",
  "cancelled",
] as const;
const paymentStatus = ["unpaid", "processing", "paid", "refund_pending"] as const;

const orderSchema = new Schema(
  {
    batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    batchTitle: { type: String, required: true },
    cropName: { type: String, required: true },
    image: { type: String, required: true },
    harvestDate: { type: Date, required: true },
    operatorEmail: { type: String, required: true, index: true, lowercase: true, trim: true },
    farmName: { type: String, required: true },
    buyerName: { type: String, required: true },
    buyerEmail: { type: String, required: true, index: true, lowercase: true, trim: true },
    buyerPhone: { type: String, required: true },
    deliveryAddress: { type: String, required: true },
    deliveryDistrict: { type: String, required: true },
    quantityKg: { type: Number, required: true, min: 1, validate: Number.isInteger },
    pricePerKg: { type: Number, required: true },
    deliveryCharge: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: orderStatus, default: "pending" },
    paymentStatus: { type: String, enum: paymentStatus, default: "unpaid" },
    tranId: { type: String, required: true, unique: true },
  },
  { timestamps: true, collection: "orders" },
);

orderSchema.index({ tranId: 1 }, { unique: true });
orderSchema.index({ buyerEmail: 1, createdAt: -1 });

export type Order = InferSchemaType<typeof orderSchema>;
export const Order: Model<Order> =
  (models.Order as Model<Order> | undefined) ?? model<Order>("Order", orderSchema);
