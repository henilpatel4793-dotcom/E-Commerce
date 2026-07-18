import { Router } from "express";
import {
  getProducts,
  getProduct,
  getCategories,
  getRecommended,
  createProduct,
  updateProduct,
  deleteProduct,
  getMyProducts,
} from "../controllers/productController.js";
import { protect, optionalAuth, authorize } from "../middleware/auth.js";

const router = Router();

router.get("/", getProducts);
router.get("/categories", getCategories);
router.post("/recommended", optionalAuth, getRecommended);
router.get("/seller/mine", protect, authorize("seller", "admin"), getMyProducts);
router.get("/:id", getProduct);
router.post("/", protect, authorize("seller", "admin"), createProduct);
router.put("/:id", protect, authorize("seller", "admin"), updateProduct);
router.delete("/:id", protect, authorize("seller", "admin"), deleteProduct);

export default router;
