import express from "express";
import {
  createBooking,
  getBookings,
  getBooking,
  respondToBooking,
  recordHandover,
  recordReturn,
  inspectReturnedBooking,
  requestExtension,
  respondExtension,
  cancelBooking,
  accrueLateFee,
  convertRentToBuy,
} from "../controllers/booking.controller.js";
import { authenticate } from "../middleware/auth.js";
import {
  bookingCreateRules,
  validateBody,
  validateObjectIdParam,
} from "../middleware/validation.js";
import { bookingSchema } from "../utils/validators.js";

const router = express.Router();

router.use(authenticate);

router.post("/", bookingCreateRules, validateBody(bookingSchema), createBooking);
router.get("/", getBookings);
router.get("/:id", validateObjectIdParam("id"), getBooking);
router.put("/:id/approve", validateObjectIdParam("id"), respondToBooking);
router.put("/:id/handover", validateObjectIdParam("id"), recordHandover);
router.put("/:id/return", validateObjectIdParam("id"), recordReturn);
router.put("/:id/inspect", validateObjectIdParam("id"), inspectReturnedBooking);
router.post("/:id/extend", validateObjectIdParam("id"), requestExtension);
router.put(
  "/:id/extend/:extId",
  validateObjectIdParam("id"),
  validateObjectIdParam("extId"),
  respondExtension,
);
router.put("/:id/cancel", validateObjectIdParam("id"), cancelBooking);
router.post("/:id/accrue-late-fee", validateObjectIdParam("id"), accrueLateFee);
router.post("/:id/rent-to-buy", validateObjectIdParam("id"), convertRentToBuy);

export default router;
