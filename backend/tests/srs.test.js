import { test, describe, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-key-sabawyanshop";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key-sabawyanshop";
process.env.DISABLE_RATE_LIMIT = "true";

import { app } from "../src/app.js";
import User from "../src/models/User.js";
import Product from "../src/models/Product.js";
import CartItem from "../src/models/CartItem.js";
import Order from "../src/models/Order.js";
import Booking from "../src/models/Booking.js";
import AvailabilityBlock from "../src/models/AvailabilityBlock.js";
import Payment from "../src/models/Payment.js";
import CustomRequest from "../src/models/CustomRequest.js";
import DesignRevision from "../src/models/DesignRevision.js";
import Quote from "../src/models/Quote.js";
import ProductionUpdate from "../src/models/ProductionUpdate.js";
import SellerContact from "../src/models/SellerContact.js";
import FeeLedgerEntry from "../src/models/FeeLedgerEntry.js";
import Dispute from "../src/models/Dispute.js";
import Conversation from "../src/models/Conversation.js";
import Message from "../src/models/Message.js";
import Notification from "../src/models/Notification.js";
import Setting from "../src/models/Setting.js";
import AuditLog from "../src/models/AuditLog.js";

import { convertEtbPrices } from "../src/utils/currency.js";
import { toEthiopianDate } from "../src/utils/ethiopianCalendar.js";
import { expandCulturalSearchTerms } from "../src/utils/search.js";
import { maskContactDetails } from "../src/utils/contactMask.js";
import { encryptSensitive, decryptSensitive } from "../src/utils/encryption.js";
import {
  validateRegistration,
  validateProduct,
  validateOrder,
  validateSellerApplication,
} from "../src/utils/validators.js";
import { SimulatedPaymentProvider } from "../src/services/payments/simulatedPaymentProvider.js";

let server;
let baseUrl;
const stubs = [];

const stubMethod = (obj, method, fn) => {
  const original = obj[method];
  obj[method] = fn;
  stubs.push(() => {
    obj[method] = original;
  });
};

const restoreStubs = () => {
  while (stubs.length > 0) {
    const restore = stubs.pop();
    restore();
  }
};

/**
 * Create a chainable Mongoose-like query result supporting await, .select(), and .lean().
 */
const makeChainable = (resolvedValue) => {
  const promise = Promise.resolve(resolvedValue);
  promise.select = () => makeChainable(resolvedValue);
  promise.lean = () => Promise.resolve(resolvedValue);
  promise.populate = () => makeChainable(resolvedValue);
  promise.session = () => Promise.resolve(resolvedValue);
  return promise;
};

const makeToken = (userId, extra = {}) =>
  jwt.sign({ id: userId.toString(), ...extra }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });

const request = async (method, path, { body, token } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
};

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

afterEach(() => {
  restoreStubs();
});

describe("SRS Cultural Utilities & Security Helpers", () => {
  test("Currency converter computes approximate USD, EUR, GBP from ETB", () => {
    const converted = convertEtbPrices(10000);
    assert.equal(converted.ETB, 10000);
    assert.ok(converted.USD > 0);
    assert.ok(converted.EUR > 0);
    assert.ok(converted.GBP > 0);
  });

  test("Ethiopian calendar converts Gregorian date accurately", () => {
    const ec = toEthiopianDate("2025-09-11T00:00:00Z");
    assert.equal(ec.year, 2018);
    assert.equal(ec.month, 1);
    assert.equal(ec.day, 1);
    assert.equal(ec.monthNameEn, "Meskerem");
    assert.equal(ec.monthNameAm, "መስከረም");
  });

  test("Bilingual search expands English transliteration and Amharic Ge'ez script", () => {
    const fromEn = expandCulturalSearchTerms("habesha kemis");
    assert.ok(fromEn.includes("ሐበሻ ቀሚስ"));
    const fromAm = expandCulturalSearchTerms("ጀበና");
    assert.ok(fromAm.includes("jebena"));
  });

  test("Contact masking redacts phone numbers and email addresses", () => {
    const masked = maskContactDetails("Call me at +251 911 223344 or test@example.com");
    assert.ok(!masked.includes("911"));
    assert.ok(!masked.includes("test@example.com"));
    assert.ok(masked.includes("[phone hidden until order confirmed]"));
    assert.ok(masked.includes("[email hidden until order confirmed]"));
  });

  test("Sensitive ID encryption round-trips cleanly", () => {
    const encrypted = encryptSensitive("FAYDA-1234-5678-9012");
    assert.notEqual(encrypted, "FAYDA-1234-5678-9012");
    assert.equal(decryptSensitive(encrypted), "FAYDA-1234-5678-9012");
  });

  test("Validators support phone-only registration and enforce rent listing terms", () => {
    const phoneReg = validateRegistration({
      phone: "+251911223344",
      password: "password123",
      fullName: "Abebe Bikila",
    });
    assert.equal(phoneReg.error, undefined);

    const invalidRent = validateProduct({
      title: "Tilf Habesha Kemis",
      description: "Handwoven dress",
      mode: "rent",
      rentalTerms: { dailyRate: 500 },
    });
    assert.ok(invalidRent.error);
  });

  test("AuditLog schema prevents updates and deletes (FR-48)", async () => {
    await assert.rejects(() => AuditLog.updateOne({}, { note: "tamper" }), /immutable/);
    await assert.rejects(() => AuditLog.deleteOne({}), /immutable/);
  });
});

describe("Simulated Payment Provider Interface (FR-85..FR-92)", () => {
  test("SimulatedPaymentProvider records, marks paid, confirms, and refunds without moving money", async () => {
    const provider = new SimulatedPaymentProvider();
    stubMethod(Payment, "create", async (doc) => ({
      ...doc,
      _id: new mongoose.Types.ObjectId(),
      save: async function () {
        return this;
      },
    }));

    const p = await provider.createPaymentRecord({
      refType: "order",
      refId: new mongoose.Types.ObjectId(),
      payer: new mongoose.Types.ObjectId(),
      payee: new mongoose.Types.ObjectId(),
      method: "telebirr",
      amount: 4500,
    });
    assert.equal(p.status, "pending");

    await provider.markPaid(p, { proofFiles: ["https://example.com/receipt.jpg"] });
    assert.equal(p.status, "marked_paid");
    assert.equal(p.proofFiles.length, 1);

    await provider.confirmPayment(p, { sellerNote: "Received via Telebirr" });
    assert.equal(p.status, "confirmed");

    await provider.refundPayment(p, { refundNote: "Returned cash" });
    assert.equal(p.status, "refunded");
  });
});

describe("API Authentication, RBAC & Cultural Marketplace Flows", () => {
  test("Health endpoint returns SabawyanShop API status", async () => {
    const res = await request("GET", "/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.equal(res.body.service, "SabawyanShop API");
  });

  test("Protected routes reject unauthenticated guests and enforce seller/admin roles", async () => {
    const unauth = await request("GET", "/api/v1/orders");
    assert.equal(unauth.status, 401);

    const buyerId = new mongoose.Types.ObjectId();
    stubMethod(User, "findById", () =>
      makeChainable({
        _id: buyerId,
        email: "buyer@example.com",
        username: "buyer1",
        roles: ["user"],
        isSeller: false,
        isAdmin: false,
        isActive: true,
        status: "active",
      }),
    );

    const buyerToken = makeToken(buyerId);
    const adminAttempt = await request("GET", "/api/v1/admin/stats", { token: buyerToken });
    assert.equal(adminAttempt.status, 403);

    const sellerAttempt = await request("GET", "/api/v1/sellers/dashboard", { token: buyerToken });
    assert.equal(sellerAttempt.status, 403);
  });

  test("Staff-admin cannot modify admin roles (FR-49 super-admin split)", async () => {
    const staffId = new mongoose.Types.ObjectId();
    const targetId = new mongoose.Types.ObjectId();
    stubMethod(User, "findById", () =>
      makeChainable({
        _id: staffId,
        email: "staff@sabawyanshop.com",
        username: "staffadmin",
        roles: ["admin", "staff_admin"],
        adminSecurity: { adminTier: "staff_admin" },
        isAdmin: true,
        isActive: true,
        status: "active",
      }),
    );

    const staffToken = makeToken(staffId);
    const res = await request("PUT", `/api/v1/admin/users/${targetId}`, {
      token: staffToken,
      body: { roles: ["admin", "super_admin"], isAdmin: true },
    });
    assert.equal(res.status, 403);
  });

  test("Feed routes are not mounted (SRS: Do not build a feed)", async () => {
    const res = await request("GET", "/api/v1/social/feed");
    assert.equal(res.status, 404);
  });

  test("Multi-seller checkout splits order into per-seller sub-orders (FR-12) and blocks heritage international export", async () => {
    const buyerId = new mongoose.Types.ObjectId();
    const sellerA = new mongoose.Types.ObjectId();
    const sellerB = new mongoose.Types.ObjectId();
    const prodAId = new mongoose.Types.ObjectId();
    const prodBId = new mongoose.Types.ObjectId();
    const restrictedId = new mongoose.Types.ObjectId();

    stubMethod(User, "findById", () =>
      makeChainable({
        _id: buyerId,
        email: "buyer@example.com",
        username: "buyer1",
        roles: ["user"],
        isActive: true,
        status: "active",
        preferences: { notifications: { inApp: false, email: false } },
      }),
    );

    const makeProd = (id, seller, title, price, extra = {}) => ({
      _id: id,
      seller,
      title,
      price,
      quantity: 5,
      mode: "sale",
      isActive: true,
      moderationStatus: "approved",
      images: ["https://example.com/item.jpg"],
      deliveryOptions: {
        pickupAvailable: true,
        localDelivery: { enabled: true, areas: [] },
        internationalShipping: { enabled: true, fee: 1000, blockedByAdmin: false },
      },
      save: async function () {
        return this;
      },
      ...extra,
    });

    const prodMap = new Map([
      [prodAId.toString(), makeProd(prodAId, sellerA, "Jebena Set", 1200)],
      [prodBId.toString(), makeProd(prodBId, sellerB, "Mesob", 2500)],
      [
        restrictedId.toString(),
        makeProd(restrictedId, sellerA, "18th Century Church Cross", 15000, {
          restricted: true,
          heritageExportBlocked: true,
        }),
      ],
    ]);

    stubMethod(Product, "findById", async (id) => prodMap.get(id.toString()) || null);
    stubMethod(Booking, "countDocuments", async () => 0);
    stubMethod(Setting, "findOne", () => makeChainable(null));
    stubMethod(CartItem, "deleteMany", async () => ({}));
    stubMethod(Notification, "create", async (d) => d);
    stubMethod(Notification, "countDocuments", async () => 0);
    stubMethod(Order, "create", async (data) => ({
      ...data,
      _id: new mongoose.Types.ObjectId(),
      save: async function () {
        return this;
      },
    }));
    stubMethod(Order, "findById", (id) =>
      makeChainable({
        _id: id,
        orderNumber: "SAB-261208-1234",
        total: 1200,
      }),
    );
    stubMethod(Payment, "create", async (d) => ({ ...d, _id: new mongoose.Types.ObjectId() }));

    const buyerToken = makeToken(buyerId);

    // 1. Heritage restricted international shipping must be blocked
    const intlBlocked = await request("POST", "/api/v1/orders", {
      token: buyerToken,
      body: {
        items: [{ productId: restrictedId, quantity: 1 }],
        shippingAddress: { country: "United States", city: "Washington" },
        paymentMethod: "remittance",
      },
    });
    assert.equal(intlBlocked.status, 400);
    assert.match(intlBlocked.body.error, /heritage\/restricted/i);

    // 2. Multi-seller checkout splits into 2 sub-orders
    const splitRes = await request("POST", "/api/v1/orders", {
      token: buyerToken,
      body: {
        items: [
          { productId: prodAId, quantity: 1 },
          { productId: prodBId, quantity: 1 },
        ],
        shippingAddress: { country: "Ethiopia", city: "Addis Ababa" },
        paymentMethod: "telebirr",
      },
    });
    assert.equal(splitRes.status, 201);
    assert.equal(splitRes.body.orders.length, 2);
    assert.ok(splitRes.body.parentOrderNumber);
  });

  test("Booking blocks renter with unpaid balance (BR-9) and prevents double-booking (FR-22)", async () => {
    const renterId = new mongoose.Types.ObjectId();
    const sellerId = new mongoose.Types.ObjectId();
    const listingId = new mongoose.Types.ObjectId();

    const renterToken = makeToken(renterId);

    // 1. Test BR-9 unpaidBalance block
    stubMethod(User, "findById", (id) =>
      makeChainable({
        _id: id,
        roles: ["user"],
        isActive: true,
        status: "active",
        renterReliability: { unpaidBalance: 500 },
        sellerProfile: { vacationMode: { enabled: false } },
      }),
    );

    const unpaidRes = await request("POST", "/api/v1/bookings", {
      token: renterToken,
      body: {
        listingId,
        startDate: "2026-12-20",
        endDate: "2026-12-22",
      },
    });
    assert.equal(unpaidRes.status, 403);
    assert.match(unpaidRes.body.error, /unpaid damage or late balance/i);

    // 2. Clear unpaid balance & test double-booking 409 conflict
    stubMethod(User, "findById", (id) =>
      makeChainable({
        _id: id,
        roles: ["user"],
        isActive: true,
        status: "active",
        renterReliability: { unpaidBalance: 0 },
        sellerProfile: { vacationMode: { enabled: false } },
      }),
    );

    stubMethod(Product, "findById", async () => ({
      _id: listingId,
      seller: sellerId,
      title: "Gurage Ceremonial Attire",
      mode: "rent",
      isActive: true,
      moderationStatus: "approved",
      rentalTerms: { dailyRate: 800, deposit: 2000, minDays: 1, maxDays: 14, bufferDays: 1 },
    }));
    stubMethod(Setting, "findOne", () => makeChainable(null));
    stubMethod(AvailabilityBlock, "findOne", () =>
      makeChainable({ _id: new mongoose.Types.ObjectId(), reason: "booking" }),
    );
    stubMethod(Booking, "findOne", () => makeChainable(null));

    const conflictRes = await request("POST", "/api/v1/bookings", {
      token: renterToken,
      body: {
        listingId,
        startDate: "2026-12-20",
        endDate: "2026-12-22",
      },
    });
    assert.equal(conflictRes.status, 409);
  });

  test("Custom order blocks production until deposit is received (BR-10)", async () => {
    const sellerId = new mongoose.Types.ObjectId();
    const crId = new mongoose.Types.ObjectId();

    stubMethod(User, "findById", () =>
      makeChainable({
        _id: sellerId,
        roles: ["user", "seller"],
        isSeller: true,
        sellerProfile: { verificationStatus: "approved" },
        isActive: true,
        status: "active",
      }),
    );

    stubMethod(CustomRequest, "findById", async () => ({
      _id: crId,
      seller: sellerId,
      acceptedQuoteId: new mongoose.Types.ObjectId(),
      depositStatus: "agreed",
      status: "quote_accepted",
    }));

    const sellerToken = makeToken(sellerId);
    const res = await request("POST", `/api/v1/custom-requests/${crId}/production`, {
      token: sellerToken,
      body: { stage: "fabric_cut", note: "Starting cut" },
    });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /deposit receipt/i);
  });

  test("Chat masks phone/email before an order exists (FR-52, BR-16) and restricts admin reads (FR-67)", async () => {
    const buyerId = new mongoose.Types.ObjectId();
    const sellerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const convId = new mongoose.Types.ObjectId();

    stubMethod(User, "findById", (id) => {
      const idStr = id.toString();
      const isAdmin = idStr === adminId.toString();
      return makeChainable({
        _id: id,
        username: isAdmin ? "admin1" : "user1",
        roles: isAdmin ? ["admin"] : ["user"],
        isAdmin,
        isActive: true,
        status: "active",
        blockedUsers: [],
        preferences: { notifications: { inApp: false, email: false } },
      });
    });

    const convDoc = {
      _id: convId,
      type: "listing",
      participants: [buyerId, sellerId],
      blockedBy: [],
      mutedBy: [],
      reported: { isReported: false },
      unreadCounts: new Map(),
      save: async function () {
        return this;
      },
    };

    stubMethod(Conversation, "findById", async () => convDoc);
    stubMethod(Setting, "findOne", () => makeChainable(null));
    stubMethod(Order, "exists", async () => null);
    stubMethod(Booking, "exists", async () => null);
    stubMethod(CustomRequest, "exists", async () => null);
    stubMethod(Notification, "create", async (d) => d);
    stubMethod(Notification, "countDocuments", async () => 0);

    let createdMsg = null;
    stubMethod(Message, "create", async (data) => {
      createdMsg = { ...data, _id: new mongoose.Types.ObjectId() };
      return createdMsg;
    });
    stubMethod(Message, "findById", () => makeChainable(createdMsg));

    // 1. Contact masking when no order exists
    const buyerToken = makeToken(buyerId);
    const msgRes = await request("POST", `/api/v1/conversations/${convId}/messages`, {
      token: buyerToken,
      body: { content: "Text me at +251911001122 or buyer@mail.com" },
    });
    assert.equal(msgRes.status, 201);
    assert.equal(msgRes.body.data.contactsMasked, true);
    assert.ok(!msgRes.body.data.content.includes("001122"));
    assert.ok(!msgRes.body.data.content.includes("buyer@mail.com"));

    // 2. Admin cannot read unreported, non-disputed conversation (FR-67)
    const adminToken = makeToken(adminId);
    const adminRead = await request("GET", `/api/v1/conversations/${convId}/messages`, {
      token: adminToken,
    });
    assert.equal(adminRead.status, 403);
    assert.match(adminRead.body.error, /reported, disputed, or support/i);
  });

  test("Cart rejects rent-only listings (FR-11)", async () => {
    const buyerId = new mongoose.Types.ObjectId();
    const productId = new mongoose.Types.ObjectId();
    stubMethod(User, "findById", () =>
      makeChainable({ _id: buyerId, roles: ["user"], isActive: true, status: "active" }),
    );
    stubMethod(Product, "findById", async () => ({
      _id: productId,
      title: "Rent-Only Wedding Kaba",
      mode: "rent",
      isActive: true,
      quantity: 1,
    }));

    const res = await request("POST", "/api/v1/cart", {
      token: makeToken(buyerId),
      body: { productId, quantity: 1 },
    });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /rent-only/i);
  });

  test("Rental inspection records platform fee on rentalFee + cleaningFee ONLY, never on deposit (BR-6)", async () => {
    const sellerId = new mongoose.Types.ObjectId();
    const renterId = new mongoose.Types.ObjectId();
    const bookingId = new mongoose.Types.ObjectId();

    stubMethod(User, "findById", () =>
      makeChainable({ _id: sellerId, roles: ["seller"], isSeller: true, isActive: true, status: "active" }),
    );
    stubMethod(User, "findByIdAndUpdate", async () => ({}));
    stubMethod(Notification, "create", async (d) => d);
    stubMethod(Notification, "countDocuments", async () => 0);

    const bookingDoc = {
      _id: bookingId,
      bookingNumber: "RENT-261208-1111",
      seller: sellerId,
      renter: renterId,
      listing: { _id: new mongoose.Types.ObjectId(), categoryId: null },
      rentalFee: 2000,
      cleaningFee: 200,
      deposit: 5000,
      feeRate: 0.05,
      status: "returned",
      inspection: {},
      history: [],
      save: async function () {
        return this;
      },
    };
    stubMethod(Booking, "findById", () => makeChainable(bookingDoc));
    stubMethod(FeeLedgerEntry, "findOne", async () => null);

    let ledgerEntryCreated = null;
    stubMethod(FeeLedgerEntry, "create", async (data) => {
      ledgerEntryCreated = data;
      return data;
    });

    const res = await request("PUT", `/api/v1/bookings/${bookingId}/inspect`, {
      token: makeToken(sellerId),
      body: { conditionOk: true },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.depositStatus, "returned");
    // Base amount is 2000 + 200 = 2200 (NOT 7200 with deposit); 5% of 2200 = 110
    assert.equal(ledgerEntryCreated.baseAmount, 2200);
    assert.equal(ledgerEntryCreated.feeAmount, 110);
  });

  test("Confirming custom order deposit payment advances request to deposit_paid (FR-87, BR-10)", async () => {
    const buyerId = new mongoose.Types.ObjectId();
    const sellerId = new mongoose.Types.ObjectId();
    const crId = new mongoose.Types.ObjectId();
    const paymentId = new mongoose.Types.ObjectId();

    stubMethod(User, "findById", () =>
      makeChainable({
        _id: sellerId,
        roles: ["seller"],
        isSeller: true,
        isActive: true,
        status: "active",
        preferences: { notifications: { inApp: false, email: false } },
      }),
    );
    stubMethod(Notification, "create", async (d) => d);
    stubMethod(Notification, "countDocuments", async () => 0);

    const paymentDoc = {
      _id: paymentId,
      refType: "custom_request",
      refId: crId,
      milestone: "deposit",
      payer: buyerId,
      payee: sellerId,
      method: "telebirr",
      amount: 3000,
      status: "marked_paid",
      provider: "simulated",
      save: async function () {
        return this;
      },
    };
    const crDoc = {
      _id: crId,
      buyer: buyerId,
      seller: sellerId,
      status: "quote_accepted",
      depositStatus: "agreed",
      history: [],
      save: async function () {
        return this;
      },
    };

    stubMethod(Payment, "findById", async () => paymentDoc);
    stubMethod(CustomRequest, "findById", async () => crDoc);

    const res = await request("PUT", `/api/v1/payments/${paymentId}/confirm`, {
      token: makeToken(sellerId),
      body: { sellerNote: "Deposit confirmed via Telebirr" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "confirmed");
    assert.equal(crDoc.depositStatus, "received");
    assert.equal(crDoc.status, "deposit_paid");
  });

  test("Custom request detail hides seller's private designer/tailor contacts from buyer (BR-15)", async () => {
    const buyerId = new mongoose.Types.ObjectId();
    const sellerId = new mongoose.Types.ObjectId();
    const crId = new mongoose.Types.ObjectId();
    const designerId = new mongoose.Types.ObjectId();

    stubMethod(User, "findById", () =>
      makeChainable({ _id: buyerId, roles: ["user"], isActive: true, status: "active" }),
    );

    const crObj = {
      _id: crId,
      buyer: { _id: buyerId, username: "buyer1" },
      seller: { _id: sellerId, username: "seller1" },
      designerContactId: designerId,
      status: "under_review",
    };
    crObj.toObject = () => ({ ...crObj });

    stubMethod(CustomRequest, "findById", () => makeChainable(crObj));
    stubMethod(DesignRevision, "find", () => ({ sort: async () => [] }));
    stubMethod(Quote, "find", () => ({ sort: async () => [] }));
    stubMethod(ProductionUpdate, "find", () => ({ sort: async () => [] }));

    let contactLookedUp = false;
    stubMethod(SellerContact, "findById", async () => {
      contactLookedUp = true;
      return { name: "Master Tailor", phone: "+251911999999" };
    });

    const res = await request("GET", `/api/v1/custom-requests/${crId}`, {
      token: makeToken(buyerId),
    });
    assert.equal(res.status, 200);
    assert.equal(contactLookedUp, false);
    assert.equal(res.body.data.designerContact, undefined);
  });

  test("express-validator and Joi reject invalid route params and request payloads", async () => {
    const userId = new mongoose.Types.ObjectId();
    stubMethod(User, "findById", () =>
      makeChainable({ _id: userId, roles: ["user"], isActive: true, status: "active" }),
    );
    const token = makeToken(userId);

    // express-validator invalid MongoId param
    const badIdRes = await request("GET", "/api/v1/orders/not-a-valid-id", { token });
    assert.equal(badIdRes.status, 400);
    assert.ok(Array.isArray(badIdRes.body.details));

    // express-validator + Joi auth registration validation
    const badRegRes = await request("POST", "/api/v1/auth/register", {
      body: { fullName: "A", password: "123" },
    });
    assert.equal(badRegRes.status, 400);

    // express-validator + Joi seller application missing Fayda/National ID
    const badSellerRes = await request("POST", "/api/v1/sellers/apply", {
      token,
      body: { shopName: "Addis Heritage" },
    });
    assert.equal(badSellerRes.status, 400);

    // Joi helper checks
    assert.ok(validateOrder({ paymentMethod: "invalid_method" }).error);
    assert.equal(
      validateSellerApplication({ shopName: "Addis Heritage", faydaId: "1234567890" }).error,
      undefined,
    );
  });

  test("Opening a dispute creates 3-party mediation chat for buyer, seller, and admin", async () => {
    const buyerId = new mongoose.Types.ObjectId();
    const sellerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const disputeId = new mongoose.Types.ObjectId();
    const convId = new mongoose.Types.ObjectId();

    stubMethod(User, "findById", (id) => {
      if (String(id) === String(adminId)) {
        return makeChainable({ _id: adminId, roles: ["admin"], isAdmin: true, isActive: true, status: "active" });
      }
      if (String(id) === String(sellerId)) {
        return makeChainable({ _id: sellerId, roles: ["seller"], isSeller: true, isActive: true, status: "active" });
      }
      return makeChainable({ _id: buyerId, roles: ["user"], isActive: true, status: "active" });
    });
    stubMethod(User, "find", () => makeChainable([{ _id: adminId }]));
    stubMethod(User, "findByIdAndUpdate", async () => ({}));
    stubMethod(Order, "findById", async () => ({
      _id: orderId,
      buyer: buyerId,
      seller: sellerId,
      status: "delivered",
    }));
    stubMethod(Dispute, "create", async (data) => ({ ...data, _id: disputeId }));
    stubMethod(Dispute, "countDocuments", async () => 1);
    stubMethod(Notification, "create", async (d) => d);
    stubMethod(Notification, "countDocuments", async () => 0);

    let createdConv = null;
    stubMethod(Conversation, "updateMany", async () => ({ modifiedCount: 0 }));
    stubMethod(Conversation, "findOne", async () => null);
    stubMethod(Conversation, "create", async (data) => {
      createdConv = {
        ...data,
        _id: convId,
        unreadCounts: new Map(),
        mutedBy: [],
        blockedBy: [],
        save: async function () {
          return this;
        },
      };
      return createdConv;
    });
    stubMethod(Conversation, "findById", () => makeChainable(createdConv));

    const openRes = await request("POST", "/api/v1/disputes", {
      token: makeToken(buyerId),
      body: {
        refType: "order",
        refId: orderId.toString(),
        category: "wrong_item",
        reason: "Received wrong size netela",
      },
    });
    assert.equal(openRes.status, 201);
    assert.equal(createdConv.type, "dispute");
    assert.ok(createdConv.participants.includes(buyerId.toString()));
    assert.ok(createdConv.participants.includes(sellerId.toString()));
    assert.ok(createdConv.participants.includes(adminId.toString()));

    // Admin can post mediation message in the dispute conversation without masking
    stubMethod(Setting, "findOne", () => makeChainable({ value: { maskContactsBeforeOrder: true } }));
    let savedMessage = null;
    stubMethod(Message, "create", async (data) => {
      savedMessage = { ...data, _id: new mongoose.Types.ObjectId() };
      return savedMessage;
    });
    stubMethod(Message, "findById", () => makeChainable(savedMessage));

    const adminMsgRes = await request("POST", `/api/v1/conversations/${convId}/messages`, {
      token: makeToken(adminId),
      body: { content: "Admin here — please share unboxing photos from both parties." },
    });
    assert.equal(adminMsgRes.status, 201);
    assert.equal(adminMsgRes.body.data.contactsMasked, false);
  });
});
