import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    parentOrderNumber: {
      type: String,
      index: true,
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
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        variantId: {
          type: mongoose.Schema.Types.ObjectId,
          default: null,
        },
        variantLabel: String,
        name: String,
        price: Number,
        quantity: Number,
        total: Number,
        image: String,
      },
    ],
    subtotal: {
      type: Number,
      required: true,
    },
    shippingCost: {
      type: Number,
      default: 0,
    },
    tax: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    platformFee: {
      type: Number,
      default: 0,
    },
    feeRate: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "ETB",
    },
    groupBuy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GroupBuy",
    },
    status: {
      type: String,
      enum: [
        "pending",
        "paid",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "completed",
        "cancelled",
        "refunded",
      ],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "marked_paid", "paid", "confirmed", "failed", "refunded"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      enum: [
        "cash",
        "bank_transfer",
        "telebirr",
        "remittance",
        "other",
        "card",
        "paypal",
        "wallet",
      ],
      required: true,
    },
    paymentDetails: {
      transactionId: String,
      paymentIntent: String,
      paymentMethodId: String,
      paymentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Payment",
      },
    },
    deliveryType: {
      type: String,
      enum: ["delivery", "pickup", "meetup"],
      default: "delivery",
    },
    deliveryArea: String,
    isInternational: {
      type: Boolean,
      default: false,
    },
    shippingAddress: {
      name: String,
      address: String,
      subCity: String,
      city: String,
      region: String,
      state: String,
      country: String,
      postalCode: String,
      landmark: String,
      mapPin: {
        lat: Number,
        lng: Number,
      },
      phone: String,
    },
    trackingNumber: String,
    trackingCompany: String,
    estimatedDelivery: Date,
    deliveredAt: Date,
    buyerConfirmedAt: Date,
    completedAt: Date,
    autoCompleteAt: Date,
    cancelledAt: Date,
    cancellationReason: String,
    returnRequest: {
      status: {
        type: String,
        enum: ["none", "requested", "approved", "rejected", "completed"],
        default: "none",
      },
      reason: String,
      evidence: [String],
      requestedAt: Date,
      resolvedAt: Date,
      note: String,
    },
    notes: String,
    buyerComments: String,
    sellerComments: String,
    history: [
      {
        status: String,
        actor: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        note: String,
      },
    ],
  },
  {
    timestamps: true,
  },
);

orderSchema.pre("save", async function () {
  if (this.isNew && !this.orderNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const random = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, "0");
    this.orderNumber = `SAB-${year}${month}${day}-${random}`;
  }
});

orderSchema.index({ orderNumber: 1 });
orderSchema.index({ parentOrderNumber: 1 });
orderSchema.index({ buyer: 1 });
orderSchema.index({ seller: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
