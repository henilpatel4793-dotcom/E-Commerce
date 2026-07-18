import { Router } from "express";
import { getAllQueries, submitFeedback, resolveQuery } from "../controllers/queryController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// Dashboard listing — seller & admin can both see the support inbox.
router.get("/", protect, authorize("seller", "admin"), getAllQueries);

// Feedback can come from a logged-in customer or a guest chat session,
// so it's intentionally not behind `protect`.
router.patch("/:id/feedback", submitFeedback);

// Seller/admin marks a query as handled — removes it from the dashboard list.
router.patch("/:id/resolve", protect, authorize("seller", "admin"), resolveQuery);

export default router;
