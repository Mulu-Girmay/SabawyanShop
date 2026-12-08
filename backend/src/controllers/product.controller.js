import Product from "../models/Product.js";
import Category from "../models/Category.js";
import User from "../models/User.js";
import AvailabilityBlock from "../models/AvailabilityBlock.js";
import Booking from "../models/Booking.js";
import { uploadToCloudinary } from "../config/cloudinary.js";
import { validateProduct } from "../utils/validators.js";
import { expandCulturalSearchTerms } from "../utils/search.js";
import { attachCurrencyConversions } from "../utils/currency.js";
import { getSetting } from "../services/settings.service.js";
import logger from "../utils/logger.js";

const getBlockedDatesForListing = async (listingId, variantId = null, from = null, to = null) => {
  const blockFilter = { listing: listingId };
  if (variantId) {
    blockFilter.$or = [{ variantId }, { variantId: null }];
  }
  if (from && to) {
    blockFilter.startDate = { $lte: new Date(to) };
    blockFilter.endDate = { $gte: new Date(from) };
  }

  const blocks = await AvailabilityBlock.find(blockFilter).sort({ startDate: 1 }).lean();

  const bookingFilter = {
    listing: listingId,
    status: { $in: ["requested", "approved", "paid", "handed_over", "active", "return_due"] },
  };
  if (variantId) bookingFilter.variantId = variantId;
  if (from && to) {
    bookingFilter.startDate = { $lte: new Date(to) };
    bookingFilter.endDate = { $gte: new Date(from) };
  }

  const activeBookings = await Booking.find(bookingFilter)
    .select("startDate endDate status variantId")
    .lean();

  return { blocks, activeBookings };
};

export const createProduct = async (req, res, next) => {
  try {
    const { error } = validateProduct(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
      });
    }

    const seller = await User.findById(req.user.id);
    if (!seller) {
      return res.status(404).json({ success: false, error: "Seller not found" });
    }

    const productData = {
      ...req.body,
      seller: req.user.id,
    };

    if (
      productData.discountPrice &&
      Number(productData.discountPrice) >= Number(productData.price)
    ) {
      return res.status(400).json({
        success: false,
        error: "Discount price must be less than original price",
      });
    }

    // Check category restricted status (Section 3.3 & BR-7)
    let categoryRestricted = false;
    if (productData.categoryId) {
      const cat = await Category.findById(productData.categoryId).lean();
      if (cat) {
        categoryRestricted = Boolean(cat.restricted);
        if (!productData.category) productData.category = cat.name?.en || "Other";
      }
    }

    const isRestricted = Boolean(productData.restricted || categoryRestricted);
    productData.restricted = isRestricted;

    // Antiques/manuscripts (age >= 50 yrs or restricted) flag export caution
    if (productData.itemAgeYears >= 50 || isRestricted) {
      if (productData.deliveryOptions?.internationalShipping?.enabled && isRestricted) {
        productData.deliveryOptions.internationalShipping.blockedByAdmin = true;
      }
    }

    // FR-32 & BR-7: pending_review unless trusted seller (and NOT restricted) or admin
    if (req.user.isAdmin) {
      productData.moderationStatus = "approved";
    } else if (seller.sellerProfile?.autoApproveListings && !isRestricted) {
      productData.moderationStatus = "approved";
    } else {
      productData.moderationStatus = "pending_review";
    }

    if (
      (productData.mode === "rent" || productData.mode === "both") &&
      (!productData.conditionPhotos || productData.conditionPhotos.length === 0)
    ) {
      productData.conditionPhotos = productData.images || [];
    }

    const product = await Product.create(productData);
    const rates = await getSetting("exchangeRates");

    res.status(201).json({
      success: true,
      message:
        product.moderationStatus === "pending_review"
          ? "Listing created and submitted for admin review"
          : "Listing created successfully",
      data: attachCurrencyConversions(product, rates),
    });
  } catch (error) {
    logger.error("Create product error:", error);
    next(error);
  }
};

export const getProducts = async (req, res, next) => {
  try {
    const {
      category,
      categoryId,
      culture,
      region,
      occasion,
      mode,
      condition,
      size,
      genderAgeGroup,
      handmade,
      minPrice,
      maxPrice,
      rating,
      seller,
      search,
      startDate,
      endDate,
      isFeatured,
      includePending,
      isGroupBuyable,
      limit = 20,
      page = 1,
      sort = "-createdAt",
    } = req.query;

    const query = { isActive: true };

    // Only approved listings are public unless seller is viewing own or admin
    if (includePending === "true" && req.user) {
      if (!req.user.isAdmin) {
        query.seller = req.user.id;
      }
    } else {
      query.moderationStatus = "approved";
    }

    if (category) query.category = category;
    if (categoryId) {
      const childCats = await Category.find({ parentId: categoryId }).select("_id").lean();
      const ids = [categoryId, ...childCats.map((c) => c._id)];
      query.categoryId = { $in: ids };
    }
    if (culture) query.cultures = { $in: [new RegExp(culture, "i")] };
    if (region) query.regions = { $in: [new RegExp(region, "i")] };
    if (occasion) query.occasions = { $in: [new RegExp(occasion, "i")] };
    if (mode && ["sale", "rent", "both"].includes(mode)) {
      query.mode = mode === "sale" ? { $in: ["sale", "both"] } : mode === "rent" ? { $in: ["rent", "both"] } : "both";
    }
    if (condition) query.condition = condition;
    if (genderAgeGroup) query.genderAgeGroup = genderAgeGroup;
    if (handmade !== undefined) query.handmade = handmade === "true";
    if (size) {
      query.$or = [
        { size: new RegExp(`^${size}$`, "i") },
        { "variants.size": new RegExp(`^${size}$`, "i") },
      ];
    }
    if (seller) query.seller = seller;
    if (isFeatured !== undefined) query.isFeatured = isFeatured === "true";
    if (isGroupBuyable !== undefined) query.isGroupBuyable = isGroupBuyable === "true";

    if (minPrice || maxPrice) {
      const priceField = mode === "rent" ? "rentalTerms.dailyRate" : "price";
      query[priceField] = {};
      if (minPrice) query[priceField].$gte = parseFloat(minPrice);
      if (maxPrice) query[priceField].$lte = parseFloat(maxPrice);
    }

    if (rating) query.rating = { $gte: parseFloat(rating) };

    // FR-7: Bilingual & transliteration search
    if (search) {
      const terms = expandCulturalSearchTerms(search);
      const regexList = terms.map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"));
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { title: { $in: regexList } },
          { titleAm: { $in: regexList } },
          { description: { $in: regexList } },
          { cultures: { $in: regexList } },
          { tags: { $in: regexList } },
          { searchKeywords: { $in: regexList } },
        ],
      });
    }

    // User Story 1: filter out listings unavailable on requested rental dates
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
        const [conflictingBookings, conflictingBlocks] = await Promise.all([
          Booking.find({
            status: { $in: ["requested", "approved", "paid", "handed_over", "active", "return_due"] },
            startDate: { $lte: end },
            endDate: { $gte: start },
          }).distinct("listing"),
          AvailabilityBlock.find({
            startDate: { $lte: end },
            endDate: { $gte: start },
          }).distinct("listing"),
        ]);

        const excludedIds = [...conflictingBookings, ...conflictingBlocks];
        if (excludedIds.length > 0) {
          query._id = { $nin: excludedIds };
        }
      }
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [products, total, rates] = await Promise.all([
      Product.find(query)
        .populate(
          "seller",
          "username fullName avatar isVerified sellerProfile.shopName sellerProfile.storeName sellerProfile.ratingAvg sellerProfile.verifiedBadge",
        )
        .populate("categoryId", "name slug restricted")
        .sort(sort)
        .limit(parseInt(limit, 10))
        .skip(skip)
        .lean(),
      Product.countDocuments(query),
      getSetting("exchangeRates"),
    ]);

    const enriched = products.map((p) => attachCurrencyConversions(p, rates));

    res.json({
      success: true,
      data: enriched,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    logger.error("Get products error:", error);
    next(error);
  }
};

export const getProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id)
      .populate(
        "seller",
        "username fullName avatar isVerified sellerProfile.shopName sellerProfile.storeName sellerProfile.ratingAvg sellerProfile.verifiedBadge sellerProfile.acceptedPaymentMethods sellerProfile.vacationMode sellerProfile.defaultDeliveryAreas followers",
      )
      .populate("categoryId", "name slug restricted attributeTemplate");

    if (!product) {
      return res.status(404).json({
        success: false,
        error: "Listing not found",
      });
    }

    product.viewCount += 1;
    await product.save();

    const rates = await getSetting("exchangeRates");

    res.json({
      success: true,
      data: attachCurrencyConversions(product, rates),
    });
  } catch (error) {
    logger.error("Get product error:", error);
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    if (product.seller.toString() !== userId && !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to update this listing",
      });
    }

    // Prevent non-admins from self-approving moderation status
    if (!req.user.isAdmin) {
      delete req.body.moderationStatus;
      delete req.body.isFeatured;
      delete req.body.moderatedBy;
      delete req.body.moderatedAt;
    }

    Object.assign(product, req.body);
    await product.save();

    const rates = await getSetting("exchangeRates");

    res.json({
      success: true,
      message: "Listing updated successfully",
      data: attachCurrencyConversions(product, rates),
    });
  } catch (error) {
    logger.error("Update product error:", error);
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    if (product.seller.toString() !== userId && !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Not authorized to delete this listing",
      });
    }

    product.isActive = false;
    await product.save();

    res.json({
      success: true,
      message: "Listing removed successfully",
    });
  } catch (error) {
    logger.error("Delete product error:", error);
    next(error);
  }
};

export const uploadProductImages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    if (product.seller.toString() !== userId && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Please upload at least one image",
      });
    }

    const results = await Promise.all(
      req.files.map((file) =>
        uploadToCloudinary(file.buffer, {
          folder: "products",
          width: 800,
          height: 800,
          crop: "limit",
        }),
      ),
    );
    const imageUrls = results.map((result) => result.secure_url);

    product.images = [...product.images, ...imageUrls];
    await product.save();

    res.json({
      success: true,
      message: "Images uploaded successfully",
      data: { images: product.images },
    });
  } catch (error) {
    logger.error("Upload product images error:", error);
    next(error);
  }
};

export const getProductsBySeller = async (req, res, next) => {
  try {
    const { sellerId } = req.params;
    const { limit = 20, page = 1 } = req.query;

    const query = {
      seller: sellerId,
      isActive: true,
      moderationStatus: "approved",
    };

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [products, total, rates] = await Promise.all([
      Product.find(query)
        .sort("-createdAt")
        .limit(parseInt(limit, 10))
        .skip(skip)
        .lean(),
      Product.countDocuments(query),
      getSetting("exchangeRates"),
    ]);

    res.json({
      success: true,
      data: products.map((p) => attachCurrencyConversions(p, rates)),
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    logger.error("Get products by seller error:", error);
    next(error);
  }
};

/**
 * GET /api/v1/listings/:id/availability (FR-19)
 */
export const getListingAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { variantId, from, to } = req.query;

    const product = await Product.findById(id).select("title mode rentalTerms variants seller");
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    const { blocks, activeBookings } = await getBlockedDatesForListing(
      id,
      variantId || null,
      from,
      to,
    );

    res.json({
      success: true,
      data: {
        listingId: id,
        mode: product.mode,
        bufferDays: product.rentalTerms?.bufferDays || 0,
        blockedRanges: blocks,
        bookedRanges: activeBookings,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/listings/:id/availability/block (FR-34)
 */
export const blockListingDates = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { ranges, startDate, endDate, variantId = null, reason = "seller_block", note = "" } =
      req.body;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    if (product.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const toInsert = Array.isArray(ranges)
      ? ranges
      : startDate && endDate
        ? [{ startDate, endDate, variantId, reason, note }]
        : [];

    if (toInsert.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Provide startDate and endDate, or ranges[]",
      });
    }

    const created = [];
    for (const r of toInsert) {
      const s = new Date(r.startDate);
      const e = new Date(r.endDate);
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) {
        return res.status(400).json({ success: false, error: "Invalid date range" });
      }
      created.push(
        await AvailabilityBlock.create({
          listing: id,
          variantId: r.variantId || variantId || null,
          startDate: s,
          endDate: e,
          reason: r.reason || reason,
          note: r.note || note,
          createdBy: req.user.id,
        }),
      );
    }

    res.status(201).json({
      success: true,
      message: "Dates blocked successfully",
      data: created,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/listings/:id/availability/block/:blockId
 */
export const unblockListingDates = async (req, res, next) => {
  try {
    const { id, blockId } = req.params;
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }
    if (product.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const block = await AvailabilityBlock.findOne({ _id: blockId, listing: id });
    if (!block) {
      return res.status(404).json({ success: false, error: "Block not found" });
    }
    if (block.bookingId) {
      return res.status(400).json({
        success: false,
        error: "Cannot manually remove a block tied to an active booking",
      });
    }

    await block.deleteOne();
    res.json({ success: true, message: "Availability block removed" });
  } catch (error) {
    next(error);
  }
};
