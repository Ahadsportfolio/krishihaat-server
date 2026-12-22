import type { RequestHandler } from "express";
import { verifyAccessToken } from "../utils/jwt.js";

export const verifyToken: RequestHandler = (req, res, next) => {
  const authorization = req.get("authorization");
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    res.status(401).json({ status: "error", message: "Unauthorized" });
    return;
  }

  try {
    req.user = verifyAccessToken(match[1]);
    next();
  } catch {
    res.status(401).json({ status: "error", message: "Unauthorized" });
  }
};
