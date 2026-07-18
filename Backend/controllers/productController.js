import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

// GET /api/products  — list with pagination, filter, sort, search
export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(48, parseInt(req.query.limit) || 12);
    const { category, q, sort, minPrice, maxPrice, brand } = req.query;

    const filter = {};
    if (category && category !== "all") filter.category = category;
    if (brand) filter.brand = brand;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (q) filter.$text = { $search: q };

    let sortBy = { createdAt: -1 };
    if (sort === "price_asc") sortBy = { price: 1 };
    if (sort === "price_desc") sortBy = { price: -1 };
    if (sort === "rating") sortBy = { ratingsAvg: -1 };

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    res.json({
      products: items,
      page,
      totalPages: Math.ceil(total / limit),
      total,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/categories
export const getCategories = async (req, res, next) => {
  try {
    const categories = await Product.distinct("category");
    res.json({ categories });
  } catch (err) {
    next(err);
  }
};

// POST /api/products/recommended  { seenIds: [] }
// Personalized recommendations based on browsing history, prior orders, and
// purchase patterns for the logged-in user when available.
export const getRecommended = async (req, res, next) => {
  try {
    const ids = (req.body?.seenIds || [])
      .filter((id) => mongoose.isValidObjectId(id))
      .slice(0, 20);

    const userId = req.user?._id;
    let products = [];
    let reason = "Popular right now";

    if (userId) {
      const orders = await Order.find({ userId }).sort({ createdAt: -1 }).limit(10).lean();
      const purchasedIds = orders.flatMap((order) => order.items?.map((item) => item.productId) || []);
      const purchasedProducts = await Product.find({ _id: { $in: purchasedIds } }).select("category tags").lean();
      const preferredCats = [...new Set(purchasedProducts.map((p) => p.category))];
      const preferredTags = [...new Set(purchasedProducts.flatMap((p) => p.tags || []))];
      const seenProducts = await Product.find({ _id: { $in: ids } }).select("category tags").lean();
      const seenCats = [...new Set(seenProducts.map((p) => p.category))];
      const seenTags = [...new Set(seenProducts.flatMap((p) => p.tags || []))];

      const pool = await Product.find({
        _id: { $nin: [...ids, ...purchasedIds] },
        $or: [
          { category: { $in: [...preferredCats, ...seenCats] } },
          { tags: { $in: [...preferredTags, ...seenTags] } },
        ],
      })
        .sort({ ratingsAvg: -1 })
        .limit(12)
        .lean();

      if (pool.length >= 8) {
        products = pool;
        reason = "Based on your recent activity";
      }
    }

    if (products.length < 8) {
      const seenPool = await Product.find({ _id: { $in: ids } }).select("category tags").lean();
      const cats = [...new Set([...seenPool.map((s) => s.category), ...products.map((p) => p.category)])];
      const tags = [...new Set([...seenPool.flatMap((s) => s.tags || []), ...products.flatMap((p) => p.tags || [])])];

      const fallback = await Product.find({
        _id: { $nin: [...ids, ...products.map((p) => p._id)] },
        $or: [{ category: { $in: cats } }, { tags: { $in: tags } }],
      })
        .sort({ ratingsAvg: -1 })
        .limit(12);

      if (fallback.length > 0) {
        products = [...products, ...fallback].slice(0, 12);
        reason = products.length === 12 ? "Based on your browsing and purchases" : reason;
      }
    }

    if (products.length < 8) {
      const extra = await Product.find({ _id: { $nin: [...ids, ...products.map((p) => p._id)] } })
        .sort({ ratingsAvg: -1 })
        .limit(12 - products.length);
      products = [...products, ...extra].slice(0, 12);
      reason = products.length > 0 ? reason : "Popular right now";
    }

    res.json({ products, reason });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:id
export const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate("sellerId", "name");
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ product });
  } catch (err) {
    next(err);
  }
};

// POST /api/products  (seller/admin)
export const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create({ ...req.body, sellerId: req.user._id });
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
};

// PUT /api/products/:id  (owner seller/admin) — Row-level security
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });

    if (
      req.user.role !== "admin" &&
      product.sellerId?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "You can only edit your own products." });
    }

    Object.assign(product, req.body);
    await product.save();
    res.json({ product });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/products/:id  (owner seller/admin)
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });

    if (
      req.user.role !== "admin" &&
      product.sellerId?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "You can only delete your own products." });
    }

    await product.deleteOne();
    res.json({ message: "Product deleted." });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/seller/mine  (seller sees own listings, admin sees every listing on the platform)
export const getMyProducts = async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { sellerId: req.user._id };
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ products });
  } catch (err) {
    next(err);
  }
};
