import { HttpError } from "../../utils/httpError.js";
import { isObjectId } from "../../utils/objectId.js";
import { Batch } from "../batch/batch.model.js";
import { Crop, type Crop as CropDocument } from "./crop.model.js";

export type CropInput = Pick<
  CropDocument,
  "name" | "category" | "image" | "season" | "description"
>;

export async function listCrops(activeOnly: boolean) {
  return Crop.find(activeOnly ? { isActive: true } : {})
    .sort({ name: 1 })
    .lean();
}

export async function createCrop(input: CropInput) {
  try {
    return await Crop.create(input);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new HttpError(409, "A crop with this name already exists");
    }
    throw error;
  }
}

export async function updateCrop(id: string, updates: Partial<CropInput>) {
  if (!isObjectId(id)) {
    throw new HttpError(404, "Crop not found");
  }
  const crop = await Crop.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true },
  );
  if (!crop) {
    throw new HttpError(404, "Crop not found");
  }
  return crop;
}

export async function setCropStatus(id: string, isActive: boolean) {
  if (!isObjectId(id)) {
    throw new HttpError(404, "Crop not found");
  }
  const crop = await Crop.findByIdAndUpdate(
    id,
    { $set: { isActive } },
    { new: true, runValidators: true },
  );
  if (!crop) {
    throw new HttpError(404, "Crop not found");
  }
  return crop;
}

export async function deleteCrop(id: string) {
  if (!isObjectId(id)) {
    throw new HttpError(404, "Crop not found");
  }
  const cropExists = await Crop.exists({ _id: id });
  if (!cropExists) {
    throw new HttpError(404, "Crop not found");
  }
  if (await Batch.exists({ cropId: id })) {
    throw new HttpError(
      400,
      "Cannot delete crop used by existing batches. Deactivate it instead.",
    );
  }
  await Crop.findByIdAndDelete(id);
}
