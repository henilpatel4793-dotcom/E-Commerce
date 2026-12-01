import User from "../models/User.js";
import { publicUser } from "./authController.js";

// GET /api/users/wishlist
export const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("wishlist");
    res.json({ wishlist: (user?.wishlist || []).filter(Boolean) });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/wishlist/ids
export const getWishlistIds = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("wishlist");
    res.json({ ids: user?.wishlist || [] });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/wishlist/:productId
export const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const user = await User.findById(req.user._id);
    const idx = user.wishlist.findIndex((p) => p.toString() === productId);
    if (idx >= 0) user.wishlist.splice(idx, 1);
    else user.wishlist.push(productId);
    await user.save();
    res.json({ wishlist: user.wishlist });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/users/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user) return res.status(404).json({ message: "User not found." });

    if (name && String(name).trim()) {
      user.name = String(name).trim();
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Enter your current password to set a new password." });
      }
      const matches = await user.comparePassword(currentPassword);
      if (!matches) {
        return res.status(400).json({ message: "Current password is incorrect." });
      }
      if (String(newPassword).length < 8) {
        return res.status(400).json({ message: "New password must be at least 8 characters." });
      }
      await user.setPassword(newPassword);
    }

    await user.save();
    res.json({ user: publicUser(user), message: "Profile updated successfully." });
  } catch (err) {
    next(err);
  }
};

const validateAddressPayload = (body) => {
  const phone = String(body?.phone || "").trim();
  const pincode = String(body?.pincode || "").trim();
  const line1 = String(body?.line1 || "").trim();
  const city = String(body?.city || "").trim();
  const state = String(body?.state || "").trim();

  if (!line1 || !city || !state) {
    return { error: "Street address, city and state are required." };
  }
  if (!/^\d{10}$/.test(phone)) {
    return { error: "Please enter a valid 10-digit mobile number." };
  }
  if (!/^\d{6}$/.test(pincode)) {
    return { error: "Pincode must be exactly 6 digits." };
  }

  return {
    address: {
      fullName: String(body?.fullName || "").trim(),
      label: String(body?.label || "Home").trim() || "Home",
      line1,
      city,
      state,
      pincode,
      phone,
      isDefault: Boolean(body?.isDefault),
    },
  };
};

// POST /api/users/address
export const addAddress = async (req, res, next) => {
  try {
    const { error, address } = validateAddressPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    const user = await User.findById(req.user._id);
    if (!address.fullName) address.fullName = user.name;

    if (address.isDefault || user.addresses.length === 0) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
      address.isDefault = true;
    }

    const existingIndex = user.addresses.findIndex(
      (addr) =>
        String(addr.phone || "") === address.phone &&
        String(addr.line1 || "").toLowerCase() === address.line1.toLowerCase()
    );

    if (existingIndex >= 0) {
      user.addresses[existingIndex] = address;
    } else {
      user.addresses.push(address);
    }

    await user.save();
    res.json({ addresses: user.addresses });
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/address/:index
export const updateAddress = async (req, res, next) => {
  try {
    const idx = Number(req.params.index);
    const { error, address } = validateAddressPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    const user = await User.findById(req.user._id);
    if (!Number.isInteger(idx) || idx < 0 || idx >= user.addresses.length) {
      return res.status(404).json({ message: "Address not found." });
    }

    if (!address.fullName) address.fullName = user.name;
    if (address.isDefault) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
    } else if (user.addresses[idx].isDefault) {
      address.isDefault = true;
    }

    user.addresses[idx] = address;
    await user.save();
    res.json({ addresses: user.addresses });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/address/:index
export const deleteAddress = async (req, res, next) => {
  try {
    const idx = Number(req.params.index);
    const user = await User.findById(req.user._id);
    if (!Number.isInteger(idx) || idx < 0 || idx >= user.addresses.length) {
      return res.status(404).json({ message: "Address not found." });
    }

    const wasDefault = user.addresses[idx]?.isDefault;
    user.addresses.splice(idx, 1);
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    res.json({ addresses: user.addresses });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/users/address/:index/default
export const setDefaultAddress = async (req, res, next) => {
  try {
    const idx = Number(req.params.index);
    const user = await User.findById(req.user._id);
    if (!Number.isInteger(idx) || idx < 0 || idx >= user.addresses.length) {
      return res.status(404).json({ message: "Address not found." });
    }

    user.addresses.forEach((a, i) => {
      a.isDefault = i === idx;
    });
    await user.save();
    res.json({ addresses: user.addresses });
  } catch (err) {
    next(err);
  }
};
