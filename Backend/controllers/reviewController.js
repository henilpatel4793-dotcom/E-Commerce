import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { catalogCache } from "../utils/cache.js";

async function refreshProductRating(productId) {
  const pid = new mongoose.Types.ObjectId(String(productId));
  const stats = await Review.aggregate([
    { $match: { productId: pid } },
    { $group: { _id: "$productId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const { avg = 0, count = 0 } = stats[0] || {};
  await Product.findByIdAndUpdate(productId, {
    ratingsAvg: Math.round(avg * 10) / 10,
    ratingsCount: count,
  });
  catalogCache.clear();
}

// GET /api/reviews/product/:productId — reviews + 5-star histogram breakdown
export const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ productId: req.params.productId })
      .sort({ createdAt: -1 })
      .lean();

    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
      breakdown[star] = (breakdown[star] || 0) + 1;
    }

    res.json({ reviews, breakdown, total: reviews.length });
  } catch (err) {
    next(err);
  }
};

// POST /api/reviews/product/:productId
export const addReview = async (req, res, next) => {
  try {
    const { rating, title, comment } = req.body;
    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5." });
    }

    const hasPurchased = await Order.exists({
      userId: req.user._id,
      "items.productId": req.params.productId,
      status: { $nin: ["cancelled", "rejected"] },
    });

    const review = await Review.findOneAndUpdate(
      { productId: req.params.productId, userId: req.user._id },
      {
        rating: numericRating,
        title: String(title || "").trim(),
        comment: String(comment || "").trim(),
        userName: req.user.name,
        verifiedPurchase: Boolean(hasPurchased),
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    await refreshProductRating(review.productId);
    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/reviews/:id
export const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: "Review not found." });

    if (
      req.user.role !== "admin" &&
      review.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "You can only delete your own review." });
    }

    const { productId } = review;
    await review.deleteOne();
    await refreshProductRating(productId);
    res.json({ message: "Review deleted." });
  } catch (err) {
    next(err);
  }
};
