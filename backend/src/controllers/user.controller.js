import User from "../models/User.js";
import Product from "../models/Product.js";
import { uploadToCloudinary } from "../config/cloudinary.js";
import logger from "../utils/logger.js";
import Notification from "../models/Notification.js";
import mongoose from "mongoose";

export const getProfile = async (req, res, next) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({ username })
      .select(
        "-password -emailVerificationToken -resetPasswordToken -resetPasswordExpire -phoneOtpHash -phoneOtpExpire",
      )
      .populate("followers", "username fullName avatar")
      .populate("following", "username fullName avatar");

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    let isFollowing = false;
    if (req.user) {
      const currentUser = await User.findById(req.user.id);
      isFollowing = currentUser?.following?.includes(user._id) || false;
    }

    res.json({
      success: true,
      data: {
        ...user.toObject(),
        isFollowing,
      },
    });
  } catch (error) {
    logger.error("Get profile error:", error);
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      "fullName",
      "bio",
      "language",
      "preferredCurrency",
      "calendarPreference",
      "preferences",
      "addresses",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    res.json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    logger.error("Update profile error:", error);
    next(error);
  }
};

export const updateAddresses = async (req, res, next) => {
  try {
    const { addresses } = req.body;
    if (!Array.isArray(addresses)) {
      return res.status(400).json({
        success: false,
        error: "addresses must be an array",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { addresses },
      { new: true, runValidators: true },
    ).select("addresses");

    res.json({
      success: true,
      message: "Addresses updated",
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};

export const addAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    if (req.body.isDefault) {
      for (const addr of user.addresses) {
        addr.isDefault = false;
      }
    }

    user.addresses.push(req.body);
    await user.save();

    res.status(201).json({
      success: true,
      message: "Address added",
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};

export const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .select("wishlist savedProducts")
      .populate({
        path: "wishlist.product",
        select: "title titleAm price discountPrice rentalTerms images mode condition isActive quantity",
      })
      .populate({
        path: "savedProducts",
        select: "title titleAm price discountPrice rentalTerms images mode condition isActive quantity",
      });

    res.json({
      success: true,
      data: {
        wishlist: user?.wishlist || [],
        savedProducts: user?.savedProducts || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

export const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { notifyWhenAvailable = false } = req.body || {};

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    const user = await User.findById(req.user.id);
    const existing = user.wishlist.find(
      (item) => item.product.toString() === productId,
    );

    if (existing) {
      existing.notifyWhenAvailable = Boolean(notifyWhenAvailable);
    } else {
      user.wishlist.push({
        product: productId,
        notifyWhenAvailable: Boolean(notifyWhenAvailable),
      });
    }

    if (!user.savedProducts.some((id) => id.toString() === productId)) {
      user.savedProducts.push(productId);
    }

    await user.save();

    res.status(201).json({
      success: true,
      message: notifyWhenAvailable
        ? "Added to wishlist with availability notifications enabled"
        : "Added to wishlist",
      data: user.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

export const removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    await User.findByIdAndUpdate(req.user.id, {
      $pull: {
        wishlist: { product: productId },
        savedProducts: productId,
      },
    });

    res.json({
      success: true,
      message: "Removed from wishlist",
    });
  } catch (error) {
    next(error);
  }
};

export const blockUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (userId === req.user.id) {
      return res.status(400).json({ success: false, error: "Cannot block yourself" });
    }
    await User.findByIdAndUpdate(req.user.id, {
      $addToSet: { blockedUsers: userId },
    });
    res.json({ success: true, message: "User blocked" });
  } catch (error) {
    next(error);
  }
};

export const unblockUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { blockedUsers: userId },
    });
    res.json({ success: true, message: "User unblocked" });
  } catch (error) {
    next(error);
  }
};

export const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Please upload an image",
      });
    }

    const result = await uploadToCloudinary(req.file.buffer, {
      folder: "avatars",
      width: 500,
      height: 500,
      crop: "fill",
    });

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatar: result.secure_url },
      { new: true },
    ).select("-password");

    res.json({
      success: true,
      message: "Avatar updated successfully",
      data: { avatar: user.avatar },
    });
  } catch (error) {
    logger.error("Update avatar error:", error);
    next(error);
  }
};

export const followUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    if (userId === currentUserId) {
      return res.status(400).json({
        success: false,
        error: "You cannot follow yourself",
      });
    }

    const userToFollow = await User.findById(userId);
    if (!userToFollow) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    const currentUser = await User.findById(currentUserId);
    if (currentUser.following.includes(userId)) {
      return res.status(400).json({
        success: false,
        error: "Already following this user",
      });
    }

    await User.findByIdAndUpdate(currentUserId, {
      $push: { following: userId },
    });
    await User.findByIdAndUpdate(userId, {
      $push: { followers: currentUserId },
    });

    await Notification.create({
      recipient: userId,
      sender: currentUserId,
      type: "follow",
      title: "New Follower",
      message: `${currentUser.fullName} started following you`,
    });

    res.json({
      success: true,
      message: "User followed successfully",
    });
  } catch (error) {
    logger.error("Follow user error:", error);
    next(error);
  }
};

export const unfollowUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    if (userId === currentUserId) {
      return res.status(400).json({
        success: false,
        error: "You cannot unfollow yourself",
      });
    }

    const currentUser = await User.findById(currentUserId);
    if (!currentUser.following.includes(userId)) {
      return res.status(400).json({
        success: false,
        error: "Not following this user",
      });
    }

    await User.findByIdAndUpdate(currentUserId, {
      $pull: { following: userId },
    });
    await User.findByIdAndUpdate(userId, {
      $pull: { followers: currentUserId },
    });

    res.json({
      success: true,
      message: "User unfollowed successfully",
    });
  } catch (error) {
    logger.error("Unfollow user error:", error);
    next(error);
  }
};

export const searchUsers = async (req, res, next) => {
  try {
    const { query, limit = 20, page = 1 } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        success: false,
        error: "Search query must be at least 2 characters",
      });
    }

    const skip = (page - 1) * limit;
    const filter = {
      $or: [
        { username: { $regex: query, $options: "i" } },
        { fullName: { $regex: query, $options: "i" } },
        { "sellerProfile.storeName": { $regex: query, $options: "i" } },
        { "sellerProfile.shopName": { $regex: query, $options: "i" } },
      ],
      isActive: true,
    };

    const users = await User.find(filter)
      .select("username fullName avatar isSeller sellerProfile isVerified followers")
      .limit(parseInt(limit, 10))
      .skip(skip)
      .sort({ followers: -1 });

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error("Search users error:", error);
    next(error);
  }
};

export const getSuggestions = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user.id).select("following");

    const suggestions = await User.aggregate([
      {
        $match: {
          $and: [
            { _id: { $ne: new mongoose.Types.ObjectId(req.user.id) } },
            { _id: { $nin: currentUser?.following || [] } },
          ],
          isActive: true,
        },
      },
      {
        $addFields: {
          score: {
            $add: [
              { $multiply: [{ $size: { $ifNull: ["$followers", []] } }, 0.5] },
              { $cond: [{ $eq: ["$isVerified", true] }, 10, 0] },
            ],
          },
        },
      },
      { $sort: { score: -1 } },
      { $limit: 10 },
      {
        $project: {
          username: 1,
          fullName: 1,
          avatar: 1,
          isVerified: 1,
          isSeller: 1,
          followers: { $size: { $ifNull: ["$followers", []] } },
        },
      },
    ]);

    res.json({
      success: true,
      data: suggestions,
    });
  } catch (error) {
    logger.error("Get suggestions error:", error);
    next(error);
  }
};
