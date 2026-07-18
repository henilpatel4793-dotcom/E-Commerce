import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  recommendations,
  smartSearch,
  chat,
  generateDescription,
} from "../controllers/aiController.js";
import { protect, authorize, optionalAuth } from "../middleware/auth.js";

const router = Router();

// Protect AI endpoints from abuse (they cost tokens)
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { message: "Too many AI requests. Please slow down." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(aiLimiter);

router.post("/recommendations", recommendations);
router.post("/search", smartSearch);
router.post("/chat", optionalAuth, chat);
router.post("/describe", protect, authorize("seller", "admin"), generateDescription);

export default router;
