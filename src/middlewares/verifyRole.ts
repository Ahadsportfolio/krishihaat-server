import type { RequestHandler } from "express";
import { User } from "../modules/user/user.model.js";

type UserRole = "user" | "operator" | "admin";

function requireRole(role: UserRole, verifiedOperator = false): RequestHandler {
  return async (req, res, next) => {
    if (!req.user?.email) {
      res.status(403).json({ status: "error", message: "Forbidden" });
      return;
    }

    try {
      const user = await User.findOne({ email: req.user.email })
        .select("role isVerified")
        .lean();

      if (
        !user ||
        user.role !== role ||
        (verifiedOperator && user.isVerified !== true)
      ) {
        res.status(403).json({ status: "error", message: "Forbidden" });
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export const verifyUser = requireRole("user");
export const verifyOperator = requireRole("operator");
export const verifyAdmin = requireRole("admin");
export const requireVerifiedOperator = requireRole("operator", true);

export const verifyAuthenticatedRole: RequestHandler = async (req, res, next) => {
  if (!req.user?.email) {
    res.status(403).json({ status: "error", message: "Forbidden" });
    return;
  }

  try {
    const user = await User.findOne({ email: req.user.email }).select("role").lean();
    if (
      !user ||
      (user.role !== "user" && user.role !== "operator" && user.role !== "admin")
    ) {
      res.status(403).json({ status: "error", message: "Forbidden" });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};
