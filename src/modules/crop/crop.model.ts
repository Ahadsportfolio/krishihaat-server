import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

export const cropCategories = [
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
] as const;

const cropSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, enum: cropCategories },
    image: { type: String, required: true },
    season: { type: String, required: true },
    description: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "crops" },
);

cropSchema.index({ name: 1 }, { unique: true });
cropSchema.index({ category: 1, isActive: 1 });

export type Crop = InferSchemaType<typeof cropSchema>;
export const Crop: Model<Crop> =
  (models.Crop as Model<Crop> | undefined) ?? model<Crop>("Crop", cropSchema);
