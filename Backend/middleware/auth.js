import User from "../models/User.js";
import { verifyJwt } from "../utils/token.js";

const extractToken = (req) => {
  if (req.cookies?.token) return req.cookies.token;
  const authHeader = req.headers?.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
};

export const protect = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: "Not authenticated. Please sign in." });
    }
    const decoded = verifyJwt(token);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "Account no longer exists." });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired session. Please sign in again." });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = verifyJwt(token);
      const user = await User.findById(decoded.id);
      if (user) req.user = user;
    }
  } catch {
    // Proceed as guest
  }
  next();
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ message: "You do not have permission to perform this action." });
  }
  next();
};
