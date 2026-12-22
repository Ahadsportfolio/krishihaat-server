import { User } from "./user.model.js";

export type ProfileUpdate = Partial<
  Record<
    "name" | "image" | "phone" | "district" | "address" | "farmName",
    string
  >
>;

export async function getUserProfile(email: string) {
  const user = await User.findOne({ email }).lean();
  if (!user) {
    return null;
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    phone: user.phone,
    district: user.district,
    address: user.address,
    farmName: user.farmName,
    isVerified: user.isVerified,
  };
}

export async function updateUserProfile(
  email: string,
  updates: ProfileUpdate,
) {
  const existingUser = await User.findOne({ email }).select("role").lean();
  if (!existingUser) {
    return null;
  }

  const allowedUpdates = { ...updates };
  if (existingUser.role !== "operator") {
    delete allowedUpdates.farmName;
  }

  if (Object.keys(allowedUpdates).length === 0) {
    return getUserProfile(email);
  }

  const user = await User.findOneAndUpdate(
    { email, role: existingUser.role },
    { $set: allowedUpdates },
    { new: true, runValidators: true },
  ).lean();

  if (!user) {
    return null;
  }

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    phone: user.phone,
    district: user.district,
    address: user.address,
    farmName: user.farmName,
    isVerified: user.isVerified,
  };
}
