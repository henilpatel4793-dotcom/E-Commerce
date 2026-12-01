import { Router } from "express";
import {
  getWishlist,
  getWishlistIds,
  toggleWishlist,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/wishlist/ids", protect, getWishlistIds);
router.get("/wishlist", protect, getWishlist);
router.post("/wishlist/:productId", protect, toggleWishlist);

router.patch("/profile", protect, updateProfile);
router.post("/address", protect, addAddress);
router.put("/address/:index", protect, updateAddress);
router.delete("/address/:index", protect, deleteAddress);
router.patch("/address/:index/default", protect, setDefaultAddress);

export default router;
