import mongoose from "mongoose";

const customRequestSchema = new mongoose.Schema(
  {
    requestNumber: {
      type: String,
      unique: true,
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sourceListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    brief: {
      garmentType: { type: String, required: true, trim: true },
      cultureOrStyle: { type: String, trim: true, default: "" },
      referenceImages: [String],
      fabricPreferences: { type: String, default: "" },
      colorPreferences: { type: String, default: "" },
      occasion: { type: String, default: "" },
      eventDate: Date,
      budgetRange: {
        min: { type: Number, min: 0 },
        max: { type: Number, min: 0 },
        currency: { type: String, default: "ETB" },
      },
      notes: { type: String, maxlength: 3000, default: "" },
    },
    measurementsId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Measurements",
      default: null,
    },
    measurementsSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    inPersonMeasurement: {
      type: Boolean,
      default: false,
    },
    designerContactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SellerContact",
      default: null,
    },
    tailorContactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SellerContact",
      default: null,
    },
    includedRevisions: {
      type: Number,
      default: 2,
      min: 0,
    },
    approvedRevisionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DesignRevision",
      default: null,
    },
    acceptedQuoteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quote",
      default: null,
    },
    depositStatus: {
      type: String,
      enum: ["agreed", "received", "returned", "partly_kept"],
      default: "agreed",
    },
    balanceSettled: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: [
        "request_submitted",
        "under_review",
        "design_in_progress",
        "quote_sent",
        "quote_accepted",
        "deposit_paid",
        "in_production",
        "ready",
        "delivered",
        "completed",
        "cancelled",
        "disputed",
      ],
      default: "request_submitted",
    },
    deliveryType: {
      type: String,
      enum: ["delivery", "pickup", "meetup"],
      default: "delivery",
    },
    deliveryAddress: {
      name: String,
      address: String,
      subCity: String,
      city: String,
      region: String,
      country: String,
      landmark: String,
      phone: String,
    },
    deadlineAtRisk: {
      flagged: { type: Boolean, default: false },
      note: { type: String, default: "" },
      flaggedAt: Date,
    },
    reusableListing: {
      buyerConsented: { type: Boolean, default: false },
      consentedAt: Date,
      publishedListingId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
      designerCredit: { type: String, default: "" },
    },
    cancellation: {
      cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      stageAtCancel: String,
      penaltyFee: { type: Number, default: 0 },
      reason: String,
      cancelledAt: Date,
    },
    completedAt: Date,
    history: [
      {
        status: String,
        actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        note: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

customRequestSchema.index({ requestNumber: 1 });
customRequestSchema.index({ buyer: 1, status: 1 });
customRequestSchema.index({ seller: 1, status: 1 });

const CustomRequest = mongoose.model("CustomRequest", customRequestSchema);
export default CustomRequest;
