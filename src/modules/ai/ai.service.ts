import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import { HttpError } from "../../utils/httpError.js";
import { Batch } from "../batch/batch.model.js";
import { Crop } from "../crop/crop.model.js";

const assistantInstruction = `You are KrishiHaat's friendly Harvest Assistant for buyers in Bangladesh.
You ONLY answer questions about KrishiHaat harvest batches, seasonal crops, pre-ordering, delivery, storage, and cooking or recipe tips.
Recommend produce ONLY from the provided OPEN_BATCHES JSON list. Cite exact batch title, district, farm name, price per kg (BDT), available kg, and harvest date.
If no open batch matches, say so honestly and suggest the closest available option.
Keep answers concise, warm, and well-structured. Politely refuse unrelated topics.
Return only JSON matching this shape: {"reply":"your answer","recommendedBatchIds":["database batch id"]}.
Only include IDs that appear in OPEN_BATCHES.`;

const unavailableMessage =
  "Our Harvest Assistant is resting right now. Please try again in a moment.";

function isTransientGeminiError(error: unknown) {
  if (!(error instanceof Error)) return false;
  const details = error as Error & { status?: number; code?: string };
  return (
    details.status === 429 ||
    details.code === "ECONNRESET" ||
    details.code === "ETIMEDOUT" ||
    /quota|rate.?limit|network|fetch failed|temporarily unavailable/i.test(error.message)
  );
}

function parseAssistantResponse(text: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new HttpError(503, unavailableMessage);
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("reply" in parsed) ||
    typeof parsed.reply !== "string" ||
    !("recommendedBatchIds" in parsed) ||
    !Array.isArray(parsed.recommendedBatchIds)
  ) {
    throw new HttpError(503, unavailableMessage);
  }
  return {
    reply: parsed.reply,
    recommendedBatchIds: parsed.recommendedBatchIds.filter(
      (id): id is string => typeof id === "string",
    ),
  };
}

export async function askHarvestAssistant(message: string) {
  if (!env.GEMINI_API_KEY) {
    throw new HttpError(503, unavailableMessage);
  }

  const [crops, batches] = await Promise.all([
    Crop.find({ isActive: true })
      .select("name category season description")
      .sort({ name: 1 })
      .limit(40)
      .lean(),
    Batch.find({ status: "open", availableKg: { $gt: 0 }, harvestDate: { $gt: new Date() } })
      .select("title cropName district farmName pricePerKg availableKg harvestDate")
      .sort({ harvestDate: 1 })
      .limit(30)
      .lean(),
  ]);
  const openBatches = batches.map((batch) => ({
    id: String(batch._id),
    title: batch.title,
    cropName: batch.cropName,
    district: batch.district,
    farmName: batch.farmName,
    pricePerKg: batch.pricePerKg,
    availableKg: batch.availableKg,
    harvestDate: batch.harvestDate.toISOString().slice(0, 10),
  }));
  const context = {
    activeCrops: crops.map(({ name, category, season, description }) => ({
      name,
      category,
      season,
      description,
    })),
    openBatches,
  };

  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  let generatedText: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: JSON.stringify({ message, ...context }),
      config: {
        systemInstruction: assistantInstruction,
        responseMimeType: "application/json",
      },
    });
    generatedText = response.text;
  } catch (error) {
    if (isTransientGeminiError(error)) {
      throw new HttpError(503, unavailableMessage);
    }
    throw error;
  }

  if (!generatedText) throw new HttpError(503, unavailableMessage);
  const result = parseAssistantResponse(generatedText);
  const allowedIds = new Set(openBatches.map((batch) => batch.id));
  const recommendedIds = [...new Set(result.recommendedBatchIds)]
    .filter((id) => allowedIds.has(id));
  const recommendedBatches = openBatches.filter((batch) => recommendedIds.includes(batch.id));
  return { reply: result.reply, recommendedBatches };
}
