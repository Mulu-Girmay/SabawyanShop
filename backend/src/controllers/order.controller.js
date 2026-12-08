import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Booking from "../models/Booking.js";
import User from "../models/User.js";
import CartItem from "../models/CartItem.js";
import { getPaymentProvider } from "../services/payments/index.js";
import { recordSellerFee } from "../services/fee.service.js";
import { getSetting, resolveCommissionRate } from "../services/settings.service.js";
import { notifyUser } from "../services/notification.service.js";
import { emitToUser } from "../services/realtime.js";
import { convertEtbPrices } from "../utils/currency.js";
import logger from "../utils/logger.js";
import mongoose from "mongoose";

const generateRef = (prefix) => {
  const date = new Date();
  const yy = date.getFullYear().toString().slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${yy}${mm}${dd}-${rand}`;
};

const isInternationalAddress = (shippingAddress) => {
  const country = (shippingAddress?.country || "Ethiopia").trim().toLowerCase();
  return country && country !== "ethiopia" && country !== "et";
};

/**
 * POST /api/v1/orders
 * Multi-seller checkout: splits items into per-seller sub-orders (FR-12)
 * and creates simulated payment records (FR-14, FR-85).
 */
export const createOrder = async (req, res, next) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod = "cash",
      deliveryType = "delivery",
      deliveryArea = "",
      notes,
      idempotencyKey,
    } = req.body;

    const userId = req.user.id;

    // If items omitted, pull from cart
    let orderInputItems = items;
    if (!orderInputItems || orderInputItems.length === 0) {
      const cartItems = await CartItem.find({ user: userId });
      orderInputItems = cartItems.map((ci) => ({
        productId: ci.product,
        variantId: ci.variantId,
        quantity: ci.quantity,
      }));
    }

    if (!orderInputItems || orderInputItems.length === 0) {
      return res.status(400).json({ success: false, error: "No items in order" });
    }

    const isIntl = deliveryType !== "pickup" && isInternationalAddress(shippingAddress);
    const vatRate = Number((await getSetting("vatRate")) || 0);
    const rates = await getSetting("exchangeRates");

    // Group validated items by sellerId
    const sellerBuckets = new Map();
    const productsToUpdate = [];

    for (const item of orderInputItems) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: `Listing ${item.productId} not found`,
        });
      }

      if (!product.isActive || product.moderationStatus !== "approved") {
        return res.status(400).json({
          success: false,
          error: `Listing ${product.title} is not available for purchase`,
        });
      }

      if (!["sale", "both"].includes(product.mode || "sale")) {
        return res.status(400).json({
          success: false,
          error: `Listing ${product.title} is rent-only and cannot be purchased`,
        });
      }

      // Heritage export & international shipping rules (Section 3.3, FR-56)
      if (isIntl) {
        if (product.restricted || product.heritageExportBlocked || product.deliveryOptions?.internationalShipping?.blockedByAdmin) {
          return res.status(400).json({
            success: false,
            error: `International shipping is blocked for heritage/restricted item "${product.title}"`,
          });
        }
        if (!product.deliveryOptions?.internationalShipping?.enabled) {
          return res.status(400).json({
            success: false,
            error: `Seller has not enabled international shipping for "${product.title}"`,
          });
        }
      }

      // BR-2: Check active/approved rentals occupying stock on the same listing/variant
      const activeRentalCount = await Booking.countDocuments({
        listing: product._id,
        ...(item.variantId && { variantId: item.variantId }),
        status: { $in: ["approved", "paid", "handed_over", "active", "return_due"] },
      });

      let unitPrice = product.discountPrice || product.price;
      let variantLabel = "";
      let availableStock = product.quantity;

      if (item.variantId && Array.isArray(product.variants)) {
        const variant = product.variants.id(item.variantId);
        if (!variant) {
          return res.status(404).json({
            success: false,
            error: `Variant ${item.variantId} not found on ${product.title}`,
          });
        }
        availableStock = variant.stock;
        if (variant.salePrice !== undefined && variant.salePrice !== null) {
          unitPrice = variant.salePrice;
        }
        variantLabel = [variant.size, variant.color].filter(Boolean).join(" / ");
      }

      const sellableStock = Math.max(0, availableStock - activeRentalCount);
      if (sellableStock < item.quantity) {
        return res.status(400).json({
          success: false,
          error:
            activeRentalCount > 0
              ? `Cannot sell "${product.title}" while an active or approved rental occupies available units (BR-2)`
              : `Not enough stock for ${product.title}. Available: ${sellableStock}`,
        });
      }

      const sellerId = product.seller.toString();
      if (!sellerBuckets.has(sellerId)) {
        sellerBuckets.set(sellerId, {
          sellerId,
          items: [],
          subtotal: 0,
          shippingCost: 0,
          categoryId: product.categoryId,
        });
      }

      const bucket = sellerBuckets.get(sellerId);
      const lineTotal = unitPrice * item.quantity;
      bucket.subtotal += lineTotal;

      // Determine shipping fee from listing delivery options
      if (deliveryType === "delivery") {
        if (isIntl) {
          bucket.shippingCost = Math.max(
            bucket.shippingCost,
            product.deliveryOptions?.internationalShipping?.fee || 0,
          );
        } else if (deliveryArea && product.deliveryOptions?.localDelivery?.areas?.length) {
          const matchedArea = product.deliveryOptions.localDelivery.areas.find(
            (a) => a.name?.toLowerCase() === deliveryArea.toLowerCase(),
          );
          if (matchedArea) {
            bucket.shippingCost = Math.max(bucket.shippingCost, matchedArea.fee || 0);
          }
        } else if (product.shipping?.cost && !product.shipping?.freeShipping) {
          bucket.shippingCost = Math.max(bucket.shippingCost, product.shipping.cost);
        }
      }

      bucket.items.push({
        product: product._id,
        variantId: item.variantId || null,
        variantLabel,
        name: product.title,
        price: unitPrice,
        quantity: item.quantity,
        total: lineTotal,
        image: product.images?.[0],
      });

      productsToUpdate.push({
        product,
        variantId: item.variantId,
        quantity: item.quantity,
      });
    }

    // Deduct stock and clear cart items
    for (const upd of productsToUpdate) {
      if (upd.variantId) {
        const v = upd.product.variants.id(upd.variantId);
        if (v) v.stock = Math.max(0, v.stock - upd.quantity);
      } else {
        upd.product.quantity = Math.max(0, upd.product.quantity - upd.quantity);
      }
      await upd.product.save();
      await CartItem.deleteMany({ user: userId, product: upd.product._id });
    }

    const parentOrderNumber = generateRef("GRP");
    const paymentProvider = getPaymentProvider("simulated");
    const createdOrders = [];

    for (const bucket of sellerBuckets.values()) {
      const feeRate = await resolveCommissionRate({
        sellerId: bucket.sellerId,
        categoryId: bucket.categoryId,
      });
      const platformFee = Math.round(bucket.subtotal * feeRate * 100) / 100;
      const tax = Math.round(bucket.subtotal * vatRate * 100) / 100;
      const total = bucket.subtotal + bucket.shippingCost + tax;

      const order = await Order.create({
        orderNumber: generateRef("SAB"),
        parentOrderNumber,
        buyer: userId,
        seller: bucket.sellerId,
        items: bucket.items,
        subtotal: bucket.subtotal,
        shippingCost: bucket.shippingCost,
        tax,
        platformFee,
        feeRate,
        total,
        currency: "ETB",
        deliveryType,
        deliveryArea,
        isInternational: isIntl,
        shippingAddress,
        paymentMethod,
        paymentStatus: "pending",
        status: "pending",
        notes,
        history: [{ status: "pending", actor: userId, note: "Order created" }],
      });

      const payment = await paymentProvider.createPaymentRecord({
        refType: "order",
        refId: order._id,
        milestone: "full",
        payer: userId,
        payee: bucket.sellerId,
        method: paymentMethod === "card" || paymentMethod === "paypal" || paymentMethod === "wallet" ? "other" : paymentMethod,
        amount: total,
        currency: "ETB",
        idempotencyKey: idempotencyKey ? `${idempotencyKey}:${bucket.sellerId}` : undefined,
      });

      order.paymentDetails = {
        ...order.paymentDetails,
        paymentId: payment._id,
      };
      await order.save();

      const populated = await Order.findById(order._id)
        .populate("buyer", "username fullName email phone")
        .populate("seller", "username fullName email sellerProfile.shopName sellerProfile.acceptedPaymentMethods")
        .populate("items.product", "title images");

      createdOrders.push(populated);

      await notifyUser({
        recipient: bucket.sellerId,
        sender: userId,
        type: "order",
        title: "New Order Received",
        message: `New order #${order.orderNumber} (${total} ETB) received.`,
        data: { orderId: order._id, total },
      });

      emitToUser(bucket.sellerId, "new-order", populated);
    }

    const grandTotal = createdOrders.reduce((s, o) => s + o.total, 0);

    res.status(201).json({
      success: true,
      message:
        createdOrders.length > 1
          ? `Checkout split into ${createdOrders.length} per-seller sub-orders`
          : "Order created successfully",
      parentOrderNumber,
      grandTotal,
      grandTotalConverted: convertEtbPrices(grandTotal, rates),
      data: createdOrders.length === 1 ? createdOrders[0] : createdOrders,
      orders: createdOrders,
    });
  } catch (error) {
    logger.error("Create order error:", error);
    next(error);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      status,
      role = "buyer",
      limit = 20,
      page = 1,
      sort = "-createdAt",
    } = req.query;

    const query = {};
    if (role === "buyer") {
      query.buyer = userId;
    } else if (role === "seller") {
      query.seller = userId;
    } else {
      query.$or = [{ buyer: userId }, { seller: userId }];
    }

    if (status) query.status = status;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate("buyer", "username fullName avatar phone")
        .populate("seller", "username fullName avatar sellerProfile.shopName")
        .populate("items.product", "title images")
        .sort(sort)
        .limit(parseInt(limit, 10))
        .skip(skip),
      Order.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: orders,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    logger.error("Get orders error:", error);
    next(error);
  }
};

export const getOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const order = await Order.findById(id)
      .populate("buyer", "username fullName email phone addresses")
      .populate("seller", "username fullName email phone sellerProfile.shopName sellerProfile.acceptedPaymentMethods")
      .populate("items.product", "title description images");

    if (!order) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    if (
      order.buyer._id.toString() !== userId &&
      order.seller._id.toString() !== userId &&
      !req.user.isAdmin
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to view this order",
      });
    }

    res.json({ success: true, data: order });
  } catch (error) {
    logger.error("Get order error:", error);
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, trackingNumber, trackingCompany, note } = req.body;
    const userId = req.user.id;

    const order = await Order.findById(id)
      .populate("buyer", "username fullName email")
      .populate("seller", "username fullName email");

    if (!order) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    if (order.seller._id.toString() !== userId && !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to update this order",
      });
    }

    const validTransitions = {
      pending: ["paid", "confirmed", "processing", "cancelled"],
      paid: ["confirmed", "processing", "shipped", "cancelled", "refunded"],
      confirmed: ["processing", "shipped", "delivered", "cancelled", "refunded"],
      processing: ["shipped", "delivered", "cancelled", "refunded"],
      shipped: ["delivered", "completed", "cancelled", "refunded"],
      delivered: ["completed", "refunded"],
      completed: ["refunded"],
      cancelled: [],
      refunded: [],
    };

    if (
      !req.user.isAdmin &&
      !validTransitions[order.status]?.includes(status) &&
      order.status !== status
    ) {
      return res.status(400).json({
        success: false,
        error: `Cannot transition from ${order.status} to ${status}`,
      });
    }

    order.status = status;
    order.history.push({
      status,
      actor: userId,
      note: note || `Status updated to ${status}`,
    });

    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (trackingCompany) order.trackingCompany = trackingCompany;

    if (status === "shipped") {
      order.estimatedDelivery = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }

    if (status === "delivered") {
      order.deliveredAt = new Date();
      const autoDays = Number((await getSetting("autoCompleteOrderDays")) || 7);
      order.autoCompleteAt = new Date(Date.now() + autoDays * 24 * 60 * 60 * 1000);
    }

    if (status === "completed") {
      order.completedAt = new Date();
      await recordSellerFee({
        sellerId: order.seller._id,
        refType: "order",
        refId: order._id,
        refNumber: order.orderNumber,
        baseAmount: order.subtotal,
        explicitRate: order.feeRate,
      });
      await User.findByIdAndUpdate(order.seller._id, {
        $inc: { "sellerProfile.totalSales": 1 },
      });
    }

    if (status === "cancelled" && !order.cancelledAt) {
      order.cancelledAt = new Date();
      for (const item of order.items) {
        if (item.variantId) {
          const prod = await Product.findById(item.product);
          const v = prod?.variants?.id(item.variantId);
          if (v) {
            v.stock += item.quantity;
            await prod.save();
          }
        } else {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { quantity: item.quantity },
          });
        }
      }
    }

    await order.save();

    await notifyUser({
      recipient: order.buyer._id,
      sender: userId,
      type: "order",
      title: "Order Status Updated",
      message: `Order #${order.orderNumber} is now ${status}.`,
      data: { orderId: order._id, status },
    });

    emitToUser(order.buyer._id, "order-updated", order);

    res.json({
      success: true,
      message: "Order status updated",
      data: order,
    });
  } catch (error) {
    logger.error("Update order status error:", error);
    next(error);
  }
};

/**
 * PUT /api/v1/orders/:id/confirm-delivery (FR-16)
 */
export const confirmOrderDelivery = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }
    if (order.buyer.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }
    if (!["shipped", "delivered"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: "Order must be shipped or delivered before confirming delivery",
      });
    }

    order.buyerConfirmedAt = new Date();
    order.deliveredAt = order.deliveredAt || new Date();
    order.completedAt = new Date();
    order.status = "completed";
    order.history.push({
      status: "completed",
      actor: req.user.id,
      note: "Buyer confirmed delivery",
    });
    await order.save();

    await recordSellerFee({
      sellerId: order.seller,
      refType: "order",
      refId: order._id,
      refNumber: order.orderNumber,
      baseAmount: order.subtotal,
      explicitRate: order.feeRate,
    });

    await User.findByIdAndUpdate(order.seller, {
      $inc: { "sellerProfile.totalSales": 1 },
    });

    await notifyUser({
      recipient: order.seller,
      sender: req.user.id,
      type: "order",
      title: "Order Completed",
      message: `Buyer confirmed delivery for order #${order.orderNumber}.`,
      data: { orderId: order._id },
    });

    res.json({
      success: true,
      message: "Delivery confirmed and order completed",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/orders/:id/return-request (FR-17)
 */
export const requestOrderReturn = async (req, res, next) => {
  try {
    const { reason, evidence = [] } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }
    if (order.buyer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }
    if (!["delivered", "completed"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: "Returns can only be requested for delivered or completed orders",
      });
    }

    order.returnRequest = {
      status: "requested",
      reason: reason || "Return requested by buyer",
      evidence,
      requestedAt: new Date(),
    };
    order.history.push({
      status: order.status,
      actor: req.user.id,
      note: `Return requested: ${order.returnRequest.reason}`,
    });
    await order.save();

    await notifyUser({
      recipient: order.seller,
      sender: req.user.id,
      type: "order",
      title: "Return Requested",
      message: `Buyer requested a return on order #${order.orderNumber}.`,
      data: { orderId: order._id },
    });

    res.json({
      success: true,
      message: "Return request submitted",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user.id;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    if (
      order.buyer.toString() !== userId &&
      order.seller.toString() !== userId &&
      !req.user.isAdmin
    ) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to cancel this order",
      });
    }

    if (!["pending", "paid", "confirmed", "processing"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        error: "Order cannot be cancelled at this stage",
      });
    }

    for (const item of order.items) {
      if (item.variantId) {
        const prod = await Product.findById(item.product);
        const v = prod?.variants?.id(item.variantId);
        if (v) {
          v.stock += item.quantity;
          await prod.save();
        }
      } else {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { quantity: item.quantity },
        });
      }
    }

    order.status = "cancelled";
    order.cancelledAt = new Date();
    order.cancellationReason = reason || "Cancelled by user";
    order.history.push({
      status: "cancelled",
      actor: userId,
      note: `Order cancelled: ${order.cancellationReason}`,
    });
    await order.save();

    await notifyUser({
      recipient: order.seller.toString() === userId ? order.buyer : order.seller,
      sender: userId,
      type: "order",
      title: "Order Cancelled",
      message: `Order #${order.orderNumber} has been cancelled.`,
      data: { orderId: order._id },
    });

    res.json({
      success: true,
      message: "Order cancelled successfully",
      data: order,
    });
  } catch (error) {
    logger.error("Cancel order error:", error);
    next(error);
  }
};

export const getOrderStats = async (req, res, next) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user.id);

    const [buyerStats, sellerStats] = await Promise.all([
      Order.aggregate([
        { $match: { buyer: userObjectId } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: "$total" },
            averageOrderValue: { $avg: "$total" },
          },
        },
      ]),
      Order.aggregate([
        { $match: { seller: userObjectId } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            revenue: { $sum: "$total" },
          },
        },
      ]),
    ]);

    const statusCounts = sellerStats.reduce((acc, curr) => {
      acc[curr._id] = { count: curr.count, revenue: curr.revenue };
      return acc;
    }, {});

    const totalRevenue = sellerStats.reduce((sum, curr) => sum + curr.revenue, 0);
    const totalOrders = sellerStats.reduce((sum, curr) => sum + curr.count, 0);

    res.json({
      success: true,
      data: {
        buyer: buyerStats[0] || { totalOrders: 0, totalSpent: 0, averageOrderValue: 0 },
        seller: { totalOrders, totalRevenue, statusCounts },
      },
    });
  } catch (error) {
    logger.error("Get order stats error:", error);
    next(error);
  }
};
