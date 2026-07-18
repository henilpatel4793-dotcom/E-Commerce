import { Router } from "express";
import {
  getWishlist,
  getWishlistIds,
  toggleWishlist,
  addAddress,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/wishlist/ids", protect, getWishlistIds);
router.get("/wishlist", protect, getWishlist);
router.post("/wishlist/:productId", protect, toggleWishlist);
router.post("/address", protect, addAddress);

export default router;
