import Category from "../models/Category.js";
import { Culture, Region, Occasion } from "../models/CulturalTaxonomy.js";
import Collection from "../models/Collection.js";
import Content from "../models/Content.js";
import { recordAuditLog } from "../utils/audit.js";

const buildCategoryTree = (items) => {
  const map = new Map();
  const roots = [];
  for (const item of items) {
    map.set(item._id.toString(), { ...item, children: [] });
  }
  for (const item of items) {
    const node = map.get(item._id.toString());
    if (item.parentId && map.has(item.parentId.toString())) {
      map.get(item.parentId.toString()).children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
};

export const getCategories = async (req, res, next) => {
  try {
    const flat = req.query.flat === "true";
    const categories = await Category.find({ isActive: true })
      .sort({ order: 1, "name.en": 1 })
      .lean();

    res.json({
      success: true,
      data: flat ? categories : buildCategoryTree(categories),
    });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const category = await Category.create(req.body);
    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "category_created",
      entityType: "Category",
      entityId: category._id,
      after: category.toObject(),
      req,
    });
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const before = await Category.findById(req.params.id).lean();
    if (!before) {
      return res.status(404).json({ success: false, error: "Category not found" });
    }
    const updated = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "category_updated",
      entityType: "Category",
      entityId: updated._id,
      before,
      after: updated.toObject(),
      req,
    });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const deleted = await Category.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true },
    );
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Category not found" });
    }
    res.json({ success: true, message: "Category deactivated" });
  } catch (error) {
    next(error);
  }
};

const makeTaxonomyHandlers = (Model, entityName) => ({
  list: async (req, res, next) => {
    try {
      const items = await Model.find({ isActive: true }).sort({ order: 1, "name.en": 1 });
      res.json({ success: true, data: items });
    } catch (error) {
      next(error);
    }
  },
  create: async (req, res, next) => {
    try {
      const item = await Model.create(req.body);
      await recordAuditLog({
        actorId: req.user.id,
        actorRole: "admin",
        action: `${entityName.toLowerCase()}_created`,
        entityType: entityName,
        entityId: item._id,
        after: item.toObject(),
        req,
      });
      res.status(201).json({ success: true, data: item });
    } catch (error) {
      next(error);
    }
  },
  update: async (req, res, next) => {
    try {
      const item = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!item) {
        return res.status(404).json({ success: false, error: `${entityName} not found` });
      }
      res.json({ success: true, data: item });
    } catch (error) {
      next(error);
    }
  },
  remove: async (req, res, next) => {
    try {
      const item = await Model.findByIdAndUpdate(
        req.params.id,
        { isActive: false },
        { new: true },
      );
      if (!item) {
        return res.status(404).json({ success: false, error: `${entityName} not found` });
      }
      res.json({ success: true, message: `${entityName} deactivated` });
    } catch (error) {
      next(error);
    }
  },
});

export const cultureHandlers = makeTaxonomyHandlers(Culture, "Culture");
export const regionHandlers = makeTaxonomyHandlers(Region, "Region");
export const occasionHandlers = makeTaxonomyHandlers(Occasion, "Occasion");

export const getCollections = async (req, res, next) => {
  try {
    const collections = await Collection.find({ isActive: true })
      .populate("listings", "title titleAm price discountPrice rentalTerms images mode rating")
      .sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: collections });
  } catch (error) {
    next(error);
  }
};

export const getCollectionBySlug = async (req, res, next) => {
  try {
    const col = await Collection.findOne({ slug: req.params.slug, isActive: true }).populate({
      path: "listings",
      match: { isActive: true, moderationStatus: "approved" },
    });
    if (!col) {
      return res.status(404).json({ success: false, error: "Collection not found" });
    }
    res.json({ success: true, data: col });
  } catch (error) {
    next(error);
  }
};

export const getPublishedContent = async (req, res, next) => {
  try {
    const filter = { isPublished: true };
    if (req.query.type) filter.type = req.query.type;
    const items = await Content.find(filter).sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getContentBySlug = async (req, res, next) => {
  try {
    const item = await Content.findOne({ slug: req.params.slug, isPublished: true });
    if (!item) {
      return res.status(404).json({ success: false, error: "Content not found" });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};
