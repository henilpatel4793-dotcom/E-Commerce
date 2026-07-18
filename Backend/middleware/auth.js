import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Verify JWT from HttpOnly cookie and attach req.user
export const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return res.status(401).json({ message: "Not authenticated. Please log in." });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User no longer exists." });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired session." });
  }
};

// Like `protect`, but never blocks the request — attaches req.user if a valid
// session cookie exists, otherwise just continues (req.user stays undefined).
// Used by routes that serve both guests and logged-in users differently
// (e.g. the AI chat assistant, which can look up "my order status" when
// logged in but still lets guests search/browse).
export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) req.user = user;
    }
  } catch {
    // Invalid/expired token — treat as guest rather than failing the request.
  }
  next();
};

// Restrict route to specific roles
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ message: "You do not have permission to perform this action." });
  }
  next();
};
