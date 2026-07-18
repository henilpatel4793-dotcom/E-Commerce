import { Router } from "express";
import {
  getProductReviews,
  addReview,
  deleteReview,
} from "../controllers/reviewController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/product/:productId", getProductReviews);
router.post("/product/:productId", protect, addReview);
router.delete("/:id", protect, deleteReview);

export default router;
