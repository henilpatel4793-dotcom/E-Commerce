import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import Order from "../models/Order.js";

// Real, keyword-matched photos from LoremFlickr (Flickr Creative Commons).
// Each product gets 6 different images (like Flipkart's gallery).
const imgs = (kw) =>
  Array.from(
    { length: 6 },
    (_, i) => `https://loremflickr.com/600/600/${kw}?lock=${i + 1}`
  );

// [title, brand, price, mrp, stock, imageKeyword, tags[], description]
const DATA = {
  Electronics: [
    ["Wireless Noise-Cancelling Headphones", "SoundMax", 2999, 4999, 40, "headphones", ["audio", "wireless", "bluetooth"], "Immersive sound with active noise cancellation and 30-hour battery life."],
    ["Smart Fitness Watch", "Pulse", 1999, 3499, 55, "smartwatch", ["watch", "fitness", "wearable"], "Track heart rate, steps and sleep on a vibrant always-on display."],
    ["1080p HD Webcam with Mic", "ClearView", 1299, 1999, 30, "webcam", ["webcam", "camera", "wfh"], "Crystal-clear video calls with auto light correction and dual mics."],
    ["Portable Bluetooth Speaker", "SoundMax", 1499, 2499, 60, "speaker", ["speaker", "bluetooth", "audio"], "Punchy bass, waterproof body and 12 hours of non-stop music."],
    ["65W Fast USB-C Charger", "Volt", 999, 1499, 80, "charger", ["charger", "usb-c"], "Charge laptops and phones at lightning speed with GaN technology."],
    ["True Wireless Earbuds", "SoundMax", 1799, 2999, 70, "earbuds", ["earbuds", "tws", "audio"], "Snug-fit earbuds with deep bass and a pocket charging case."],
    ["Mechanical Gaming Keyboard", "Vortex", 2499, 3999, 35, "keyboard", ["keyboard", "gaming", "rgb"], "Tactile RGB mechanical keyboard built for fast, precise gaming."],
    ["Wireless Gaming Mouse", "Vortex", 1199, 1999, 50, "mouse", ["mouse", "gaming", "computer"], "Ultra-light wireless mouse with a high-precision sensor."],
    ['27" 4K UHD Monitor', "ClearView", 18999, 24999, 18, "monitor", ["monitor", "4k", "display"], "Stunning 4K colour-accurate display for work and entertainment."],
    ["Power Bank 20000mAh", "Volt", 1599, 2499, 65, "powerbank", ["powerbank", "battery"], "High-capacity power bank with dual fast-charging ports."],
    ["Smartphone Tripod Stand", "ClearView", 699, 1199, 45, "tripod", ["tripod", "stand"], "Flexible tripod with remote for steady photos and videos."],
    ["Smart WiFi LED Bulb", "Lumos", 499, 899, 90, "lightbulb", ["smart", "led", "light"], "16M-colour smart bulb controllable from your phone or voice."],
    ["4K Camera Drone", "SkyView", 6999, 9999, 15, "drone", ["drone", "camera", "fpv"], "Compact drone with 4K camera and smart return-to-home."],
    ['10" Android Tablet', "Pulse", 12999, 16999, 22, "tablet", ["tablet", "android"], "Slim tablet with a crisp display, perfect for media and notes."],
    ["4K Action Camera", "SkyView", 8999, 12999, 25, "actioncamera", ["camera", "action", "4k"], "Waterproof action cam with stabilisation for every adventure."],
    ["Wireless Charging Pad", "Volt", 899, 1499, 75, "wireless,charger", ["wireless", "charger"], "Sleek Qi charging pad — just place your phone and charge."],
  ],
  Fashion: [
    ["Men's Running Shoes", "Strider", 1799, 2999, 50, "running,shoes", ["shoes", "running", "men"], "Lightweight cushioned running shoes built for daily miles."],
    ["Women's Casual Sneakers", "Strider", 1599, 2499, 45, "sneakers", ["sneakers", "casual", "women"], "Trendy everyday sneakers with a breathable knit upper."],
    ["Classic Cotton T-Shirt", "UrbanThread", 499, 899, 120, "tshirt", ["tshirt", "cotton", "unisex"], "Soft 100% cotton tee in a relaxed, everyday fit."],
    ["Slim Fit Denim Jeans", "UrbanThread", 1299, 2199, 70, "jeans", ["jeans", "denim", "men"], "Stretchable slim-fit jeans that move with you all day."],
    ["Leather Analog Wristwatch", "Tempo", 1899, 3499, 35, "watch", ["watch", "leather", "accessory"], "Minimal dial with a genuine leather strap for a timeless look."],
    ["Women's Handbag", "Belle", 1499, 2999, 40, "handbag", ["handbag", "bag", "women"], "Spacious faux-leather handbag with an elegant finish."],
    ["Men's Formal Shirt", "UrbanThread", 899, 1599, 80, "shirt", ["shirt", "formal", "men"], "Crisp wrinkle-resistant shirt for office and occasions."],
    ["UV-Protection Sunglasses", "Belle", 799, 1499, 60, "sunglasses", ["sunglasses", "uv"], "Stylish polarised shades with full UV400 protection."],
    ["Hooded Sweatshirt", "UrbanThread", 1099, 1899, 55, "hoodie", ["hoodie", "winter"], "Cosy fleece-lined hoodie for chilly days and casual looks."],
    ["Women's Ethnic Kurta", "Saira", 999, 1799, 50, "kurta", ["kurta", "ethnic", "women"], "Elegant printed kurta crafted from breathable cotton."],
    ["Genuine Leather Belt", "Tempo", 599, 999, 90, "belt", ["belt", "leather"], "Classic leather belt with a sturdy alloy buckle."],
    ["Sports Cap", "Strider", 399, 699, 100, "cap", ["cap", "hat"], "Adjustable cotton cap with a breathable, sporty design."],
    ["Travel Backpack", "Belle", 1299, 2199, 45, "backpack", ["backpack", "bag", "travel"], "Durable backpack with a padded laptop sleeve and many pockets."],
    ["Floral Summer Dress", "Saira", 1199, 1999, 40, "dress", ["dress", "floral", "women"], "Flowy floral dress, light and breezy for warm days."],
    ["Men's Casual Sandals", "Strider", 899, 1499, 60, "sandals", ["sandals", "men"], "Comfortable everyday sandals with a cushioned footbed."],
    ["Wool Winter Scarf", "Saira", 499, 899, 70, "scarf", ["scarf", "winter"], "Soft warm scarf that adds cosy style to any outfit."],
  ],
  Home: [
    ["Ceramic Coffee Mug Set (4)", "Hearth", 799, 1299, 90, "coffee,mug", ["mug", "coffee", "kitchen"], "Set of four microwave-safe ceramic mugs in pastel tones."],
    ["Non-Stick Cookware Set", "Hearth", 2499, 3999, 25, "cookware", ["cookware", "kitchen"], "5-piece induction-friendly non-stick cookware set."],
    ["Cotton Bedsheet King Size", "DreamRest", 1199, 1999, 60, "bedsheet", ["bedsheet", "bedroom"], "Soft 200TC cotton bedsheet with two pillow covers."],
    ["LED Desk Lamp", "Lumos", 899, 1499, 70, "desk,lamp", ["lamp", "led", "study"], "Adjustable LED lamp with 3 brightness modes and USB charging."],
    ["Designer Wall Clock", "Hearth", 699, 1199, 55, "wallclock", ["clock", "decor"], "Silent-sweep wall clock that elevates any room."],
    ["Throw Pillow Set (2)", "DreamRest", 899, 1499, 65, "cushion", ["pillow", "cushion"], "Plush decorative cushions to refresh your sofa or bed."],
    ["Woven Storage Basket", "Hearth", 599, 999, 80, "basket", ["basket", "storage"], "Handwoven basket for tidy, stylish storage anywhere."],
    ["Scented Candle Set (3)", "Aroma", 749, 1299, 70, "candle", ["candle", "decor"], "Long-burning soy candles in calming signature scents."],
    ["Indoor Plant with Pot", "Verde", 499, 899, 85, "plant,pot", ["plant", "pot"], "Easy-care indoor plant in a minimal ceramic pot."],
    ["Dinner Plate Set (6)", "Hearth", 1299, 2199, 40, "plate", ["plate", "dinnerware"], "Chip-resistant dinner plates for everyday dining."],
    ["Framed Wall Art", "Decor", 999, 1799, 50, "painting", ["art", "frame", "decor"], "Modern framed print to bring colour to your walls."],
    ["Electric Kettle 1.5L", "Volt", 1099, 1699, 60, "kettle", ["kettle", "kitchen"], "Fast-boil stainless steel kettle with auto shut-off."],
    ["Bath Towel Set (2)", "DreamRest", 899, 1499, 70, "towel", ["towel", "bath"], "Ultra-soft, highly absorbent cotton bath towels."],
    ["Soft Floor Rug", "Decor", 1899, 2999, 30, "rug", ["rug", "carpet"], "Plush anti-skid rug that adds warmth to any space."],
    ["Bagless Vacuum Cleaner", "Hearth", 4999, 7999, 20, "vacuum", ["vacuum", "cleaning"], "Powerful suction vacuum with reusable HEPA filter."],
    ["Blackout Curtain Set", "DreamRest", 1399, 2299, 45, "curtain", ["curtain", "decor"], "Room-darkening curtains for better sleep and privacy."],
  ],
  Beauty: [
    ["Vitamin C Face Serum", "Glow", 599, 999, 100, "serum,skincare", ["serum", "skincare"], "Brightening serum that fades dark spots and boosts radiance."],
    ["Matte Lipstick Set (3)", "Glow", 749, 1199, 80, "lipstick", ["lipstick", "makeup"], "Long-lasting matte lipsticks in three everyday shades."],
    ["Professional Hair Dryer", "Sleek", 1299, 1999, 40, "hairdryer", ["hairdryer", "grooming"], "Fast-drying ionic hair dryer with multiple heat settings."],
    ["Eau de Parfum 100ml", "Aroma", 1499, 2499, 50, "perfume", ["perfume", "fragrance"], "Long-lasting signature fragrance with fresh, woody notes."],
    ["Hydrating Face Moisturizer", "Glow", 449, 799, 90, "skincare,cream", ["cream", "skincare"], "Lightweight daily moisturiser for soft, supple skin."],
    ["Makeup Brush Set (12)", "Glow", 699, 1199, 60, "makeup,brush", ["brush", "makeup"], "Soft synthetic brush set for flawless application."],
    ["Sunscreen SPF 50", "Glow", 399, 699, 110, "sunscreen", ["sunscreen", "skincare"], "Non-greasy broad-spectrum sun protection for daily use."],
    ["Nail Polish Kit", "Glow", 549, 899, 75, "nailpolish", ["nail", "makeup"], "Glossy, quick-dry nail colours in a curated kit."],
    ["Cordless Beard Trimmer", "Sleek", 1199, 1899, 45, "trimmer", ["trimmer", "grooming"], "Precision beard trimmer with multiple length combs."],
    ["Eyeshadow Palette", "Glow", 899, 1499, 55, "eyeshadow,makeup", ["eyeshadow", "makeup"], "Highly pigmented matte and shimmer shades in one palette."],
    ["Gentle Facial Cleanser", "Glow", 349, 599, 100, "facewash", ["facewash", "skincare"], "Daily cleanser that removes impurities without drying."],
    ["Ceramic Hair Straightener", "Sleek", 1599, 2499, 35, "straightener", ["straightener", "grooming"], "Even-heat ceramic plates for sleek, frizz-free hair."],
    ["Nourishing Body Lotion", "Aroma", 299, 499, 120, "lotion", ["lotion", "skincare"], "24-hour moisture body lotion for smooth, glowing skin."],
    ["Kajal & Eyeliner Combo", "Glow", 299, 499, 95, "eyeliner", ["eyeliner", "makeup"], "Smudge-proof intense black kajal and liner duo."],
    ["Men's Grooming Kit", "Sleek", 1299, 2199, 40, "grooming", ["grooming", "shaving"], "Complete grooming kit for a clean, sharp look."],
    ["Tinted Lip Balm Set", "Glow", 249, 399, 130, "lipbalm", ["lipbalm", "makeup"], "Moisturising tinted lip balms for soft, kissable lips."],
  ],
  Sports: [
    ["Anti-Slip Yoga Mat", "FlexFit", 699, 1199, 65, "yoga,mat", ["yoga", "fitness"], "6mm cushioned anti-slip mat for yoga and home workouts."],
    ["Adjustable Dumbbell 10kg", "FlexFit", 1599, 2499, 40, "dumbbell", ["dumbbell", "gym"], "Space-saving adjustable dumbbell for strength training."],
    ["English Willow Cricket Bat", "ProPlay", 1299, 2199, 35, "cricket,bat", ["cricket", "bat"], "Well-balanced cricket bat with a powerful sweet spot."],
    ["Football Size 5", "ProPlay", 799, 1299, 60, "football,soccer", ["football", "soccer"], "Durable match football with great grip and flight."],
    ["Speed Skipping Rope", "FlexFit", 299, 499, 100, "jumprope", ["skipping", "cardio"], "Tangle-free speed rope for high-intensity cardio."],
    ["Resistance Band Set (5)", "FlexFit", 599, 999, 70, "resistance,fitness", ["resistance", "gym"], "Five-level resistance bands for full-body workouts."],
    ["Badminton Racket Set (2)", "ProPlay", 1099, 1799, 50, "badminton", ["badminton", "racket"], "Lightweight rackets with shuttlecocks — ready to play."],
    ["Padded Gym Gloves", "FlexFit", 449, 799, 80, "gym,gloves", ["gloves", "gym"], "Anti-slip padded gloves for a secure, blister-free grip."],
    ["Cycling Helmet", "RideOn", 1299, 1999, 40, "cycling,helmet", ["helmet", "cycling"], "Aerodynamic vented helmet with adjustable secure fit."],
    ["Sports Water Bottle 1L", "FlexFit", 399, 699, 110, "bottle,sport", ["bottle", "hydration"], "Leak-proof BPA-free bottle for gym and outdoors."],
    ["Tennis Racket", "ProPlay", 1899, 2999, 30, "tennis,racket", ["tennis", "racket"], "Graphite tennis racket balancing power and control."],
    ["Basketball Size 7", "ProPlay", 999, 1599, 45, "basketball", ["basketball"], "Durable indoor/outdoor basketball with superb grip."],
    ["Foldable Treadmill", "FlexFit", 18999, 27999, 12, "treadmill", ["treadmill", "cardio"], "Motorised foldable treadmill with multiple workout modes."],
    ["Boxing Gloves", "ProPlay", 1199, 1899, 40, "boxing,gloves", ["boxing", "gloves"], "Shock-absorbing gloves for bag work and sparring."],
    ["Running Shorts", "FlexFit", 599, 999, 85, "running,shorts", ["shorts", "running"], "Quick-dry breathable shorts with a zip pocket."],
    ["Dumbbell Set 20kg", "FlexFit", 2999, 4499, 25, "weights,gym", ["weights", "gym"], "Complete adjustable dumbbell set for serious training."],
  ],
  Books: [
    ["The Art of Focus", "InkHouse", 349, 599, 110, "book", ["book", "productivity"], "A practical guide to deep work and lasting concentration."],
    ["Cooking Made Simple", "InkHouse", 449, 699, 75, "cookbook", ["cookbook", "recipe"], "100 easy everyday recipes for beginners and busy cooks."],
    ["Tiny Habits, Big Results", "InkHouse", 399, 599, 95, "book,reading", ["selfhelp", "habits"], "Build life-changing habits with small, consistent steps."],
    ["Midnight Mystery", "PageTurner", 299, 499, 80, "novel", ["novel", "thriller"], "A gripping page-turner full of twists till the last line."],
    ["Kids Story Collection", "InkHouse", 499, 799, 70, "childrensbook", ["kids", "stories"], "A treasury of bedtime tales children will adore."],
    ["Business Strategy Guide", "InkHouse", 549, 899, 60, "book,business", ["business", "strategy"], "Frameworks and case studies to grow any business."],
    ["Science Encyclopedia", "InkHouse", 899, 1499, 40, "encyclopedia", ["science", "reference"], "An illustrated journey through the wonders of science."],
    ["Whispers — Poetry", "PageTurner", 249, 399, 90, "poetry,book", ["poetry"], "A heartfelt collection of modern poems on love and life."],
    ["The Growth Mindset", "InkHouse", 399, 649, 85, "selfhelp,book", ["selfhelp", "mindset"], "Rewire your thinking for resilience and success."],
    ["Echoes of History", "PageTurner", 449, 749, 55, "history,book", ["history", "fiction"], "A sweeping historical novel set across generations."],
    ["Travel Photography", "InkHouse", 999, 1599, 35, "photography,book", ["photography", "travel"], "Stunning images and tips to capture the world beautifully."],
    ["Coding for Beginners", "InkHouse", 599, 999, 65, "programming,book", ["coding", "programming"], "Start your programming journey with clear, simple lessons."],
    ["The Artist's Sketchbook", "PageTurner", 299, 499, 75, "sketchbook", ["art", "drawing"], "Premium blank sketchbook for artists of every level."],
    ["Realm of Dragons", "PageTurner", 499, 799, 50, "fantasy,book", ["fantasy", "epic"], "An epic fantasy adventure across magical kingdoms."],
    ["Healthy Plates", "InkHouse", 549, 899, 60, "cookbook,healthy", ["cookbook", "health"], "Wholesome, balanced recipes for everyday wellbeing."],
    ["Money Matters", "InkHouse", 449, 749, 70, "finance,book", ["finance", "money"], "A beginner-friendly guide to saving and investing."],
  ],
};

// Extra products from ankit.txt — [title, brand, price, stock, imageKeyword, tags[], desc]
// MRP is auto-computed (~1.4x) to show a discount.
const EXTRA = {
  Beauty: [
    ["Matte Red Lipstick", "Glow", 499, 90, "lipstick", ["lipstick", "makeup"], "Long-lasting, smudge-proof matte finish."],
    ["Vitamin C Face Serum (Glow)", "Glow", 699, 80, "serum,skincare", ["serum", "skincare"], "Brightening serum for glowing skin."],
    ["Hydrating Moisturizer", "Glow", 550, 85, "moisturizer,cream", ["moisturizer", "skincare"], "24-hour hydration for dry and normal skin."],
    ["SPF 50 Sunscreen Cream", "Glow", 450, 100, "sunscreen", ["sunscreen", "skincare"], "Non-greasy UV protection cream."],
    ["Waterproof Liquid Eyeliner", "Glow", 299, 110, "eyeliner", ["eyeliner", "makeup"], "Waterproof black eyeliner with a precision tip."],
    ["Charcoal Face Wash", "Glow", 320, 95, "facewash", ["facewash", "skincare"], "Deep cleanses pores and removes pollution."],
    ["Hair Repair Shampoo", "Sleek", 480, 80, "shampoo", ["shampoo", "haircare"], "Sulfate-free shampoo for damaged hair."],
    ["Luxury Rose Perfume", "Aroma", 1299, 50, "perfume", ["perfume", "fragrance"], "Premium floral fragrance for women."],
    ["Pure Aloe Vera Gel", "Glow", 199, 130, "aloevera", ["aloevera", "skincare"], "Pure aloe extract for skin and hair soothing."],
    ["Nail Polish Combo (3)", "Glow", 399, 90, "nailpolish", ["nail", "makeup"], "Set of 3 pastel shades with a glossy finish."],
  ],
  Books: [
    ["Atomic Habits", "InkHouse", 399, 120, "book", ["book", "selfhelp"], "Tiny changes, remarkable results by James Clear."],
    ["Sapiens", "PageTurner", 499, 90, "book,history", ["book", "history"], "A brief history of humankind by Yuval Noah Harari."],
    ["Rich Dad Poor Dad", "InkHouse", 350, 100, "book,money", ["book", "finance"], "What the rich teach their kids about money."],
    ["The Psychology of Money", "InkHouse", 299, 110, "book,finance", ["book", "finance"], "Timeless lessons on wealth, greed, and happiness."],
    ["Deep Work", "InkHouse", 450, 85, "book", ["book", "productivity"], "Rules for focused success in a distracted world."],
    ["1984 by George Orwell", "PageTurner", 250, 95, "book,novel", ["book", "fiction"], "Classic dystopian social science fiction."],
    ["Clean Code", "InkHouse", 999, 60, "book,programming", ["book", "programming"], "A handbook of agile software craftsmanship."],
    ["Harry Potter Box Set", "PageTurner", 2499, 30, "books", ["book", "fantasy"], "Complete 7-book collection by J.K. Rowling."],
    ["Ikigai", "InkHouse", 320, 100, "book", ["book", "selfhelp"], "The Japanese secret to a long and happy life."],
    ["Dune", "PageTurner", 550, 70, "book,scifi", ["book", "scifi"], "Epic science fiction masterpiece by Frank Herbert."],
  ],
  Electronics: [
    ["Smartphone Pro Max", "Pulse", 45999, 25, "smartphone", ["smartphone", "mobile"], "6.7-inch AMOLED display with 128GB storage."],
    ["14-inch Laptop", "ClearView", 55000, 18, "laptop", ["laptop", "computer"], "Lightweight laptop with 16GB RAM & 512GB SSD."],
    ["ANC Wireless Earbuds", "SoundMax", 2499, 60, "earbuds", ["earbuds", "audio"], "Active noise cancellation and premium bass."],
    ["50-inch 4K Smart TV", "ClearView", 32999, 15, "television", ["tv", "television"], "50-inch Ultra HD Smart LED TV."],
    ["Portable Bluetooth Speaker (IPX7)", "SoundMax", 1299, 70, "speaker", ["speaker", "audio"], "IPX7 waterproof speaker with 12h playtime."],
    ["20000mAh Fast Power Bank", "Volt", 1099, 80, "powerbank", ["powerbank", "battery"], "Fast charging power bank with dual outputs."],
    ["RGB Mechanical Gaming Keyboard", "Vortex", 2599, 40, "keyboard", ["keyboard", "gaming"], "RGB backlit keyboard with blue switches."],
    ["Wireless Gaming Mouse (DPI)", "Vortex", 999, 60, "mouse", ["mouse", "gaming"], "Ergonomic mouse with adjustable DPI settings."],
    ["Smartwatch Series X", "Pulse", 3499, 50, "smartwatch", ["watch", "wearable"], "AMOLED display with calling and fitness tracking."],
    ["10-inch HD Tablet", "Pulse", 15999, 22, "tablet", ["tablet", "android"], "HD display tablet perfect for media and reading."],
  ],
  Fashion: [
    ["Men's White T-Shirt", "UrbanThread", 499, 120, "tshirt", ["tshirt", "men"], "100% premium cotton regular fit tee."],
    ["Women's Floral Maxi Dress", "Saira", 1299, 50, "dress", ["dress", "women"], "Summer maxi dress with floral prints."],
    ["Slim Fit Blue Jeans", "UrbanThread", 1499, 70, "jeans", ["jeans", "men"], "Stretchable denim jeans for men."],
    ["Casual White Sneakers", "Strider", 1899, 55, "sneakers", ["sneakers", "shoes"], "Comfortable daily wear sneakers."],
    ["Men's Leather Jacket", "Tempo", 3499, 30, "leather,jacket", ["jacket", "men"], "Faux leather biker jacket in black."],
    ["Polarized Aviator Sunglasses", "Belle", 799, 60, "sunglasses", ["sunglasses", "uv"], "UV400 protection aviator sunglasses."],
    ["Classic Analog Watch (Steel)", "Tempo", 2199, 35, "watch", ["watch", "accessory"], "Stainless steel strap with water resistance."],
    ["Women's Ankle Boots", "Belle", 2499, 40, "boots", ["boots", "women"], "Stylish faux leather winter boots."],
    ["Woolen Winter Beanie", "Saira", 299, 90, "beanie", ["beanie", "winter"], "Warm knitted cap for cold weather."],
    ["Sports Track Pants", "Strider", 899, 75, "trackpants", ["trackpants", "sports"], "Breathable fabric ideal for gym and running."],
  ],
  Home: [
    ["Minimalist Ceramic Coffee Mug", "Hearth", 299, 110, "coffee,mug", ["mug", "kitchen"], "Microwave-safe 350ml minimalist mug."],
    ["Cozy Fleece Throw Blanket", "DreamRest", 999, 60, "blanket", ["blanket", "bedroom"], "Soft fleece blanket for sofa and bed."],
    ["Abstract Wall Art (Set of 3)", "Decor", 1499, 45, "painting", ["art", "decor"], "Framed modern art canvas, set of 3."],
    ["Artificial Indoor Plant", "Verde", 599, 85, "plant", ["plant", "decor"], "Potted fake green plant for home decor."],
    ["Velvet Cushion Covers (5)", "DreamRest", 499, 80, "cushion", ["cushion", "decor"], "Pack of 5 square cushion covers (16x16 inch)."],
    ["Vintage Wooden Wall Clock", "Hearth", 799, 55, "wallclock", ["clock", "decor"], "Silent sweeping movement vintage clock."],
    ["Essential Oil Diffuser", "Aroma", 1199, 60, "diffuser", ["diffuser", "aroma"], "Aromatherapy humidifier with LED lights."],
    ["Blackout Curtains (Set of 2)", "DreamRest", 1599, 45, "curtain", ["curtain", "decor"], "Blocks 90% of light — set of 2 window curtains."],
    ["Borosilicate Glass Water Jug", "Hearth", 650, 70, "jug,glass", ["jug", "kitchen"], "1.5L borosilicate glass pitcher with lid."],
    ["Foldable Woven Laundry Basket", "Hearth", 899, 65, "basket", ["basket", "storage"], "Foldable bamboo laundry hamper."],
  ],
  Sports: [
    ["Anti-Slip Yoga Mat (6mm)", "FlexFit", 799, 70, "yoga,mat", ["yoga", "fitness"], "6mm thick mat with alignment lines."],
    ["Adjustable Speed Skipping Rope", "FlexFit", 199, 110, "jumprope", ["skipping", "cardio"], "Tangle-free speed jump rope for cardio."],
    ["Resistance Bands Set (5)", "FlexFit", 599, 80, "resistance", ["resistance", "gym"], "Pack of 5 varying resistance bands."],
    ["Professional Football (Size 5)", "ProPlay", 850, 60, "football", ["football", "soccer"], "Match-ready synthetic leather football."],
    ["Graphite Tennis Racket", "ProPlay", 2499, 30, "tennis,racket", ["tennis", "racket"], "Lightweight graphite racket with cover."],
    ["Gym Duffle Bag", "FlexFit", 999, 55, "gymbag", ["bag", "gym"], "Water-resistant bag with a shoe compartment."],
    ["Kashmir Willow Cricket Bat", "ProPlay", 1899, 35, "cricket,bat", ["cricket", "bat"], "Full-size bat with a comfortable rubber grip."],
    ["Aerodynamic Cycling Helmet", "RideOn", 1299, 40, "cycling,helmet", ["helmet", "cycling"], "Aerodynamic helmet with adjustable straps."],
    ["Badminton Racket Set (2)", "ProPlay", 1499, 50, "badminton", ["badminton", "racket"], "Set of 2 aluminum rackets with shuttlecocks."],
    ["Insulated Steel Bottle (1L)", "FlexFit", 499, 90, "bottle,steel", ["bottle", "hydration"], "1L double-wall insulated water bottle."],
  ],
};

const run = async () => {
  await connectDB();
  console.log("🧹 Clearing old data...");
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Review.deleteMany({}),
    Order.deleteMany({}),
  ]);

  // Demo users
  const admin = new User({ name: "Admin", email: "admin@shop.com", role: "admin" });
  await admin.setPassword("admin1234");
  await admin.save();

  const seller = new User({ name: "Demo Seller", email: "seller@shop.com", role: "seller" });
  await seller.setPassword("seller1234");
  await seller.save();

  const customer = new User({ name: "Demo Customer", email: "customer@shop.com", role: "customer" });
  await customer.setPassword("customer1234");
  await customer.save();

  console.log("🖼️  Fetching real product images...");
  // Real e-commerce product photos from DummyJSON (clean, on-white, multi-angle).
  const djPools = {};
  const counters = {};
  try {
    const r = await fetch("https://dummyjson.com/products?limit=0&select=category,images");
    const all = (await r.json()).products;
    const byCat = {};
    all.forEach((p) => {
      const list = (p.images || []).filter(Boolean);
      if (list.length) (byCat[p.category] ||= []).push(list);
    });
    const group = (...cats) => cats.flatMap((c) => byCat[c] || []);
    Object.assign(djPools, {
      laptop: group("laptops"),
      phone: group("smartphones"),
      tablet: group("tablets"),
      watch: group("mens-watches", "womens-watches"),
      sunglasses: group("sunglasses"),
      fragrance: group("fragrances"),
      skincare: group("skin-care"),
      beauty: group("beauty"),
      dress: group("womens-dresses"),
      bag: group("womens-bags"),
      jewellery: group("womens-jewellery"),
      shoes: group("mens-shoes", "womens-shoes"),
      apparel: group("mens-shirts", "tops"),
      kitchen: group("kitchen-accessories"),
      home: group("home-decoration", "furniture"),
      sports: group("sports-accessories"),
    });
    console.log("   ✓ DummyJSON images loaded");
  } catch {
    console.log("   ⚠ DummyJSON fetch failed — using keyword fallback images");
  }

  // Map a product to the best image group; null => keyword fallback (loremflickr)
  const resolveGroup = (kw, tags) => {
    const s = (kw + " " + tags.join(" ")).toLowerCase();
    if (/laptop/.test(s)) return "laptop";
    if (/smartphone|mobile/.test(s)) return "phone";
    if (/tablet/.test(s)) return "tablet";
    if (/watch/.test(s)) return "watch";
    if (/sunglass/.test(s)) return "sunglasses";
    if (/perfume|fragrance/.test(s)) return "fragrance";
    if (/serum|moistur|sunscreen|facewash|aloe|cream|skincare/.test(s)) return "skincare";
    if (/lipstick|eyeliner|nail|eyeshadow|kajal|lipbalm|makeup|brush|shampoo|trimmer|straighten|hairdryer|grooming|beauty/.test(s)) return "beauty";
    if (/dress|kurta/.test(s)) return "dress";
    if (/handbag|backpack|\bbag\b/.test(s)) return "bag";
    if (/jewel|necklace/.test(s)) return "jewellery";
    if (/sneaker|shoe|boot|sandal/.test(s)) return "shoes";
    if (/tshirt|shirt|hoodie|jacket|\btop\b|sweatshirt/.test(s)) return "apparel";
    if (/mug|cookware|kettle|plate|jug|kitchen/.test(s)) return "kitchen";
    if (/lamp|light|diffuser|clock|cushion|pillow|blanket|curtain|towel|bedsheet|\brug\b|basket|painting|\bart\b|plant|vacuum|decor|furniture/.test(s)) return "home";
    if (/yoga|dumbbell|cricket|football|tennis|badminton|\bgym\b|resistance|jumprope|skipping|helmet|boxing|treadmill|basketball|bottle|weights|shorts|sport/.test(s)) return "sports";
    return null;
  };

  // Returns a gallery (array of image URLs) for a product
  const galleryFor = (kw, tags) => {
    const g = resolveGroup(kw, tags);
    const pool = g && djPools[g];
    if (pool && pool.length) {
      const i = (counters[g] = (counters[g] ?? -1) + 1) % pool.length;
      return pool[i];
    }
    return imgs(kw); // keyword photos for items DummyJSON lacks (headphones, books, etc.)
  };

  console.log("📦 Building products...");
  const docs = [];
  for (const [category, list] of Object.entries(DATA)) {
    for (const [title, brand, price, mrp, stock, kw, tags, desc] of list) {
      docs.push({
        sellerId: seller._id,
        title,
        description: desc,
        price,
        mrp,
        category,
        brand,
        stockQuantity: stock,
        images: galleryFor(kw, tags),
        tags,
        ratingsAvg: Math.round((3.7 + Math.random() * 1.3) * 10) / 10,
        ratingsCount: Math.floor(15 + Math.random() * 480),
      });
    }
  }

  // Extra products (ankit.txt) — MRP auto-computed (~1.4x, rounded to ₹10)
  for (const [category, list] of Object.entries(EXTRA)) {
    for (const [title, brand, price, stock, kw, tags, desc] of list) {
      docs.push({
        sellerId: seller._id,
        title,
        description: desc,
        price,
        mrp: Math.round((price * 1.4) / 10) * 10,
        category,
        brand,
        stockQuantity: stock,
        images: galleryFor(kw, tags),
        tags,
        ratingsAvg: Math.round((3.7 + Math.random() * 1.3) * 10) / 10,
        ratingsCount: Math.floor(15 + Math.random() * 480),
      });
    }
  }

  const products = await Product.insertMany(docs);

  console.log("⭐ Adding sample reviews...");
  await Review.create([
    { productId: products[0]._id, userId: customer._id, userName: customer.name, rating: 5, comment: "Amazing sound quality, worth every rupee!" },
    { productId: products[16]._id, userId: customer._id, userName: customer.name, rating: 4, comment: "Comfortable and lightweight. Good for daily runs." },
  ]);

  const byCat = {};
  products.forEach((p) => (byCat[p.category] = (byCat[p.category] || 0) + 1));

  console.log("\n✅ Seed complete!");
  console.log("   Admin    -> admin@shop.com / admin1234");
  console.log("   Seller   -> seller@shop.com / seller1234");
  console.log("   Customer -> customer@shop.com / customer1234");
  console.log(`   Products -> ${products.length}`, byCat);

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
