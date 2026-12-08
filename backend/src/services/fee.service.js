import FeeLedgerEntry from "../models/FeeLedgerEntry.js";
import { resolveCommissionRate } from "./settings.service.js";
import logger from "../utils/logger.js";

/**
 * Record a platform fee in the seller's ledger when an order, booking, or custom order completes (FR-89, BR-6, BR-17).
 * Note: For rentals, baseAmount is strictly the item/rental fee, NEVER the security deposit (BR-6).
 */
export const recordSellerFee = async ({
  sellerId,
  refType,
  refId,
  refNumber = "",
  baseAmount,
  categoryId = null,
  explicitRate = null,
}) => {
  try {
    const existing = await FeeLedgerEntry.findOne({ refType, refId });
    if (existing) return existing;

    const feeRate =
      explicitRate !== null && explicitRate !== undefined
        ? Number(explicitRate)
        : await resolveCommissionRate({ sellerId, categoryId });

    const cleanBase = Math.max(0, Number(baseAmount) || 0);
    const feeAmount = Math.round(cleanBase * feeRate * 100) / 100;
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    return await FeeLedgerEntry.create({
      seller: sellerId,
      refType,
      refId,
      refNumber,
      baseAmount: cleanBase,
      feeRate,
      feeAmount,
      currency: "ETB",
      status: "owed",
      dueDate,
    });
  } catch (error) {
    // Handle duplicate key gracefully in race conditions
    if (error.code === 11000) {
      return FeeLedgerEntry.findOne({ refType, refId });
    }
    logger.error("Record seller fee error:", error);
    throw error;
  }
};
