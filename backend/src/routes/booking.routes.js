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

const router = express.Router();

router.use(authenticate);

router.post("/", createBooking);
router.get("/", getBookings);
router.get("/:id", getBooking);
router.put("/:id/approve", respondToBooking);
router.put("/:id/handover", recordHandover);
router.put("/:id/return", recordReturn);
router.put("/:id/inspect", inspectReturnedBooking);
router.post("/:id/extend", requestExtension);
router.put("/:id/extend/:extId", respondExtension);
router.put("/:id/cancel", cancelBooking);
router.post("/:id/accrue-late-fee", accrueLateFee);
router.post("/:id/rent-to-buy", convertRentToBuy);

export default router;
