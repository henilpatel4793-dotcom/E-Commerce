import Review from "../models/Review.js";
import Product from "../models/Product.js";

// Recompute a product's average rating
async function refreshProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { productId } },
    { $group: { _id: "$productId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const { avg = 0, count = 0 } = stats[0] || {};
  await Product.findByIdAndUpdate(productId, {
    ratingsAvg: Math.round(avg * 10) / 10,
    ratingsCount: count,
  });
}

// GET /api/reviews/product/:productId
export const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ productId: req.params.productId }).sort({
      createdAt: -1,
    });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
};

// POST /api/reviews/product/:productId  (auth)
// Upsert: a user has exactly ONE review per product (create or edit).
export const addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5." });
    }

    const review = await Review.findOneAndUpdate(
      { productId: req.params.productId, userId: req.user._id },
      { rating, comment, userName: req.user.name },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    await refreshProductRating(review.productId);
    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/reviews/:id  (auth) — only the review's owner (or admin)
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
