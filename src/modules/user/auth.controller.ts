import type { RequestHandler } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../../config/auth.js";
import { signAccessToken } from "../../utils/jwt.js";
import { User } from "./user.model.js";

export const issueJwt: RequestHandler = async (req, res, next) => {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      res.status(401).json({ status: "error", message: "Unauthorized" });
      return;
    }

    const user = await User.findOne({ email: session.user.email }).lean();
    if (!user) {
      res.status(401).json({ status: "error", message: "Unauthorized" });
      return;
    }

    const token = signAccessToken({
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.json({
      token,
      user: {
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
      },
    });
  } catch (error) {
    next(error);
  }
};
