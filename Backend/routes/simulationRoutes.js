import { Router } from "express";
import { simulationStep } from "../controllers/simulationController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// One tick of simulated marketplace activity per call — the frontend's
// "Automatic Orders" toggle calls this on an interval while enabled.
router.post("/step", protect, authorize("seller", "admin"), simulationStep);

export default router;
