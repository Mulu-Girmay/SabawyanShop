import express from "express";
import {
  getMeasurements,
  createMeasurement,
  updateMeasurement,
  deleteMeasurement,
} from "../controllers/measurements.controller.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.use(authenticate);
router.get("/", getMeasurements);
router.post("/", createMeasurement);
router.put("/:id", updateMeasurement);
router.delete("/:id", deleteMeasurement);

export default router;
