import { Schema, model, models, type InferSchemaType } from "mongoose";

const paymentStatus = ["VALID", "FAILED", "CANCELLED"] as const;

const paymentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
    tranId: { type: String, required: true, index: true },
    valId: { type: String },
    amount: { type: Number, required: true },
    currency: { type: String, default: "BDT" },
    status: { type: String, enum: paymentStatus, required: true },
    cardType: { type: String, default: "" },
    buyerEmail: { type: String, required: true, index: true, lowercase: true, trim: true },
    operatorEmail: { type: String, required: true, index: true, lowercase: true, trim: true },
    cropName: { type: String, required: true },
  },
  { timestamps: true, collection: "payments" },
);

paymentSchema.index({ tranId: 1 });
paymentSchema.index({ buyerEmail: 1, createdAt: -1 });

export type Payment = InferSchemaType<typeof paymentSchema>;
export const Payment =
  models.Payment || model<Payment>("Payment", paymentSchema);
