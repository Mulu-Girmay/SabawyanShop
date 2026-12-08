import CartItem from "../models/CartItem.js";
import Product from "../models/Product.js";
import { attachCurrencyConversions, convertEtbPrices } from "../utils/currency.js";
import { getSetting } from "../services/settings.service.js";
import logger from "../utils/logger.js";

export const getCart = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const items = await CartItem.find({ user: userId })
      .populate(
        "product",
        "title titleAm price discountPrice images quantity mode variants isActive moderationStatus seller deliveryOptions acceptedPaymentMethods",
      )
      .sort({ createdAt: -1 });

    const activeItems = items.filter(
      (item) =>
        item.product?.isActive &&
        item.product?.moderationStatus === "approved" &&
        ["sale", "both"].includes(item.product?.mode || "sale"),
    );

    const rates = await getSetting("exchangeRates");

    // Group items by seller for multi-seller checkout clarity (FR-12)
    const sellerMap = new Map();
    let subtotal = 0;

    for (const item of activeItems) {
      const prod = item.product;
      let unitPrice = prod.discountPrice || prod.price;
      if (item.variantId && Array.isArray(prod.variants)) {
        const variant = prod.variants.id(item.variantId);
        if (variant?.salePrice !== undefined) unitPrice = variant.salePrice;
      }

      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      const sellerId = prod.seller.toString();
      if (!sellerMap.has(sellerId)) {
        sellerMap.set(sellerId, {
          sellerId,
          items: [],
          subtotal: 0,
        });
      }
      const group = sellerMap.get(sellerId);
      group.items.push({
        _id: item._id,
        product: attachCurrencyConversions(prod, rates),
        variantId: item.variantId,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      });
      group.subtotal += lineTotal;
    }

    const sellerGroups = Array.from(sellerMap.values()).map((g) => ({
      ...g,
      subtotalConverted: convertEtbPrices(g.subtotal, rates),
    }));

    const itemCount = activeItems.reduce((sum, i) => sum + i.quantity, 0);

    res.json({
      success: true,
      data: {
        items: activeItems,
        sellerGroups,
        summary: {
          itemCount,
          sellerCount: sellerGroups.length,
          subtotal,
          subtotalConverted: convertEtbPrices(subtotal, rates),
          currency: "ETB",
        },
      },
    });
  } catch (error) {
    logger.error("Get cart error:", error);
    next(error);
  }
};

export const addToCart = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { productId, variantId = null, quantity = 1 } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, error: "productId is required" });
    }
    if (quantity < 1) {
      return res.status(400).json({ success: false, error: "Quantity must be at least 1" });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, error: "Listing not found or inactive" });
    }

    // FR-11: Sale items only
    if (!["sale", "both"].includes(product.mode || "sale")) {
      return res.status(400).json({
        success: false,
        error: "Rent-only listings cannot be added to cart; use the rental booking flow",
      });
    }

    let availableStock = product.quantity;
    if (variantId) {
      const variant = product.variants?.id(variantId);
      if (!variant) {
        return res.status(404).json({ success: false, error: "Variant not found" });
      }
      availableStock = variant.stock;
    }

    if (availableStock < quantity) {
      return res.status(400).json({
        success: false,
        error: `Only ${availableStock} units available in stock`,
      });
    }

    const existing = await CartItem.findOne({
      user: userId,
      product: productId,
      variantId: variantId || null,
    });

    let cartItem;
    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > availableStock) {
        return res.status(400).json({
          success: false,
          error: `Cannot add ${quantity} more — only ${availableStock - existing.quantity} additional units available`,
        });
      }
      existing.quantity = newQty;
      cartItem = await existing.save();
    } else {
      cartItem = await CartItem.create({
        user: userId,
        product: productId,
        variantId: variantId || null,
        quantity,
      });
    }

    const populated = await cartItem.populate(
      "product",
      "title price discountPrice images quantity mode isActive seller",
    );

    res.status(201).json({
      success: true,
      message: "Added to cart",
      data: populated,
    });
  } catch (error) {
    logger.error("Add to cart error:", error);
    next(error);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { productId } = req.params;
    const { quantity, variantId = null } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ success: false, error: "Quantity must be at least 1" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    let availableStock = product.quantity;
    if (variantId) {
      const variant = product.variants?.id(variantId);
      if (variant) availableStock = variant.stock;
    }

    if (availableStock < quantity) {
      return res.status(400).json({
        success: false,
        error: `Only ${availableStock} units available in stock`,
      });
    }

    const cartItem = await CartItem.findOneAndUpdate(
      { user: userId, product: productId, ...(variantId && { variantId }) },
      { quantity },
      { new: true },
    ).populate("product", "title price discountPrice images quantity mode isActive seller");

    if (!cartItem) {
      return res.status(404).json({ success: false, error: "Cart item not found" });
    }

    res.json({
      success: true,
      message: "Cart updated",
      data: cartItem,
    });
  } catch (error) {
    logger.error("Update cart item error:", error);
    next(error);
  }
};

export const removeFromCart = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { productId } = req.params;
    const { variantId } = req.query;

    const filter = { user: userId, product: productId };
    if (variantId) filter.variantId = variantId;

    const deleted = await CartItem.findOneAndDelete(filter);
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Cart item not found" });
    }

    res.json({ success: true, message: "Item removed from cart" });
  } catch (error) {
    logger.error("Remove from cart error:", error);
    next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    await CartItem.deleteMany({ user: req.user.id });
    res.json({ success: true, message: "Cart cleared" });
  } catch (error) {
    logger.error("Clear cart error:", error);
    next(error);
  }
};
