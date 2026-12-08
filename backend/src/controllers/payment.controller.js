import Payment from "../models/Payment.js";
import Order from "../models/Order.js";
import Booking from "../models/Booking.js";
import CustomRequest from "../models/CustomRequest.js";
import { getPaymentProvider } from "../services/payments/index.js";
import { notifyUser } from "../services/notification.service.js";
import { recordAuditLog } from "../utils/audit.js";

const loadReference = async (refType, refId) => {
  if (refType === "order") return Order.findById(refId);
  if (refType === "booking") return Booking.findById(refId);
  if (refType === "custom_request") return CustomRequest.findById(refId);
  return null;
};

export const createPaymentRecord = async (req, res, next) => {
  try {
    const {
      refType,
      refId,
      milestone = "full",
      method,
      amount,
      idempotencyKey,
      provider = "simulated",
    } = req.body;

    if (!refType || !refId || !method || amount === undefined) {
      return res.status(400).json({
        success: false,
        error: "refType, refId, method, and amount are required",
      });
    }

    const ref = await loadReference(refType, refId);
    if (!ref) {
      return res.status(404).json({ success: false, error: `${refType} not found` });
    }

    const payerId = (ref.buyer || ref.renter).toString();
    const payeeId = ref.seller.toString();

    if (req.user.id !== payerId && req.user.id !== payeeId && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const payment = await getPaymentProvider(provider).createPaymentRecord({
      refType,
      refId,
      milestone,
      payer: payerId,
      payee: payeeId,
      method,
      amount: Number(amount),
      currency: "ETB",
      idempotencyKey,
    });

    res.status(201).json({ success: true, data: payment });
  } catch (error) {
    next(error);
  }
};

export const getPaymentsByRef = async (req, res, next) => {
  try {
    const { refType, refId } = req.params;
    const ref = await loadReference(refType, refId);
    if (!ref) {
      return res.status(404).json({ success: false, error: `${refType} not found` });
    }
    const payerId = (ref.buyer || ref.renter).toString();
    const payeeId = ref.seller.toString();
    if (req.user.id !== payerId && req.user.id !== payeeId && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const payments = await Payment.find({ refType, refId }).sort("-createdAt");
    res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/payments/:id/mark-paid (FR-87)
 * Buyer/renter marks "I have paid" with optional receipt proofFiles.
 */
export const markPaymentPaid = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, error: "Payment record not found" });
    }

    if (payment.payer.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only the payer can mark paid" });
    }

    if (payment.status !== "pending") {
      return res.status(400).json({
        success: false,
        error: `Cannot mark payment as paid when status is '${payment.status}'`,
      });
    }

    const { proofFiles = [], buyerNote = "" } = req.body;
    await getPaymentProvider(payment.provider).markPaid(payment, {
      proofFiles,
      buyerNote,
    });

    if (payment.refType === "order") {
      await Order.findByIdAndUpdate(payment.refId, { paymentStatus: "marked_paid" });
    }

    await notifyUser({
      recipient: payment.payee,
      sender: req.user.id,
      type: "payment",
      title: "Payment Marked as Sent",
      message: `Buyer marked ${payment.amount} ETB (${payment.method}) as paid. Please confirm receipt.`,
      data: { paymentId: payment._id, refType: payment.refType, refId: payment.refId },
    });

    res.json({
      success: true,
      message: "Payment marked as paid; awaiting seller confirmation",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/payments/:id/confirm (FR-87, BR-10)
 * Seller confirms off-platform payment receipt -> advances linked flow.
 */
export const confirmPaymentReceipt = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, error: "Payment record not found" });
    }

    if (payment.payee.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Only the seller/payee can confirm payment receipt",
      });
    }

    if (payment.status === "confirmed") {
      return res.json({ success: true, message: "Payment already confirmed", data: payment });
    }
    if (payment.status === "refunded") {
      return res.status(400).json({ success: false, error: "Cannot confirm a refunded payment" });
    }

    const { sellerNote = "", providerRef = null } = req.body;
    await getPaymentProvider(payment.provider).confirmPayment(payment, {
      sellerNote,
      providerRef,
    });

    // Advance the underlying order, booking, or custom request
    if (payment.refType === "order") {
      const order = await Order.findById(payment.refId);
      if (order) {
        order.paymentStatus = "confirmed";
        if (order.status === "pending") {
          order.status = "paid";
          order.history.push({
            status: "paid",
            actor: req.user.id,
            note: "Seller confirmed payment receipt",
          });
        }
        await order.save();
      }
    } else if (payment.refType === "booking") {
      const booking = await Booking.findById(payment.refId);
      if (booking) {
        booking.depositStatus = "received";
        if (["requested", "approved"].includes(booking.status)) {
          booking.status = "paid";
          booking.history.push({
            status: "paid",
            actor: req.user.id,
            note: "Seller confirmed rental fee and deposit receipt",
          });
        }
        await booking.save();
      }
    } else if (payment.refType === "custom_request") {
      const cr = await CustomRequest.findById(payment.refId);
      if (cr) {
        if (payment.milestone === "deposit") {
          cr.depositStatus = "received";
          if (cr.status === "quote_accepted") {
            cr.status = "deposit_paid";
            cr.history.push({
              status: "deposit_paid",
              actor: req.user.id,
              note: "Seller confirmed custom order deposit receipt",
            });
          }
        } else if (payment.milestone === "balance" || payment.milestone === "full") {
          cr.balanceSettled = true;
          cr.history.push({
            status: cr.status,
            actor: req.user.id,
            note: "Seller confirmed custom order balance payment",
          });
        }
        await cr.save();
      }
    }

    await notifyUser({
      recipient: payment.payer,
      sender: req.user.id,
      type: "payment",
      title: "Payment Confirmed",
      message: `Seller confirmed receipt of ${payment.amount} ETB.`,
      data: { paymentId: payment._id, refType: payment.refType, refId: payment.refId },
    });

    res.json({
      success: true,
      message: "Payment receipt confirmed",
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};

export const recordPaymentRefund = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ success: false, error: "Payment record not found" });
    }

    if (payment.payee.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    await getPaymentProvider(payment.provider).refundPayment(payment, {
      refundNote: req.body.refundNote || "Refund recorded",
    });

    if (req.user.isAdmin) {
      await recordAuditLog({
        actorId: req.user.id,
        actorRole: "admin",
        action: "payment_refund_recorded",
        entityType: "Payment",
        entityId: payment._id,
        after: { status: "refunded", refundNote: payment.refundNote },
        req,
      });
    }

    res.json({ success: true, message: "Refund recorded", data: payment });
  } catch (error) {
    next(error);
  }
};

export const handleProviderWebhook = async (req, res, next) => {
  try {
    const provider = getPaymentProvider(req.params.provider);
    const result = await provider.verifyWebhook(req);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
