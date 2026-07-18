import { Router } from "express";
import {
  createOrder,
  getMyOrders,
  getOrder,
  getSellerOrders,
  updateOrderStatus,
  cancelOrder,
  requestReturn,
  getReturnRequests,
  updateReturnStatus,
} from "../controllers/orderController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

router.post("/", protect, createOrder);
router.get("/mine", protect, getMyOrders);
router.get("/seller/incoming", protect, authorize("seller", "admin"), getSellerOrders);
router.get("/admin/returns", protect, authorize("seller", "admin"), getReturnRequests);
router.patch("/:id/status", protect, authorize("seller", "admin"), updateOrderStatus);
router.patch("/:id/return-status", protect, authorize("seller", "admin"), updateReturnStatus);
router.patch("/:id/cancel", protect, cancelOrder);
router.patch("/:id/return", protect, requestReturn);
router.get("/:id", protect, getOrder);

export default router;
