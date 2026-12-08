import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,10})+$/,
        "Please enter a valid email",
      ],
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      match: [
        /^[a-zA-Z0-9_]+$/,
        "Username can only contain letters, numbers and underscore",
      ],
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    bio: {
      type: String,
      maxlength: 500,
      default: "",
    },
    avatar: {
      type: String,
      default:
        "https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg",
    },
    coverPhoto: {
      type: String,
      default: "",
    },
    roles: {
      type: [String],
      enum: ["user", "seller", "admin", "super_admin", "staff_admin"],
      default: ["user"],
    },
    status: {
      type: String,
      enum: ["active", "suspended", "deleted"],
      default: "active",
    },
    suspensionReason: { type: String },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isSeller: {
      type: Boolean,
      default: false,
    },
    isAdmin: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastActive: {
      type: Date,
      default: Date.now,
    },
    language: {
      type: String,
      enum: ["en", "am", "om", "ti"],
      default: "en",
    },
    preferredCurrency: {
      type: String,
      enum: ["ETB", "USD", "EUR", "GBP"],
      default: "ETB",
    },
    calendarPreference: {
      type: String,
      enum: ["gregorian", "ethiopian", "both"],
      default: "both",
    },
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    blockedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    sellerProfile: {
      shopName: String,
      storeName: String,
      storeDescription: String,
      description: String,
      storeLogo: String,
      storeBanner: String,
      applicantType: {
        type: String,
        enum: ["individual", "business"],
        default: "individual",
      },
      // Sensitive ID fields stored encrypted and excluded from public projections
      idDocs: {
        faydaIdEncrypted: { type: String, select: false },
        nationalIdEncrypted: { type: String, select: false },
        tradeLicenseNumber: { type: String, select: false },
        documentUrls: { type: [String], select: false },
      },
      acceptedPaymentMethods: [
        {
          method: {
            type: String,
            enum: ["cash", "bank_transfer", "telebirr", "remittance", "other"],
          },
          accountName: String,
          accountNumber: String,
          bankName: String,
          instructions: String,
        },
      ],
      samplePhotos: [String],
      cultures: [String],
      specialty: String,
      rating: { type: Number, default: 0 },
      ratingAvg: { type: Number, default: 0 },
      ratingCount: { type: Number, default: 0 },
      totalSales: { type: Number, default: 0 },
      totalRentals: { type: Number, default: 0 },
      disputeCount: { type: Number, default: 0 },
      flaggedForReview: { type: Boolean, default: false },
      responseTime: String,
      isActive: { type: Boolean, default: true },
      verificationStatus: {
        type: String,
        enum: ["pending", "more_info_requested", "approved", "rejected", "suspended"],
        default: "pending",
      },
      rejectionReason: String,
      infoRequestNote: String,
      verifiedBadge: { type: Boolean, default: false },
      autoApproveListings: { type: Boolean, default: false },
      feeOverride: { type: Number, min: 0, max: 1 },
      vacationMode: {
        enabled: { type: Boolean, default: false },
        message: String,
        startDate: Date,
        endDate: Date,
      },
      defaultDeliveryAreas: [
        {
          area: String,
          fee: { type: Number, default: 0 },
          estimatedDays: { type: Number, default: 3 },
          isInternational: { type: Boolean, default: false },
        },
      ],
      quickReplies: [
        {
          title: String,
          text: String,
        },
      ],
      documents: [String],
    },
    renterReliability: {
      ratingAvg: { type: Number, default: 5 },
      ratingCount: { type: Number, default: 0 },
      unpaidBalance: { type: Number, default: 0 },
      isFlagged: { type: Boolean, default: false },
    },
    adminSecurity: {
      adminTier: {
        type: String,
        enum: ["super_admin", "staff_admin"],
      },
      twoFactorEnabled: { type: Boolean, default: false },
      twoFactorCodeHash: { type: String, select: false },
      twoFactorExpire: { type: Date, select: false },
    },
    preferences: {
      notifications: {
        email: { type: Boolean, default: true },
        push: { type: Boolean, default: true },
        inApp: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        telegram: { type: Boolean, default: false },
        digestEnabled: { type: Boolean, default: true },
        quietHours: {
          enabled: { type: Boolean, default: false },
          start: { type: String, default: "22:00" },
          end: { type: String, default: "07:00" },
        },
      },
      privacy: {
        profileVisibility: {
          type: String,
          enum: ["public", "followers", "private"],
          default: "public",
        },
        showEmail: { type: Boolean, default: false },
      },
    },
    savedProducts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    wishlist: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        notifyWhenAvailable: { type: Boolean, default: false },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    addresses: [
      {
        type: {
          type: String,
          enum: ["home", "work", "other"],
          default: "home",
        },
        name: String,
        address: String,
        subCity: String,
        city: String,
        region: String,
        state: String,
        country: { type: String, default: "Ethiopia" },
        postalCode: String,
        landmark: String,
        mapPin: {
          lat: Number,
          lng: Number,
        },
        phone: String,
        isDefault: { type: Boolean, default: false },
      },
    ],
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    emailVerificationToken: String,
    emailVerified: {
      type: Boolean,
      default: false,
    },
    phoneOtpHash: { type: String, select: false },
    phoneOtpExpire: { type: Date, select: false },
    phoneVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ email: 1 });
userSchema.index({ phone: 1 });
userSchema.index({ username: 1 });
userSchema.index({ "sellerProfile.storeName": "text", "sellerProfile.shopName": "text" });
userSchema.index({ fullName: "text" });

userSchema.pre("save", async function () {
  // Keep roles and boolean flags synchronized
  const roleSet = new Set(this.roles || ["user"]);
  if (this.isSeller) roleSet.add("seller");
  if (this.isAdmin) roleSet.add("admin");
  if (this.adminSecurity?.adminTier) roleSet.add(this.adminSecurity.adminTier);
  this.roles = Array.from(roleSet);
  this.isSeller = roleSet.has("seller") || this.isSeller;
  this.isAdmin =
    roleSet.has("admin") ||
    roleSet.has("super_admin") ||
    roleSet.has("staff_admin") ||
    this.isAdmin;

  if (this.sellerProfile?.shopName && !this.sellerProfile.storeName) {
    this.sellerProfile.storeName = this.sellerProfile.shopName;
  } else if (this.sellerProfile?.storeName && !this.sellerProfile.shopName) {
    this.sellerProfile.shopName = this.sellerProfile.storeName;
  }

  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.virtual("followersCount").get(function () {
  return (this.followers || []).length;
});

userSchema.virtual("followingCount").get(function () {
  return (this.following || []).length;
});

userSchema.set("toJSON", { virtuals: true });
userSchema.set("toObject", { virtuals: true });

const User = mongoose.model("User", userSchema);

export default User;
