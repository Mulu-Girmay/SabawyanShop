import Review from "../models/Review.js";
import Order from "../models/Order.js";
import Booking from "../models/Booking.js";
import CustomRequest from "../models/CustomRequest.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { notifyUser } from "../services/notification.service.js";

/**
 * POST /api/v1/reviews (FR-53, FR-54, FR-55, FR-83)
 */
export const createReview = async (req, res, next) => {
  try {
    const {
      targetType,
      targetId,
      refType,
      refId,
      ratings,
      text = "",
      photos = [],
      designerMention = "",
      tailorMention = "",
    } = req.body;

    if (!targetType || !targetId || !refType || !refId || !ratings?.overall) {
      return res.status(400).json({
        success: false,
        error: "targetType, targetId, refType, refId, and ratings.overall are required",
      });
    }

    const userId = req.user.id;
    let verified = false;

    if (refType === "order") {
      const order = await Order.findById(refId);
      if (
        order &&
        order.buyer.toString() === userId &&
        ["delivered", "completed"].includes(order.status)
      ) {
        verified = true;
      }
    } else if (refType === "booking") {
      const booking = await Booking.findById(refId);
      if (booking && booking.status === "completed") {
        if (targetType === "renter" && booking.seller.toString() === userId) {
          verified = true;
        } else if (targetType !== "renter" && booking.renter.toString() === userId) {
          verified = true;
        }
      }
    } else if (refType === "custom_request") {
      const cr = await CustomRequest.findById(refId);
      if (cr && cr.buyer.toString() === userId && cr.status === "completed") {
        verified = true;
      }
    }

    if (!verified) {
      return res.status(403).json({
        success: false,
        error: "Only users with a completed order, rental, or custom order can submit a verified review (FR-53)",
      });
    }

    const review = await Review.create({
      author: userId,
      targetType,
      targetId,
      refType,
      refId,
      ratings,
      text,
      photos,
      designerMention,
      tailorMention,
      verified: true,
    });

    // Update target aggregate ratings
    if (targetType === "listing") {
      const agg = await Review.aggregate([
        { $match: { targetType: "listing", targetId: review.targetId, isRemoved: false } },
        {
          $group: {
            _id: null,
            avg: { $avg: "$ratings.overall" },
            condAvg: { $avg: "$ratings.conditionAccuracy" },
            count: { $sum: 1 },
          },
        },
      ]);
      if (agg[0]) {
        await Product.findByIdAndUpdate(targetId, {
          rating: Math.round(agg[0].avg * 10) / 10,
          reviewsCount: agg[0].count,
          ...(agg[0].condAvg && { conditionRatingAvg: Math.round(agg[0].condAvg * 10) / 10 }),
        });
      }
    } else if (targetType === "seller") {
      const agg = await Review.aggregate([
        { $match: { targetType: "seller", targetId: review.targetId, isRemoved: false } },
        { $group: { _id: null, avg: { $avg: "$ratings.overall" }, count: { $sum: 1 } } },
      ]);
      if (agg[0]) {
        const avg = Math.round(agg[0].avg * 10) / 10;
        const flagged = agg[0].count >= 3 && avg < 3.0; // BR-8
        await User.findByIdAndUpdate(targetId, {
          "sellerProfile.rating": avg,
          "sellerProfile.ratingAvg": avg,
          "sellerProfile.ratingCount": agg[0].count,
          ...(flagged && { "sellerProfile.flaggedForReview": true }),
        });
      }
    } else if (targetType === "renter") {
      const agg = await Review.aggregate([
        { $match: { targetType: "renter", targetId: review.targetId, isRemoved: false } },
        {
          $group: {
            _id: null,
            avg: { $avg: { $ifNull: ["$ratings.reliability", "$ratings.overall"] } },
            count: { $sum: 1 },
          },
        },
      ]);
      if (agg[0]) {
        await User.findByIdAndUpdate(targetId, {
          "renterReliability.ratingAvg": Math.round(agg[0].avg * 10) / 10,
          "renterReliability.ratingCount": agg[0].count,
        });
      }
    }

    res.status(201).json({ success: true, data: review });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: "You have already submitted a review for this transaction",
      });
    }
    next(error);
  }
};

export const getReviewsForTarget = async (req, res, next) => {
  try {
    const { targetType, targetId } = req.params;
    if (targetType === "renter" && !req.user?.isSeller && !req.user?.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "Renter reliability ratings are visible to sellers and admins only (FR-55)",
      });
    }

    const reviews = await Review.find({
      targetType,
      targetId,
      isRemoved: false,
    })
      .populate("author", "username fullName avatar")
      .sort("-createdAt");

    res.json({ success: true, data: reviews });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/reviews/:id/reply (FR-36)
 */
export const replyToReview = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, error: "Reply text is required" });
    }
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, error: "Review not found" });
    }

    let isTargetSeller = review.targetType === "seller" && review.targetId.toString() === req.user.id;
    if (review.targetType === "listing") {
      const prod = await Product.findById(review.targetId).select("seller");
      isTargetSeller = prod?.seller?.toString() === req.user.id;
    }

    if (!isTargetSeller && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only the reviewed seller can reply" });
    }

    review.sellerReply = { text, repliedAt: new Date() };
    await review.save();

    await notifyUser({
      recipient: review.author,
      sender: req.user.id,
      type: "review",
      title: "Seller Replied to Your Review",
      message: text.slice(0, 120),
      data: { reviewId: review._id },
    });

    res.json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};
