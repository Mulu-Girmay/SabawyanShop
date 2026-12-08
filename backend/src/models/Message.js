import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    name: { type: String, default: "" },
    mimeType: { type: String, default: "" },
    size: { type: Number, default: 0 },
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    content: {
      type: String,
      default: "",
      maxlength: 4000,
    },
    contactsMasked: {
      type: Boolean,
      default: false,
    },
    type: {
      type: String,
      enum: ["text", "image", "file", "voice", "card", "product", "order"],
      default: "text",
    },
    cardType: {
      type: String,
      enum: ["quote", "design_approval", "booking_summary", "order_summary", null],
      default: null,
    },
    cardData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    readBy: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        readAt: { type: Date, default: Date.now },
      },
    ],
    delivered: {
      type: Boolean,
      default: false,
    },
    deliveredAt: Date,
    deliveredTo: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        deliveredAt: { type: Date, default: Date.now },
      },
    ],
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
    attachments: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ sender: 1, receiver: 1 });
messageSchema.index({ createdAt: -1 });
messageSchema.index({ read: 1 });
messageSchema.index({ content: "text" });

const Message = mongoose.model("Message", messageSchema);

export default Message;
