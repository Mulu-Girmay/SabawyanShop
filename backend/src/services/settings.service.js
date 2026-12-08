import Setting from "../models/Setting.js";
import Category from "../models/Category.js";
import User from "../models/User.js";

export const DEFAULT_SETTINGS = {
  platformFeeRate: 0.05, // 5% global fee rate
  vatRate: 0.15, // Ethiopian VAT 15% (configurable)
  exchangeRates: {
    ETB: 1,
    USD: 0.0078,
    EUR: 0.0072,
    GBP: 0.0061,
  },
  rentalDefaults: {
    inspectionWindowHours: 48, // BR-3
    approvalTimeoutHours: 24,
    overdueDisputeDays: 7, // BR-5
  },
  customOrderPolicy: {
    depositMinPercent: 30, // FR-76
    depositMaxPercent: 50,
    includedRevisions: 2, // FR-74, FR-94
    maxProductionDays: 60, // FR-94
    cancellationFeesByStage: {
      request_submitted: 0,
      under_review: 0,
      design_in_progress: 0,
      quote_sent: 0,
      quote_accepted: 0,
      deposit_paid: 0.1,
      in_production: 0.4,
      ready: 0.75,
    },
  },
  chatSettings: {
    maskContactsBeforeOrder: true,
    retentionDays: 365,
    maxAttachmentSizeMb: 10,
  },
  supportedLanguages: ["en", "am", "om", "ti"],
  enabledPaymentMethods: ["cash", "bank_transfer", "telebirr", "remittance", "other"],
  shippingZones: [
    { name: "Addis Ababa", baseFee: 150 },
    { name: "Regional Ethiopia", baseFee: 350 },
    { name: "International Diaspora", baseFee: 2500 },
  ],
  maintenanceMode: false,
  autoCompleteOrderDays: 7,
};

export const getSetting = async (key) => {
  const doc = await Setting.findOne({ key }).lean();
  if (doc) return doc.value;
  return DEFAULT_SETTINGS[key];
};

export const getAllSettings = async () => {
  const docs = await Setting.find().lean();
  const merged = { ...DEFAULT_SETTINGS };
  for (const d of docs) {
    merged[d.key] = d.value;
  }
  return merged;
};

export const setSetting = async (key, value, updatedBy = null, description = "") => {
  return Setting.findOneAndUpdate(
    { key },
    { key, value, updatedBy, description },
    { upsert: true, new: true },
  );
};

/**
 * Resolve effective commission rate:
 * seller.feeOverride -> category.commissionRate -> global platformFeeRate (FR-43, FR-89).
 */
export const resolveCommissionRate = async ({ sellerId, categoryId }) => {
  if (sellerId) {
    const seller = await User.findById(sellerId).select("sellerProfile.feeOverride").lean();
    const override = seller?.sellerProfile?.feeOverride;
    if (override !== undefined && override !== null) {
      return Number(override);
    }
  }

  if (categoryId) {
    const category = await Category.findById(categoryId).select("commissionRate").lean();
    if (category?.commissionRate !== undefined && category?.commissionRate !== null) {
      return Number(category.commissionRate);
    }
  }

  const globalRate = await getSetting("platformFeeRate");
  return Number(globalRate ?? DEFAULT_SETTINGS.platformFeeRate);
};
