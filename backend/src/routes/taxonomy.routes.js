import express from "express";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  cultureHandlers,
  regionHandlers,
  occasionHandlers,
  getCollections,
  getCollectionBySlug,
  getPublishedContent,
  getContentBySlug,
} from "../controllers/taxonomy.controller.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

export const categoryRouter = express.Router();
categoryRouter.get("/", getCategories);
categoryRouter.post("/", authenticate, requireAdmin, createCategory);
categoryRouter.put("/:id", authenticate, requireAdmin, updateCategory);
categoryRouter.delete("/:id", authenticate, requireAdmin, deleteCategory);

const makeRouter = (h) => {
  const r = express.Router();
  r.get("/", h.list);
  r.post("/", authenticate, requireAdmin, h.create);
  r.put("/:id", authenticate, requireAdmin, h.update);
  r.delete("/:id", authenticate, requireAdmin, h.remove);
  return r;
};

export const cultureRouter = makeRouter(cultureHandlers);
export const regionRouter = makeRouter(regionHandlers);
export const occasionRouter = makeRouter(occasionHandlers);

export const collectionRouter = express.Router();
collectionRouter.get("/", getCollections);
collectionRouter.get("/:slug", getCollectionBySlug);

export const contentRouter = express.Router();
contentRouter.get("/", getPublishedContent);
contentRouter.get("/:slug", getContentBySlug);
