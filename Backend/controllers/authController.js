import User from "../models/User.js";
import { signToken, sendTokenCookie } from "../utils/token.js";

export const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  customerId: u.customerId,
  addresses: u.addresses || [],
  wishlist: u.wishlist || [],
  createdAt: u.createdAt,
});

// POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required." });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters." });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(400).json({ message: "An account with this email already exists." });
    }

    const user = new User({
      name: String(name).trim(),
      email: normalizedEmail,
      role: role === "seller" ? "seller" : "customer",
    });
    await user.setPassword(password);
    await user.save();

    const token = signToken(user._id);
    sendTokenCookie(res, token);
    res.status(201).json({ user: publicUser(user), token });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+passwordHash");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    const token = signToken(user._id);
    sendTokenCookie(res, token);
    res.json({ user: publicUser(user), token });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
export const logout = async (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Signed out." });
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.json({ user: publicUser(req.user) });
};
