import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: {
      type: String,
      unique: true,
      required: true,
    },
    renter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    days: {
      type: Number,
      required: true,
      min: 1,
    },
    rentalFee: {
      type: Number,
      required: true,
      min: 0,
    },
    cleaningFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    platformFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    feeRate: {
      type: Number,
      default: 0,
    },
    deposit: {
      type: Number,
      required: true,
      min: 0,
    },
    depositStatus: {
      type: String,
      enum: ["agreed", "received", "returned", "partly_kept"],
      default: "agreed",
    },
    depositKeptAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    depositNote: {
      type: String,
      default: "",
    },
    lateFeePerDay: {
      type: Number,
      default: 0,
      min: 0,
    },
    lateFeeAccrued: {
      type: Number,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "ETB",
    },
    bookingMode: {
      type: String,
      enum: ["instant", "request"],
      default: "request",
    },
    approvalDeadline: Date,
    paymentMethod: {
      type: String,
      enum: ["cash", "bank_transfer", "telebirr", "remittance", "other"],
      default: "cash",
    },
    status: {
      type: String,
      enum: [
        "requested",
        "approved",
        "paid",
        "handed_over",
        "active",
        "return_due",
        "returned",
        "inspected",
        "completed",
        "cancelled",
        "disputed",
      ],
      default: "requested",
    },
    deliveryType: {
      type: String,
      enum: ["pickup", "delivery", "meetup"],
      default: "pickup",
    },
    deliveryArea: String,
    deliveryAddress: {
      name: String,
      address: String,
      subCity: String,
      city: String,
      region: String,
      landmark: String,
      phone: String,
    },
    returnLogistics: {
      method: {
        type: String,
        enum: ["pickup", "delivery", "meetup"],
        default: "pickup",
      },
      scheduledAt: Date,
      trackingNote: String,
      status: {
        type: String,
        enum: ["pending", "scheduled", "in_transit", "received"],
        default: "pending",
      },
    },
    handoverChecklist: {
      buyerPhotos: [String],
      sellerPhotos: [String],
      buyerConfirmedAt: Date,
      sellerConfirmedAt: Date,
      notes: String,
      completedAt: Date,
    },
    returnChecklist: {
      buyerPhotos: [String],
      sellerPhotos: [String],
      notes: String,
      returnedAt: Date,
    },
    inspection: {
      deadline: Date,
      inspectedAt: Date,
      conditionOk: Boolean,
      damageNotes: String,
      evidencePhotos: [String],
      deductionAmount: { type: Number, default: 0 },
      outcome: {
        type: String,
        enum: ["pending", "full_return", "partial_deduction", "full_kept"],
        default: "pending",
      },
    },
    extensions: [
      {
        requestedEndDate: Date,
        extraDays: Number,
        extraFee: Number,
        status: {
          type: String,
          enum: ["pending", "approved", "declined"],
          default: "pending",
        },
        requestedAt: { type: Date, default: Date.now },
        respondedAt: Date,
      },
    ],
    rentToBuy: {
      eligible: { type: Boolean, default: false },
      creditedAmount: { type: Number, default: 0 },
      convertedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    },
    remindersSent: {
      preStart: { type: Boolean, default: false },
      preReturn: { type: Boolean, default: false },
      overdue: { type: Boolean, default: false },
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    cancelledAt: Date,
    cancellationReason: String,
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

bookingSchema.index({ bookingNumber: 1 });
bookingSchema.index({ listing: 1, variantId: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ renter: 1, status: 1 });
bookingSchema.index({ seller: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
