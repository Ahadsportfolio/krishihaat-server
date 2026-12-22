import mongoose from "mongoose";
import { env } from "./env.js";

interface MongoCache {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __krishiHaatMongoCache: MongoCache | undefined;
}

export async function connectDB(): Promise<void> {
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required");
  }

  const cached =
    globalThis.__krishiHaatMongoCache ??
    (globalThis.__krishiHaatMongoCache = { connection: null, promise: null });

  if (cached.connection && mongoose.connection.readyState === 1) {
    return;
  }

  if (mongoose.connection.readyState === 1) {
    cached.connection = mongoose;
    return;
  }

  if (!cached.promise) {
    cached.promise =
      mongoose.connection.readyState === 2
        ? mongoose.connection.asPromise().then(() => mongoose)
        : mongoose.connect(env.MONGODB_URI);
  }

  try {
    cached.connection = await cached.promise;
    cached.promise = null;
    console.log("MongoDB connected");
  } catch (error) {
    cached.connection = null;
    cached.promise = null;
    throw error;
  }
}
