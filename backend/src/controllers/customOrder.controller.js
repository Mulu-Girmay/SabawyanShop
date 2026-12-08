import SellerContact from "../models/SellerContact.js";
import CustomRequest from "../models/CustomRequest.js";
import DesignRevision from "../models/DesignRevision.js";
import Quote from "../models/Quote.js";
import ProductionUpdate from "../models/ProductionUpdate.js";
import Measurements from "../models/Measurements.js";
import Product from "../models/Product.js";
import { getPaymentProvider } from "../services/payments/index.js";
import { recordSellerFee } from "../services/fee.service.js";
import { getSetting, resolveCommissionRate } from "../services/settings.service.js";
import { notifyUser } from "../services/notification.service.js";

const generateRequestNumber = () => {
  const d = new Date();
  const yy = d.getFullYear().toString().slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CST-${yy}${mm}${dd}-${rand}`;
};

// ---------------- Seller Private Contacts (FR-73, BR-15) ----------------

export const listSellerContacts = async (req, res, next) => {
  try {
    const filter = { seller: req.user.id, isActive: true };
    if (req.query.role) filter.role = req.query.role;
    const contacts = await SellerContact.find(filter).sort("-createdAt");
    res.json({ success: true, data: contacts });
  } catch (error) {
    next(error);
  }
};

export const createSellerContact = async (req, res, next) => {
  try {
    const { name, role, phone, email, specialty, notes } = req.body;
    if (!name || !role || !phone) {
      return res.status(400).json({
        success: false,
        error: "name, role (designer|tailor), and phone are required",
      });
    }
    const contact = await SellerContact.create({
      seller: req.user.id,
      name,
      role,
      phone,
      email,
      specialty,
      notes,
    });
    res.status(201).json({ success: true, data: contact });
  } catch (error) {
    next(error);
  }
};

export const updateSellerContact = async (req, res, next) => {
  try {
    const contact = await SellerContact.findOneAndUpdate(
      { _id: req.params.id, seller: req.user.id },
      req.body,
      { new: true, runValidators: true },
    );
    if (!contact) {
      return res.status(404).json({ success: false, error: "Contact not found" });
    }
    res.json({ success: true, data: contact });
  } catch (error) {
    next(error);
  }
};

export const deleteSellerContact = async (req, res, next) => {
  try {
    const contact = await SellerContact.findOneAndUpdate(
      { _id: req.params.id, seller: req.user.id },
      { isActive: false },
      { new: true },
    );
    if (!contact) {
      return res.status(404).json({ success: false, error: "Contact not found" });
    }
    res.json({ success: true, message: "Contact removed" });
  } catch (error) {
    next(error);
  }
};

// ---------------- Custom Requests Lifecycle (FR-69..FR-84) ----------------

export const createCustomRequest = async (req, res, next) => {
  try {
    const {
      sellerId,
      sourceListingId = null,
      brief,
      measurementsId = null,
      measurementsSnapshot = null,
      inPersonMeasurement = false,
      deliveryType = "delivery",
      deliveryAddress = null,
    } = req.body;

    if (!sellerId || !brief?.garmentType) {
      return res.status(400).json({
        success: false,
        error: "sellerId and brief.garmentType are required",
      });
    }

    let finalSnapshot = measurementsSnapshot;
    if (measurementsId && !finalSnapshot) {
      const m = await Measurements.findOne({ _id: measurementsId, user: req.user.id }).lean();
      if (m) finalSnapshot = m;
    }

    const policy = await getSetting("customOrderPolicy");
    const includedRevisions = policy?.includedRevisions ?? 2;

    const cr = await CustomRequest.create({
      requestNumber: generateRequestNumber(),
      buyer: req.user.id,
      seller: sellerId,
      sourceListing: sourceListingId,
      brief,
      measurementsId,
      measurementsSnapshot: finalSnapshot,
      inPersonMeasurement: Boolean(inPersonMeasurement),
      includedRevisions,
      deliveryType,
      deliveryAddress,
      status: "request_submitted",
      history: [
        {
          status: "request_submitted",
          actor: req.user.id,
          note: "Custom design brief submitted",
        },
      ],
    });

    await notifyUser({
      recipient: sellerId,
      sender: req.user.id,
      type: "custom_request",
      title: "New Custom Design Request",
      message: `New custom request #${cr.requestNumber} for ${brief.garmentType}.`,
      data: { customRequestId: cr._id },
    });

    res.status(201).json({ success: true, data: cr });
  } catch (error) {
    next(error);
  }
};

export const listCustomRequests = async (req, res, next) => {
  try {
    const { role = "buyer", status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role === "seller") query.seller = req.user.id;
    else if (role === "all" && req.user.isAdmin) {
      // admin sees all
    } else query.buyer = req.user.id;

    if (status) query.status = status;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [items, total] = await Promise.all([
      CustomRequest.find(query)
        .populate("buyer", "username fullName avatar")
        .populate("seller", "username fullName avatar sellerProfile.shopName")
        .sort("-createdAt")
        .limit(parseInt(limit, 10))
        .skip(skip),
      CustomRequest.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomRequestDetail = async (req, res, next) => {
  try {
    const cr = await CustomRequest.findById(req.params.id)
      .populate("buyer", "username fullName avatar phone")
      .populate("seller", "username fullName avatar sellerProfile.shopName sellerProfile.acceptedPaymentMethods")
      .populate("sourceListing", "title images");

    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }

    const isBuyer = cr.buyer._id.toString() === req.user.id;
    const isSeller = cr.seller._id.toString() === req.user.id;
    if (!isBuyer && !isSeller && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const [revisions, quotes, updates] = await Promise.all([
      DesignRevision.find({ customRequest: cr._id }).sort("round"),
      Quote.find({ customRequest: cr._id }).sort("-version"),
      ProductionUpdate.find({ customRequest: cr._id }).sort("createdAt"),
    ]);

    const data = cr.toObject();
    // BR-15: Only seller/admin can see private designer/tailor contact phone details
    if (isSeller || req.user.isAdmin) {
      const [designer, tailor] = await Promise.all([
        cr.designerContactId ? SellerContact.findById(cr.designerContactId) : null,
        cr.tailorContactId ? SellerContact.findById(cr.tailorContactId) : null,
      ]);
      data.designerContact = designer;
      data.tailorContact = tailor;
    }

    res.json({
      success: true,
      data: {
        ...data,
        revisions,
        quotes,
        productionUpdates: updates,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/custom-requests/:id/review (FR-72)
 * Seller accepts/declines or assigns private designer & tailor contacts.
 */
export const reviewCustomRequest = async (req, res, next) => {
  try {
    const {
      action = "accept",
      designerContactId,
      tailorContactId,
      includedRevisions,
      note = "",
    } = req.body;

    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only seller can review" });
    }

    if (action === "decline") {
      cr.status = "cancelled";
      cr.cancellation = {
        cancelledBy: req.user.id,
        stageAtCancel: cr.status,
        penaltyFee: 0,
        reason: note || "Declined by seller",
        cancelledAt: new Date(),
      };
    } else {
      if (designerContactId) {
        const d = await SellerContact.findOne({ _id: designerContactId, seller: cr.seller });
        if (!d) {
          return res.status(404).json({ success: false, error: "Designer contact not found" });
        }
        cr.designerContactId = d._id;
      }
      if (tailorContactId) {
        const t = await SellerContact.findOne({ _id: tailorContactId, seller: cr.seller });
        if (!t) {
          return res.status(404).json({ success: false, error: "Tailor contact not found" });
        }
        cr.tailorContactId = t._id;
      }
      if (includedRevisions !== undefined) {
        cr.includedRevisions = Number(includedRevisions);
      }
      if (cr.status === "request_submitted") {
        cr.status = "under_review";
      }
    }

    cr.history.push({
      status: cr.status,
      actor: req.user.id,
      note: note || `Request ${action === "decline" ? "declined" : "under review"}`,
    });
    await cr.save();

    await notifyUser({
      recipient: cr.buyer,
      sender: req.user.id,
      type: "custom_request",
      title: action === "decline" ? "Custom Request Declined" : "Custom Request Under Review",
      message: `Custom request #${cr.requestNumber} is now ${cr.status}.`,
      data: { customRequestId: cr._id },
    });

    res.json({ success: true, data: cr });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/custom-requests/:id/revisions (FR-74)
 */
export const uploadDesignRevision = async (req, res, next) => {
  try {
    const { files = [], sellerNote = "" } = req.body;
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only seller can upload design sketches" });
    }
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ success: false, error: "Design sketch files[] are required" });
    }

    const existingCount = await DesignRevision.countDocuments({ customRequest: cr._id });
    const round = existingCount + 1;

    const revision = await DesignRevision.create({
      customRequest: cr._id,
      uploadedBy: req.user.id,
      files,
      round,
      sellerNote,
    });

    cr.status = "design_in_progress";
    cr.history.push({
      status: "design_in_progress",
      actor: req.user.id,
      note: `Design revision round ${round} uploaded`,
    });
    await cr.save();

    await notifyUser({
      recipient: cr.buyer,
      sender: req.user.id,
      type: "custom_request",
      title: "New Design Sketch Uploaded",
      message: `Design round ${round} is ready for your review on #${cr.requestNumber}.`,
      data: { customRequestId: cr._id, revisionId: revision._id },
    });

    res.status(201).json({ success: true, data: revision });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/custom-requests/:id/revisions/:revId/respond (FR-74, BR-11)
 */
export const respondDesignRevision = async (req, res, next) => {
  try {
    const { decision, comment = "" } = req.body;
    if (!["approved", "changes_requested"].includes(decision)) {
      return res.status(400).json({
        success: false,
        error: "decision must be 'approved' or 'changes_requested'",
      });
    }

    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.buyer.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only buyer can respond to design" });
    }

    const revision = await DesignRevision.findOne({
      _id: req.params.revId,
      customRequest: cr._id,
    });
    if (!revision) {
      return res.status(404).json({ success: false, error: "Design revision not found" });
    }

    if (decision === "changes_requested" && revision.round > cr.includedRevisions) {
      // Allow request, but flag note that extra round may incur amended quote
      revision.comment = comment || "Additional changes requested beyond included rounds";
    } else {
      revision.comment = comment;
    }

    revision.status = decision;
    revision.reviewedAt = new Date();
    if (decision === "approved") {
      revision.approvedAt = new Date();
      cr.approvedRevisionId = revision._id;
    }
    await revision.save();

    cr.history.push({
      status: cr.status,
      actor: req.user.id,
      note:
        decision === "approved"
          ? `Design round ${revision.round} approved (binding specification)`
          : `Changes requested on design round ${revision.round}`,
    });
    await cr.save();

    await notifyUser({
      recipient: cr.seller,
      sender: req.user.id,
      type: "custom_request",
      title: decision === "approved" ? "Design Approved!" : "Design Changes Requested",
      message: `Buyer ${decision === "approved" ? "approved" : "requested changes on"} design round ${revision.round} for #${cr.requestNumber}.`,
      data: { customRequestId: cr._id, revisionId: revision._id },
    });

    res.json({ success: true, data: revision });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/custom-requests/:id/quotes (FR-75, FR-76, FR-80, BR-11)
 */
export const sendQuote = async (req, res, next) => {
  try {
    const {
      lineItems = [],
      depositPercentage = 40,
      estimatedCompletion,
      validUntil,
      isAmendment = false,
      amendmentReason = "",
    } = req.body;

    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only seller can send quotes" });
    }
    if (!Array.isArray(lineItems) || lineItems.length === 0) {
      return res.status(400).json({ success: false, error: "lineItems[] are required" });
    }

    const total = lineItems.reduce((sum, li) => sum + (Number(li.amount) || 0), 0);
    const policy = await getSetting("customOrderPolicy");
    const minPct = policy?.depositMinPercent ?? 30;
    const maxPct = policy?.depositMaxPercent ?? 50;
    const pct = Number(depositPercentage);
    if (pct < minPct || pct > maxPct) {
      return res.status(400).json({
        success: false,
        error: `Deposit percentage must be between ${minPct}% and ${maxPct}% per platform policy`,
      });
    }

    const depositAmount = Math.round((total * pct) / 100);
    const balanceAmount = total - depositAmount;

    // Supersede previous sent quotes
    await Quote.updateMany(
      { customRequest: cr._id, status: "sent" },
      { status: "superseded" },
    );
    const prevCount = await Quote.countDocuments({ customRequest: cr._id });

    const quote = await Quote.create({
      customRequest: cr._id,
      createdBy: req.user.id,
      version: prevCount + 1,
      isAmendment: Boolean(isAmendment),
      amendmentReason,
      lineItems,
      total,
      depositPercentage: pct,
      depositAmount,
      balanceAmount,
      estimatedCompletion: estimatedCompletion
        ? new Date(estimatedCompletion)
        : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      validUntil: validUntil
        ? new Date(validUntil)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: "sent",
    });

    cr.status = "quote_sent";
    cr.history.push({
      status: "quote_sent",
      actor: req.user.id,
      note: isAmendment
        ? `Amended quote v${quote.version} sent (${total} ETB)`
        : `Quote v${quote.version} sent (${total} ETB)`,
    });
    await cr.save();

    await notifyUser({
      recipient: cr.buyer,
      sender: req.user.id,
      type: "custom_request",
      title: isAmendment ? "Amended Quote Received" : "Custom Order Quote Sent",
      message: `Quote of ${total} ETB (deposit ${depositAmount} ETB) for #${cr.requestNumber}.`,
      data: { customRequestId: cr._id, quoteId: quote._id },
    });

    res.status(201).json({ success: true, data: quote });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/custom-requests/:id/quotes/:quoteId/respond (FR-75, FR-76)
 */
export const respondQuote = async (req, res, next) => {
  try {
    const { decision, paymentMethod = "bank_transfer" } = req.body;
    if (!["accepted", "declined"].includes(decision)) {
      return res.status(400).json({
        success: false,
        error: "decision must be 'accepted' or 'declined'",
      });
    }

    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.buyer.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only buyer can respond to quote" });
    }

    const quote = await Quote.findOne({ _id: req.params.quoteId, customRequest: cr._id });
    if (!quote || quote.status !== "sent") {
      return res.status(404).json({ success: false, error: "Active quote not found" });
    }

    if (quote.validUntil < new Date()) {
      quote.status = "expired";
      await quote.save();
      return res.status(400).json({ success: false, error: "Quote has expired" });
    }

    quote.status = decision;
    quote.respondedAt = new Date();
    await quote.save();

    let depositPayment = null;
    if (decision === "accepted") {
      cr.acceptedQuoteId = quote._id;
      cr.status = "quote_accepted";
      cr.depositStatus = "agreed";
      cr.history.push({
        status: "quote_accepted",
        actor: req.user.id,
        note: `Quote v${quote.version} accepted`,
      });
      await cr.save();

      depositPayment = await getPaymentProvider("simulated").createPaymentRecord({
        refType: "custom_request",
        refId: cr._id,
        milestone: "deposit",
        payer: cr.buyer,
        payee: cr.seller,
        method: paymentMethod,
        amount: quote.depositAmount,
      });
    } else {
      cr.history.push({
        status: cr.status,
        actor: req.user.id,
        note: `Quote v${quote.version} declined`,
      });
      await cr.save();
    }

    await notifyUser({
      recipient: cr.seller,
      sender: req.user.id,
      type: "custom_request",
      title: decision === "accepted" ? "Quote Accepted" : "Quote Declined",
      message: `Buyer ${decision} quote v${quote.version} on #${cr.requestNumber}.`,
      data: { customRequestId: cr._id, quoteId: quote._id },
    });

    res.json({ success: true, data: { customRequest: cr, quote, depositPayment } });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/custom-requests/:id/production (FR-77, FR-78, BR-10)
 */
export const postProductionUpdate = async (req, res, next) => {
  try {
    const { stage, photos = [], note = "", fittingAppointment } = req.body;
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only seller can post production updates" });
    }

    // BR-10: Production cannot start until quote is accepted AND seller marked deposit received
    if (!cr.acceptedQuoteId || cr.depositStatus !== "received") {
      return res.status(400).json({
        success: false,
        error: "Production cannot start until quote is accepted and seller confirms deposit receipt (BR-10)",
      });
    }

    const update = await ProductionUpdate.create({
      customRequest: cr._id,
      postedBy: req.user.id,
      stage,
      photos,
      note,
      fittingAppointment,
    });

    cr.status = stage === "ready" ? "ready" : "in_production";
    cr.history.push({
      status: cr.status,
      actor: req.user.id,
      note: `Production stage: ${stage}`,
    });
    await cr.save();

    await notifyUser({
      recipient: cr.buyer,
      sender: req.user.id,
      type: "custom_request",
      title: stage === "ready" ? "Custom Garment Ready!" : "Production Update",
      message: `Update on #${cr.requestNumber}: ${stage.replace("_", " ")}.`,
      data: { customRequestId: cr._id, stage },
    });

    res.status(201).json({ success: true, data: update });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/custom-requests/:id/deliver & PUT /api/v1/custom-requests/:id/complete (FR-79)
 */
export const markCustomDelivered = async (req, res, next) => {
  try {
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const quote = cr.acceptedQuoteId ? await Quote.findById(cr.acceptedQuoteId) : null;
    let balancePayment = null;
    if (quote && quote.balanceAmount > 0 && !cr.balanceSettled) {
      balancePayment = await getPaymentProvider("simulated").createPaymentRecord({
        refType: "custom_request",
        refId: cr._id,
        milestone: "balance",
        payer: cr.buyer,
        payee: cr.seller,
        method: req.body.paymentMethod || "bank_transfer",
        amount: quote.balanceAmount,
      });
    }

    cr.status = "delivered";
    cr.history.push({
      status: "delivered",
      actor: req.user.id,
      note: "Custom garment delivered / handed over",
    });
    await cr.save();

    await notifyUser({
      recipient: cr.buyer,
      sender: req.user.id,
      type: "custom_request",
      title: "Custom Order Delivered",
      message: `Your custom garment #${cr.requestNumber} has been delivered. Please confirm completion.`,
      data: { customRequestId: cr._id },
    });

    res.json({ success: true, data: { customRequest: cr, balancePayment } });
  } catch (error) {
    next(error);
  }
};

export const confirmCustomCompletion = async (req, res, next) => {
  try {
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.buyer.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only buyer can confirm completion" });
    }
    if (!["ready", "delivered"].includes(cr.status)) {
      return res.status(400).json({
        success: false,
        error: "Custom order must be ready or delivered before completion",
      });
    }

    cr.status = "completed";
    cr.balanceSettled = true;
    cr.completedAt = new Date();
    cr.history.push({
      status: "completed",
      actor: req.user.id,
      note: "Buyer confirmed delivery and completion",
    });
    await cr.save();

    const quote = cr.acceptedQuoteId ? await Quote.findById(cr.acceptedQuoteId) : null;
    const baseAmount = quote?.total || 0;
    const feeRate = await resolveCommissionRate({ sellerId: cr.seller });
    await recordSellerFee({
      sellerId: cr.seller,
      refType: "custom_request",
      refId: cr._id,
      refNumber: cr.requestNumber,
      baseAmount,
      explicitRate: feeRate,
    });

    await notifyUser({
      recipient: cr.seller,
      sender: req.user.id,
      type: "custom_request",
      title: "Custom Order Completed",
      message: `Buyer confirmed completion of custom order #${cr.requestNumber}.`,
      data: { customRequestId: cr._id },
    });

    res.json({ success: true, data: cr });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/custom-requests/:id/deadline-risk (FR-81)
 */
export const flagDeadlineRisk = async (req, res, next) => {
  try {
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    cr.deadlineAtRisk = {
      flagged: true,
      note: req.body.note || "Event deadline may be at risk",
      flaggedAt: new Date(),
    };
    await cr.save();

    await notifyUser({
      recipient: cr.buyer,
      sender: req.user.id,
      type: "custom_request",
      title: "Deadline Notice on Custom Order",
      message: `Seller flagged a deadline risk on #${cr.requestNumber}. You may cancel with reduced penalty.`,
      priority: "high",
      data: { customRequestId: cr._id },
    });

    res.json({ success: true, data: cr });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/custom-requests/:id/reusable-consent & POST /publish-listing (FR-82)
 */
export const consentReusableListing = async (req, res, next) => {
  try {
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.buyer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: "Only buyer can grant reuse consent" });
    }
    cr.reusableListing.buyerConsented = Boolean(req.body.consented ?? true);
    cr.reusableListing.consentedAt = new Date();
    await cr.save();
    res.json({ success: true, data: cr });
  } catch (error) {
    next(error);
  }
};

export const publishCustomAsListing = async (req, res, next) => {
  try {
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }
    if (cr.seller.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: "Only seller can publish" });
    }
    if (!cr.reusableListing?.buyerConsented) {
      return res.status(400).json({
        success: false,
        error: "Buyer consent is required before publishing an approved custom design as a listing",
      });
    }

    const designer = cr.designerContactId
      ? await SellerContact.findById(cr.designerContactId).select("name")
      : null;

    const listing = await Product.create({
      seller: cr.seller,
      title: req.body.title || `Custom ${cr.brief.garmentType}`,
      description: req.body.description || cr.brief.notes || cr.brief.garmentType,
      price: req.body.price || 0,
      mode: req.body.mode || "sale",
      images: req.body.images || cr.brief.referenceImages || ["https://via.placeholder.com/600"],
      cultures: cr.brief.cultureOrStyle ? [cr.brief.cultureOrStyle] : [],
      story: designer ? `Designed in collaboration with ${designer.name}.` : "",
      moderationStatus: "pending_review",
      ...req.body,
      seller: cr.seller,
    });

    cr.reusableListing.publishedListingId = listing._id;
    cr.reusableListing.designerCredit = designer?.name || req.body.designerCredit || "";
    await cr.save();

    res.status(201).json({ success: true, data: listing });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/custom-requests/:id/cancel (FR-94, BR-12)
 */
export const cancelCustomRequest = async (req, res, next) => {
  try {
    const cr = await CustomRequest.findById(req.params.id);
    if (!cr) {
      return res.status(404).json({ success: false, error: "Custom request not found" });
    }

    const isBuyer = cr.buyer.toString() === req.user.id;
    const isSeller = cr.seller.toString() === req.user.id;
    if (!isBuyer && !isSeller && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }
    if (["completed", "cancelled"].includes(cr.status)) {
      return res.status(400).json({ success: false, error: "Cannot cancel at this stage" });
    }

    const policy = await getSetting("customOrderPolicy");
    const stageRates = policy?.cancellationFeesByStage || {};
    let penaltyRate = Number(stageRates[cr.status] || 0);
    // FR-81: Reduced penalty if seller flagged deadline at risk
    if (cr.deadlineAtRisk?.flagged) {
      penaltyRate = Math.min(penaltyRate, 0.05);
    }

    const quote = cr.acceptedQuoteId ? await Quote.findById(cr.acceptedQuoteId) : null;
    const total = quote?.total || 0;
    const designFeeItem = quote?.lineItems?.find((li) => li.category === "design");
    const designFee = cr.approvedRevisionId && designFeeItem ? designFeeItem.amount : 0; // BR-12
    const penaltyFee = isSeller ? 0 : Math.max(designFee, Math.round(total * penaltyRate));

    cr.cancellation = {
      cancelledBy: req.user.id,
      stageAtCancel: cr.status,
      penaltyFee,
      reason: req.body.reason || "Cancelled",
      cancelledAt: new Date(),
    };
    cr.status = "cancelled";
    cr.history.push({
      status: "cancelled",
      actor: req.user.id,
      note: `Cancelled at ${cr.cancellation.stageAtCancel} (penalty ${penaltyFee} ETB)`,
    });
    await cr.save();

    res.json({ success: true, data: cr });
  } catch (error) {
    next(error);
  }
};
