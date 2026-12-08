import express from "express";
import {
  getMeasurements,
  createMeasurement,
  updateMeasurement,
  deleteMeasurement,
} from "../controllers/measurements.controller.js";
import { authenticate } from "../middleware/auth.js";
import {
  measurementCreateRules,
  validateObjectIdParam,
} from "../middleware/validation.js";

const router = express.Router();

router.use(authenticate);
router.get("/", getMeasurements);
router.post("/", measurementCreateRules, createMeasurement);
router.put("/:id", validateObjectIdParam("id"), updateMeasurement);
router.delete("/:id", validateObjectIdParam("id"), deleteMeasurement);

export default router;
