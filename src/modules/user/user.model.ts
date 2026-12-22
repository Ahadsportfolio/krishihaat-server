import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

const roleValues = ["user", "operator", "admin"] as const;

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, default: false },
    image: { type: String },
    role: { type: String, enum: roleValues, default: "user" },
    phone: { type: String, default: "" },
    district: { type: String, default: "" },
    address: { type: String, default: "" },
    farmName: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "user" },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });

export type User = InferSchemaType<typeof userSchema>;
export const User: Model<User> =
  (models.User as Model<User> | undefined) ??
  model<User>("User", userSchema);
