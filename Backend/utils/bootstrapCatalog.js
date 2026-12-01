import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import Coupon from "../models/Coupon.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const u = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=700&q=80`;

// Curated fast-CDN product photography pools per department
const PHOTO_POOLS = {
  Mobiles: [
    u("1511707171634-5f897ff02aa9"),
    u("1592899677977-9c10ca588bbd"),
    u("1598327105666-5b89351aff97"),
    u("1610945265064-0e34e5519bbf"),
  ],
  Laptops: [
    u("1496181133206-80ce9b88a853"),
    u("1517336714731-489689fd1ca8"),
    u("1525547719571-a2d4ac8945e2"),
    u("1588872657578-7efd1f1555ed"),
  ],
  Tablets: [
    u("1544244015-0df4b3ffc6b0"),
    u("1561154464-82e9adf32764"),
    u("1585790050230-5dd28404ccb9"),
  ],
  Wearables: [
    u("1523275335684-37898b6baf30"),
    u("1546868871-7041f2a55e12"),
    u("1579586337278-3befd40fd17a"),
    u("1508685096489-7aacd43bd3b1"),
  ],
  Audio: [
    u("1505740420928-5e560c06d30e"),
    u("1583394838336-acd977736f90"),
    u("1590658268037-6bf12165a8df"),
    u("1608043152269-423dbba4e7e1"),
  ],
  Televisions: [
    u("1593359677879-a4bb92f829d1"),
    u("1593784991095-a205069470b6"),
    u("1461151304267-38535e780c79"),
  ],
  "Home Appliances": [
    u("1556911220-bff31c812dba"),
    u("1584568694244-14fbdf83bd30"),
    u("1558317374-067fb5f30001"),
  ],
  "Kitchen Appliances": [
    u("1556909114-f6e7ad7d3136"),
    u("1585515320310-259814833e62"),
    u("1570222094114-d054a817e56b"),
  ],
  Gaming: [
    u("1606144042614-b2417e99c4e3"),
    u("1592840496694-26d035b52b48"),
    u("1612287230202-1ff1d85d1bdf"),
    u("1542751371-adc38448a05e"),
  ],
  "Cameras & Accessories": [
    u("1516035069371-29a1b244cc32"),
    u("1502920917128-1aa500764cbd"),
    u("1526170375885-4d8ecf77b99f"),
  ],
  "Computer Accessories": [
    u("1527864550417-7fd91fc51a46"),
    u("1587829741301-dc798b83add3"),
    u("1615663245857-ac93bb7c39e7"),
  ],
  "Electronics Accessories": [
    u("1583863788434-e58a36330cf0"),
    u("1609091839311-d5365f9ff1c5"),
    u("1625772452859-1c03d5bf1137"),
  ],
  Electronics: [
    u("1498049794561-7780e7231661"),
    u("1505740420928-5e560c06d30e"),
    u("1546868871-7041f2a55e12"),
    u("1527864550417-7fd91fc51a46"),
  ],
  Footwear: [
    u("1542291026-7eec264c27ff"),
    u("1606107557195-0e29a4b5b4aa"),
    u("1595950653106-6c9ebd614d3a"),
    u("1560769629-975ec94e6a86"),
  ],
  "Fashion Apparel": [
    u("1521572163474-6864f9cf17ab"),
    u("1434389677669-e08b4cac3105"),
    u("1591047139829-d91aecb6caea"),
    u("1489987707025-afc232f7ea0f"),
  ],
  Fashion: [
    u("1521572163474-6864f9cf17ab"),
    u("1542291026-7eec264c27ff"),
    u("1591047139829-d91aecb6caea"),
    u("1548036328-c9fa89d128fa"),
  ],
  Jewellery: [
    u("1515562141207-7a88fb7ce338"),
    u("1599643478518-a784e5dc4c8f"),
    u("1535632066927-ab7c9ab60908"),
  ],
  "Luggage & Bags": [
    u("1553062407-98eeb64c6a62"),
    u("1548036328-c9fa89d128fa"),
    u("1565026057447-bc90a3dceb87"),
  ],
  "Beauty & Personal Care": [
    u("1596462502278-27bfdc403348"),
    u("1522335789203-aabd1fc54bc9"),
    u("1571781926291-c477ebfd024b"),
  ],
  Beauty: [
    u("1596462502278-27bfdc403348"),
    u("1522335789203-aabd1fc54bc9"),
    u("1571781926291-c477ebfd024b"),
  ],
  "Health & Wellness": [
    u("1584308666744-24d5c474f2ae"),
    u("1550572017-edd951b55104"),
    u("1505576399279-565b52d4ac71"),
  ],
  Furniture: [
    u("1555041469-a586c61ea9bc"),
    u("1538688525198-9b88f6f53126"),
    u("1505693416388-ac5ce068fe85"),
  ],
  "Home Decor": [
    u("1513519245088-0e12902e5a38"),
    u("1586023492125-27b2c045efd7"),
    u("1507473885765-e6ed057f782c"),
  ],
  Home: [
    u("1555041469-a586c61ea9bc"),
    u("1513519245088-0e12902e5a38"),
    u("1586023492125-27b2c045efd7"),
  ],
  "Grocery & Gourmet": [
    u("1542838132-92c53300491e"),
    u("1506617420156-8e4536971650"),
    u("1559056199-641a0ac8b55e"),
  ],
  "Sports & Fitness": [
    u("1517836357463-d25dfeac3438"),
    u("1571019614242-c5c5dee9f50b"),
    u("1518611012118-696072aa579a"),
  ],
  Sports: [
    u("1517836357463-d25dfeac3438"),
    u("1571019614242-c5c5dee9f50b"),
    u("1518611012118-696072aa579a"),
  ],
  Books: [
    u("1544947950-fa07a98d237f"),
    u("1512820790803-83ca734da794"),
    u("1495446815901-a7297e633e8d"),
  ],
  Stationery: [
    u("1456735190827-d1262f71b8a3"),
    u("1583485088034-697b5bc54ccd"),
    u("1517842645767-c639042777db"),
  ],
  "Toys & Games": [
    u("1558060370-d644479cb6f7"),
    u("1596461404969-9ae70f2830c1"),
    u("1566576912321-d58ddd7a6088"),
  ],
  "Baby Care": [
    u("1515488042361-ee00e0ddd4e4"),
    u("1522771930-78848d9293e8"),
  ],
  "Pet Supplies": [
    u("1583337130417-3346a1be7dee"),
    u("1601758228041-f3b2795255f1"),
  ],
  Automotive: [
    u("1492144534655-ae79c964c9d7"),
    u("1503376780353-7e6692767b70"),
  ],
};

const DEFAULT_POOL = [
  u("1523275335684-37898b6baf30"),
  u("1505740420928-5e560c06d30e"),
  u("1542291026-7eec264c27ff"),
];

export function imagesForCategory(category, seed = 0) {
  const pool = PHOTO_POOLS[category] || DEFAULT_POOL;
  const start = Math.abs(Number(seed) || 0) % pool.length;
  const ordered = [];
  for (let i = 0; i < pool.length; i++) {
    ordered.push(pool[(start + i) % pool.length]);
  }
  return ordered;
}

// Deterministic pseudo-random helper so seeded prices/ratings are stable
function seededNumber(seed, min, max) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  const frac = x - Math.floor(x);
  return min + frac * (max - min);
}

const DESC_TEMPLATES = [
  (title, brand, cat) =>
    `${title} by ${brand} delivers dependable everyday performance in ${cat}. Built with durable materials, quality-tested components, and backed by hassle-free returns.`,
  (title, brand, cat) =>
    `Upgrade your ${cat.toLowerCase()} experience with the ${title} from ${brand}. Engineered for reliability, value, and fast doorstep delivery.`,
  (title, brand, cat) =>
    `A top-rated ${cat} pick from ${brand}. ${title} combines practical design, long-lasting build quality, and manufacturer warranty support.`,
  (title, brand, cat) =>
    `Authentic ${brand} ${title} in ${cat}. Carefully inspected for quality assurance and eligible for free delivery and easy 7-day replacement.`,
];

const HIGHLIGHTS_BY_CAT = {
  Mobiles: [
    "High-brightness display with smooth refresh rate",
    "All-day battery with fast USB-C charging support",
    "5G ready connectivity & dual SIM support",
    "1-year manufacturer warranty for device",
  ],
  Laptops: [
    "Fast NVMe SSD storage & responsive multitasking",
    "Crisp anti-glare display ideal for work & study",
    "Backlit keyboard, Wi-Fi 6 & full-day battery life",
    "1-year onsite manufacturer warranty",
  ],
  Audio: [
    "Rich balanced sound signature with deep bass",
    "Low-latency Bluetooth wireless connectivity",
    "Ergonomic lightweight comfort for extended listening",
    "Built-in microphone for clear voice calls",
  ],
};

function buildHighlights(brand, category) {
  return (
    HIGHLIGHTS_BY_CAT[category] || [
      `Genuine ${brand} product with quality assurance`,
      `Top-rated selection in ${category}`,
      "Eligible for Free Delivery & Cash on Delivery",
      "Easy 7-day replacement / return policy",
    ]
  );
}

const DEFAULT_COUPONS = [
  {
    code: "WELCOME10",
    description: "10% instant discount up to ₹500 on orders above ₹999",
    type: "percent",
    value: 10,
    minOrder: 999,
    maxDiscount: 500,
    active: true,
  },
  {
    code: "SAVE200",
    description: "Flat ₹200 off on orders above ₹1,999",
    type: "flat",
    value: 200,
    minOrder: 1999,
    maxDiscount: 200,
    active: true,
  },
  {
    code: "MEGA15",
    description: "15% off up to ₹1,500 on orders above ₹4,999",
    type: "percent",
    value: 15,
    minOrder: 4999,
    maxDiscount: 1500,
    active: true,
  },
  {
    code: "FREESHIP",
    description: "Free standard delivery on any order amount",
    type: "freeship",
    value: 49,
    minOrder: 0,
    maxDiscount: 49,
    active: true,
  },
];

const SAMPLE_REVIEWS = [
  {
    title: "Excellent value for money",
    rating: 5,
    comment: "Genuine product, arrived well packed and works exactly as described. Very happy with the quality.",
  },
  {
    title: "Solid build and fast delivery",
    rating: 4,
    comment: "Good build quality for the price point. Packaging was neat and delivery was right on schedule.",
  },
  {
    title: "Highly recommended!",
    rating: 5,
    comment: "Using this daily for two weeks now — smooth performance and matches all listed specifications.",
  },
];

export async function ensureCatalogSeeded({ force = false } = {}) {
  const existingCount = await Product.countDocuments();
  if (!force && existingCount >= 500) {
    // Ensure coupons exist even on existing databases
    const couponCount = await Coupon.countDocuments();
    if (couponCount === 0) {
      await Coupon.insertMany(DEFAULT_COUPONS).catch(() => {});
    }
    return { skipped: true, products: existingCount };
  }

  if (force) {
    await Promise.all([
      Product.deleteMany({}),
      Review.deleteMany({}),
      Coupon.deleteMany({}),
    ]);
  }

  // Ensure demo accounts exist
  const ensureUser = async (name, email, password, role, addresses = []) => {
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({ name, email, role, addresses });
      await user.setPassword(password);
      await user.save();
    }
    return user;
  };

  const [admin, seller, customer] = await Promise.all([
    ensureUser("ShopZone Admin", "admin@shop.com", "admin1234", "admin"),
    ensureUser("Cloudtail Retail Pvt Ltd", "seller@shop.com", "seller1234", "seller"),
    ensureUser("Aarav Patel", "customer@shop.com", "customer1234", "customer", [
      {
        fullName: "Aarav Patel",
        label: "Home",
        line1: "42 Navrangpura Cross Road, Near Law Garden",
        city: "Ahmedabad",
        state: "Gujarat",
        pincode: "380009",
        phone: "9876543210",
        isDefault: true,
      },
    ]),
  ]);

  // Load the 1,077-product Amazon catalog JSON
  const importPath = path.join(__dirname, "data/products_import.json");
  const rawItems = JSON.parse(fs.readFileSync(importPath, "utf-8"));

  const docs = rawItems.map((it, idx) => {
    const seed = Number(it.sku) || idx + 1;
    const markup = 1.12 + seededNumber(seed, 0, 0.32);
    const mrp = Math.max(it.price + 50, Math.round((it.price * markup) / 10) * 10);
    const discountPct = Math.round(((mrp - it.price) / mrp) * 100);
    const ratingsAvg = Math.round(seededNumber(seed + 7, 3.7, 4.9) * 10) / 10;
    const ratingsCount = Math.floor(seededNumber(seed + 13, 18, 1450));
    const stockQuantity = Math.floor(seededNumber(seed + 29, 4, 140));
    const descFn = DESC_TEMPLATES[idx % DESC_TEMPLATES.length];
    const titleTokens = String(it.title)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 5);

    return {
      sellerId: seller._id,
      sku: it.sku,
      title: it.title,
      description: descFn(it.title, it.brand, it.category),
      highlights: buildHighlights(it.brand, it.category),
      price: it.price,
      mrp,
      discountPct,
      category: it.category,
      brand: it.brand,
      stockQuantity,
      images: imagesForCategory(it.category, idx),
      tags: [...new Set([it.brand.toLowerCase(), it.category.toLowerCase(), ...titleTokens])],
      ratingsAvg,
      ratingsCount,
      createdAt: new Date(Date.now() - idx * 3600_000),
      updatedAt: new Date(),
    };
  });

  // Bulk insert in batches of 300 for fast startup and low memory spikes
  const BATCH_SIZE = 300;
  const insertedProducts = [];
  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    const res = await Product.insertMany(batch, { ordered: false }).catch(async () => {
      // If partial SKUs already existed, upsert remaining
      for (const doc of batch) {
        await Product.findOneAndUpdate({ sku: doc.sku }, { $set: doc }, { upsert: true });
      }
      return [];
    });
    if (Array.isArray(res)) insertedProducts.push(...res);
  }

  // Seed default coupons
  for (const c of DEFAULT_COUPONS) {
    await Coupon.findOneAndUpdate({ code: c.code }, { $set: c }, { upsert: true });
  }

  // Add sample verified reviews on top-featured products
  const sampleTargets = insertedProducts.slice(0, 18);
  const reviewDocs = [];
  sampleTargets.forEach((prod, i) => {
    const tpl = SAMPLE_REVIEWS[i % SAMPLE_REVIEWS.length];
    reviewDocs.push({
      productId: prod._id,
      userId: customer._id,
      userName: customer.name,
      title: tpl.title,
      rating: tpl.rating,
      comment: tpl.comment,
      verifiedPurchase: true,
    });
  });
  if (reviewDocs.length > 0) {
    await Review.insertMany(reviewDocs, { ordered: false }).catch(() => {});
  }

  const totalProducts = await Product.countDocuments();
  console.log(
    `✅ Catalog ready: ${totalProducts} products across 28 departments | Demo accounts: customer@shop.com, seller@shop.com, admin@shop.com`
  );
  return { skipped: false, products: totalProducts, adminId: admin._id };
}
