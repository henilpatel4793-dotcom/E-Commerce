import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { catalogCache } from "../utils/cache.js";
import { imagesForCategory } from "../utils/bootstrapCatalog.js";

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Parse natural-language price hints such as "headphones under 2000" or "above 5000"
function parseSmartQuery(rawQuery = "") {
  let text = String(rawQuery).trim();
  let impliedMax = null;
  let impliedMin = null;

  const underMatch = text.match(/\b(?:under|below|less than|upto|up to)\s*₹?\s*(\d[\d,]*)\b/i);
  if (underMatch) {
    impliedMax = Number(underMatch[1].replace(/,/g, ""));
    text = text.replace(underMatch[0], " ").trim();
  }

  const overMatch = text.match(/\b(?:above|over|more than)\s*₹?\s*(\d[\d,]*)\b/i);
  if (overMatch) {
    impliedMin = Number(overMatch[1].replace(/,/g, ""));
    text = text.replace(overMatch[0], " ").trim();
  }

  // Strip filler words
  const STOP = new Set(["cheap", "best", "good", "for", "with", "the", "and", "show", "me", "find", "buy"]);
  const tokens = text
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP.has(t.toLowerCase()))
    .slice(0, 6);

  return { tokens, impliedMin, impliedMax };
}

function buildProductFilter(query) {
  const {
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    minDiscount,
    inStock,
    q,
  } = query;

  const filter = {};
  const andClauses = [];

  if (category && category !== "all") {
    filter.category = category;
  }

  if (brand) {
    const brands = String(brand)
      .split(",")
      .map((b) => b.trim())
      .filter(Boolean);
    if (brands.length === 1) filter.brand = brands[0];
    else if (brands.length > 1) filter.brand = { $in: brands };
  }

  const { tokens, impliedMin, impliedMax } = q ? parseSmartQuery(q) : { tokens: [], impliedMin: null, impliedMax: null };

  const effMin = minPrice !== undefined && minPrice !== "" ? Number(minPrice) : impliedMin;
  const effMax = maxPrice !== undefined && maxPrice !== "" ? Number(maxPrice) : impliedMax;

  if ((effMin !== null && !Number.isNaN(effMin)) || (effMax !== null && !Number.isNaN(effMax))) {
    filter.price = {};
    if (effMin !== null && !Number.isNaN(effMin)) filter.price.$gte = effMin;
    if (effMax !== null && !Number.isNaN(effMax)) filter.price.$lte = effMax;
  }

  if (minRating && Number(minRating) > 0) {
    filter.ratingsAvg = { $gte: Number(minRating) };
  }

  if (minDiscount && Number(minDiscount) > 0) {
    filter.discountPct = { $gte: Number(minDiscount) };
  }

  if (inStock === "true" || inStock === "1") {
    filter.stockQuantity = { $gt: 0 };
  }

  for (const tok of tokens) {
    // Handle simple plurals ("laptops" -> "laptop", "mobiles" -> "mobile")
    const stem = tok.length > 4 && tok.toLowerCase().endsWith("s") ? tok.slice(0, -1) : tok;
    const rx = new RegExp(escapeRegex(stem), "i");
    andClauses.push({
      $or: [{ title: rx }, { brand: rx }, { category: rx }, { tags: rx }],
    });
  }

  if (andClauses.length > 0) {
    filter.$and = andClauses;
  }

  return filter;
}

// GET /api/products — paginated, faceted, cached catalog browse & search
export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 24));
    const { sort } = req.query;

    const cacheKey = `list:${JSON.stringify({ ...req.query, page, limit })}`;
    const cached = catalogCache.get(cacheKey);
    if (cached) return res.json(cached);

    const filter = buildProductFilter(req.query);

    let sortBy = { ratingsAvg: -1, ratingsCount: -1 }; // "featured" default
    if (sort === "newest") sortBy = { createdAt: -1 };
    else if (sort === "price_asc") sortBy = { price: 1 };
    else if (sort === "price_desc") sortBy = { price: -1 };
    else if (sort === "rating") sortBy = { ratingsAvg: -1, ratingsCount: -1 };
    else if (sort === "discount") sortBy = { discountPct: -1, ratingsAvg: -1 };

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    const payload = {
      products: items,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      total,
    };

    catalogCache.set(cacheKey, payload, 20_000);
    res.json(payload);
  } catch (err) {
    next(err);
  }
};

// GET /api/products/facets — department counts, brand counts, and price range
export const getFacets = async (req, res, next) => {
  try {
    const { category, q } = req.query;
    const cacheKey = `facets:${category || "all"}:${q || ""}`;
    const cached = catalogCache.get(cacheKey);
    if (cached) return res.json(cached);

    const baseFilter = buildProductFilter({ q });
    const scopedFilter = buildProductFilter({ category, q });

    const [catAgg, brandAgg, priceAgg] = await Promise.all([
      Product.aggregate([
        ...(Object.keys(baseFilter).length ? [{ $match: baseFilter }] : []),
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Product.aggregate([
        ...(Object.keys(scopedFilter).length ? [{ $match: scopedFilter }] : []),
        { $match: { brand: { $ne: "" } } },
        { $group: { _id: "$brand", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 30 },
      ]),
      Product.aggregate([
        ...(Object.keys(scopedFilter).length ? [{ $match: scopedFilter }] : []),
        {
          $group: {
            _id: null,
            min: { $min: "$price" },
            max: { $max: "$price" },
            total: { $sum: 1 },
          },
        },
      ]),
    ]);

    const payload = {
      categories: catAgg.filter((c) => c._id).map((c) => ({ name: c._id, count: c.count })),
      brands: brandAgg.filter((b) => b._id).map((b) => ({ name: b._id, count: b.count })),
      priceRange: {
        min: priceAgg[0]?.min || 0,
        max: priceAgg[0]?.max || 100000,
      },
      totalProducts: priceAgg[0]?.total || 0,
    };

    catalogCache.set(cacheKey, payload, 30_000);
    res.json(payload);
  } catch (err) {
    next(err);
  }
};

// GET /api/products/categories
export const getCategories = async (req, res, next) => {
  try {
    const cached = catalogCache.get("categories:all");
    if (cached) return res.json(cached);

    const agg = await Product.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 }, sampleImage: { $first: { $arrayElemAt: ["$images", 0] } } } },
      { $sort: { count: -1, _id: 1 } },
    ]);

    const details = agg
      .filter((c) => c._id)
      .map((c) => ({ name: c._id, count: c.count, image: c.sampleImage || "" }));
    const payload = {
      categories: details.map((d) => d.name),
      details,
    };

    catalogCache.set("categories:all", payload, 45_000);
    res.json(payload);
  } catch (err) {
    next(err);
  }
};

// GET /api/products/suggest?q=...&category=...
export const getSuggestions = async (req, res, next) => {
  try {
    const raw = String(req.query.q || "").trim();
    const category = req.query.category;
    if (raw.length < 2) {
      return res.json({ products: [], categories: [], brands: [] });
    }

    const cacheKey = `suggest:${category || "all"}:${raw.toLowerCase()}`;
    const cached = catalogCache.get(cacheKey);
    if (cached) return res.json(cached);

    const rx = new RegExp(escapeRegex(raw), "i");
    const prodFilter = {
      ...(category && category !== "all" ? { category } : {}),
      $or: [{ title: rx }, { brand: rx }, { category: rx }],
    };

    const [products, cats, brands] = await Promise.all([
      Product.find(prodFilter)
        .sort({ ratingsCount: -1, ratingsAvg: -1 })
        .limit(6)
        .select("title brand category price mrp discountPct images")
        .lean(),
      Product.distinct("category", { category: rx }),
      Product.distinct("brand", { brand: rx }),
    ]);

    const payload = {
      products,
      categories: cats.slice(0, 4),
      brands: brands.slice(0, 4),
    };

    catalogCache.set(cacheKey, payload, 20_000);
    res.json(payload);
  } catch (err) {
    next(err);
  }
};

// GET /api/products/deals — top discounted in-stock deals
export const getDeals = async (req, res, next) => {
  try {
    const limit = Math.min(24, Math.max(4, parseInt(req.query.limit, 10) || 14));
    const cacheKey = `deals:${limit}`;
    const cached = catalogCache.get(cacheKey);
    if (cached) return res.json(cached);

    const deals = await Product.find({
      stockQuantity: { $gt: 0 },
      discountPct: { $gte: 15 },
    })
      .sort({ discountPct: -1, ratingsAvg: -1 })
      .limit(limit)
      .lean();

    const payload = { products: deals };
    catalogCache.set(cacheKey, payload, 30_000);
    res.json(payload);
  } catch (err) {
    next(err);
  }
};

// POST /api/products/by-ids  { ids: [] } — preserve caller order (Recently Viewed / Compare)
export const getProductsByIds = async (req, res, next) => {
  try {
    const ids = (req.body?.ids || [])
      .filter((id) => mongoose.isValidObjectId(id))
      .slice(0, 20);
    if (ids.length === 0) return res.json({ products: [] });

    const found = await Product.find({ _id: { $in: ids } }).lean();
    const map = new Map(found.map((p) => [String(p._id), p]));
    const ordered = ids.map((id) => map.get(String(id))).filter(Boolean);
    res.json({ products: ordered });
  } catch (err) {
    next(err);
  }
};

// POST /api/products/recommended  { seenIds: [] }
export const getRecommended = async (req, res, next) => {
  try {
    const ids = (req.body?.seenIds || [])
      .filter((id) => mongoose.isValidObjectId(id))
      .slice(0, 20);

    const userId = req.user?._id;
    let products = [];
    let reason = "Top rated across departments";

    if (userId) {
      const orders = await Order.find({ userId }).sort({ createdAt: -1 }).limit(10).lean();
      const purchasedIds = orders.flatMap((o) => o.items?.map((i) => i.productId) || []).filter(Boolean);
      const refIds = [...new Set([...purchasedIds.map(String), ...ids.map(String)])];

      if (refIds.length > 0) {
        const refProducts = await Product.find({ _id: { $in: refIds } }).select("category brand").lean();
        const cats = [...new Set(refProducts.map((p) => p.category))];
        const brands = [...new Set(refProducts.map((p) => p.brand).filter(Boolean))];

        const pool = await Product.find({
          _id: { $nin: refIds },
          stockQuantity: { $gt: 0 },
          $or: [{ category: { $in: cats } }, { brand: { $in: brands } }],
        })
          .sort({ ratingsAvg: -1, ratingsCount: -1 })
          .limit(12)
          .lean();

        if (pool.length >= 6) {
          products = pool;
          reason = "Inspired by your shopping & browsing";
        }
      }
    }

    if (products.length < 8 && ids.length > 0) {
      const seenProducts = await Product.find({ _id: { $in: ids } }).select("category brand").lean();
      const cats = [...new Set(seenProducts.map((s) => s.category))];
      const fallback = await Product.find({
        _id: { $nin: [...ids, ...products.map((p) => p._id)] },
        stockQuantity: { $gt: 0 },
        category: { $in: cats },
      })
        .sort({ ratingsAvg: -1 })
        .limit(12 - products.length)
        .lean();

      if (fallback.length > 0) {
        products = [...products, ...fallback].slice(0, 12);
        reason = "Related to items you've viewed";
      }
    }

    if (products.length < 8) {
      const extra = await Product.find({
        _id: { $nin: [...ids, ...products.map((p) => p._id)] },
        stockQuantity: { $gt: 0 },
      })
        .sort({ ratingsAvg: -1, ratingsCount: -1 })
        .limit(12 - products.length)
        .lean();
      products = [...products, ...extra].slice(0, 12);
    }

    res.json({ products, reason });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/:id
export const getProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Product not found." });
    }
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
    const body = { ...req.body, sellerId: req.user._id };
    if (!Array.isArray(body.images) || body.images.length === 0) {
      body.images = imagesForCategory(body.category || "Electronics", Date.now());
    }
    const product = await Product.create(body);
    catalogCache.clear();
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
};

// PUT /api/products/:id  (owner seller/admin)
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
    catalogCache.clear();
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
    catalogCache.clear();
    res.json({ message: "Product deleted." });
  } catch (err) {
    next(err);
  }
};

// GET /api/products/seller/mine — server-paginated & filterable for large catalogs
export const getMyProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 25));
    const { q, category, stock } = req.query;

    const ownerFilter = req.user.role === "admin" ? {} : { sellerId: req.user._id };
    const filter = { ...ownerFilter };

    if (category && category !== "all") filter.category = category;
    if (stock === "in_stock") filter.stockQuantity = { $gt: 0 };
    else if (stock === "low_stock") filter.stockQuantity = { $gt: 0, $lt: 10 };
    else if (stock === "out_of_stock") filter.stockQuantity = { $lte: 0 };

    if (q && String(q).trim()) {
      const rx = new RegExp(escapeRegex(String(q).trim()), "i");
      filter.$or = [{ title: rx }, { brand: rx }, { category: rx }];
    }

    const [products, total, totalAll, outOfStock, lowStock] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
      Product.countDocuments(ownerFilter),
      Product.countDocuments({ ...ownerFilter, stockQuantity: { $lte: 0 } }),
      Product.countDocuments({ ...ownerFilter, stockQuantity: { $gt: 0, $lt: 10 } }),
    ]);

    res.json({
      products,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      stats: {
        total: totalAll,
        outOfStock,
        lowStock,
        inStock: Math.max(0, totalAll - outOfStock),
      },
    });
  } catch (err) {
    next(err);
  }
};
