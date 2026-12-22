import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";

export type AccessTokenUser = {
  id: string;
  email: string;
  name: string;
  role: string;
};

function getJwtSecret(): string {
  if (!env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required to sign and verify access tokens");
  }
  return env.JWT_SECRET;
}

function getExpiresInSeconds(): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(env.JWT_EXPIRES_IN);
  if (!match) {
    throw new Error("JWT_EXPIRES_IN must be a positive duration such as 7d");
  }

  const amount = Number(match[1]);
  const unitSeconds: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
  };
  const seconds = amount * unitSeconds[match[2]];

  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw new Error("JWT_EXPIRES_IN must be a positive duration such as 7d");
  }
  return seconds;
}

export function signAccessToken(user: AccessTokenUser): string {
  return jwt.sign(user, getJwtSecret(), {
    expiresIn: getExpiresInSeconds(),
  });
}

export function verifyAccessToken(token: string): AccessTokenUser {
  const payload = jwt.verify(token, getJwtSecret());
  if (typeof payload === "string" || !isAccessTokenUser(payload)) {
    throw new Error("Invalid access token payload");
  }

  return {
    id: payload.id,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
}

function isAccessTokenUser(
  payload: JwtPayload,
): payload is JwtPayload & AccessTokenUser {
  return (
    typeof payload.id === "string" &&
    typeof payload.email === "string" &&
    typeof payload.name === "string" &&
    typeof payload.role === "string"
  );
}
