import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import mongoose from "mongoose";
import { connectDB } from "./db.js";
import { env } from "./env.js";

function createAuth(
  database: NonNullable<typeof mongoose.connection.db>,
  secret: string,
) {
  const clientOrigin = env.CLIENT_URL.trim().replace(/\/+$/, "");
  const authBaseURL = env.BETTER_AUTH_URL ?? env.SERVER_URL;
  const usesSecureCookies = new URL(authBaseURL).protocol === "https:";

  return betterAuth({
    database: mongodbAdapter(database),
    baseURL: authBaseURL,
    secret,
    trustedOrigins: [
      clientOrigin,
      "https://ahadsportfolio-krishihaat-client.vercel.app",
      "http://localhost:3000",
    ],
    advanced: {
      defaultCookieAttributes: {
        sameSite: usesSecureCookies ? "none" : "lax",
        secure: usesSecureCookies,
      },
    },
    emailAndPassword: {
      enabled: true,
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: env.GOOGLE_CLIENT_SECRET ?? "",
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        district: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        address: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        farmName: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        isVerified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              role: user.role === "operator" ? "operator" : "user",
            },
          }),
        },
      },
    },
  });
}

let authInstance: ReturnType<typeof createAuth> | undefined;

export async function getAuth() {
  if (authInstance) {
    return authInstance;
  }

  await connectDB();

  if (authInstance) {
    return authInstance;
  }

  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is required to initialize BetterAuth");
  }
  if (!env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required to initialize authentication");
  }

  const database = mongoose.connection.db;
  if (!database) {
    throw new Error("MongoDB connection is unavailable for BetterAuth");
  }

  authInstance = createAuth(database, env.BETTER_AUTH_SECRET);

  return authInstance;
}
