import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const batchStatusValues = ["open", "dispatched", "delivered", "cancelled"] as const;

const batchSchema = new Schema(
  {
    cropId: { type: Schema.Types.ObjectId, ref: "Crop", required: true },
    cropName: { type: String, required: true },
    category: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    district: { type: String, required: true },
    harvestDate: { type: Date, required: true },
    totalKg: { type: Number, required: true, min: 1, validate: Number.isInteger },
    availableKg: { type: Number, required: true, min: 0, validate: Number.isInteger },
    pricePerKg: { type: Number, required: true, min: 1 },
    minOrderKg: { type: Number, required: true, min: 1, validate: Number.isInteger },
    deliveryCharge: { type: Number, required: true, min: 0 },
    status: { type: String, enum: batchStatusValues, default: "open" },
    operatorName: { type: String, required: true },
    operatorEmail: { type: String, required: true, index: true, lowercase: true, trim: true },
    farmName: { type: String, required: true },
  },
  { timestamps: true, collection: "batches" },
);

batchSchema.index({ status: 1, harvestDate: 1 });
batchSchema.index({ category: 1, district: 1 });
batchSchema.index({ operatorEmail: 1 });
batchSchema.index({ pricePerKg: 1 });
batchSchema.index({ title: "text", cropName: "text" });

export type Batch = InferSchemaType<typeof batchSchema>;
export const Batch: Model<Batch> =
  (models.Batch as Model<Batch> | undefined) ?? model<Batch>("Batch", batchSchema);
