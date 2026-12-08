import Payment from "../../models/Payment.js";
import { PaymentProvider } from "./paymentProvider.js";

/**
 * Simulated off-platform payment provider (Section 4.11, FR-85..FR-92).
 * The platform never holds, moves, or pays out money.
 */
export class SimulatedPaymentProvider extends PaymentProvider {
  constructor() {
    super("simulated");
  }

  async createPaymentRecord({
    refType,
    refId,
    milestone = "full",
    payer,
    payee,
    method,
    amount,
    currency = "ETB",
    idempotencyKey,
  }) {
    if (idempotencyKey) {
      const existing = await Payment.findOne({ idempotencyKey });
      if (existing) return existing;
    }

    return Payment.create({
      refType,
      refId,
      milestone,
      payer,
      payee,
      method,
      amount,
      currency,
      status: "pending",
      provider: "simulated",
      idempotencyKey: idempotencyKey || undefined,
    });
  }

  async markPaid(payment, { proofFiles = [], buyerNote = "" }) {
    payment.status = "marked_paid";
    if (proofFiles.length > 0) {
      payment.proofFiles = [...(payment.proofFiles || []), ...proofFiles];
    }
    if (buyerNote) payment.buyerNote = buyerNote;
    payment.markedPaidAt = new Date();
    return payment.save();
  }

  async confirmPayment(payment, { sellerNote = "", providerRef = null }) {
    payment.status = "confirmed";
    if (sellerNote) payment.sellerNote = sellerNote;
    if (providerRef) payment.providerRef = providerRef;
    payment.confirmedAt = new Date();
    return payment.save();
  }

  async refundPayment(payment, { refundNote = "" }) {
    payment.status = "refunded";
    payment.refundNote = refundNote;
    payment.refundedAt = new Date();
    return payment.save();
  }

  async verifyWebhook() {
    return { valid: true, event: "simulated" };
  }
}
