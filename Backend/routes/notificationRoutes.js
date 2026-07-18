import { Router } from "express";
import { getNotifications, markAllRead } from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/", protect, getNotifications);
router.patch("/read", protect, markAllRead);

export default router;
