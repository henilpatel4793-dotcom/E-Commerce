import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Counter from "./Counter.js";

const PHONE_REGEX = /^\d{10}$/;
const PINCODE_REGEX = /^\d{6}$/;

const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, default: "" },
    label: { type: String, default: "Home" },
    line1: String,
    city: String,
    state: String,
    pincode: {
      type: String,
      validate: {
        validator: (v) => !v || PINCODE_REGEX.test(v),
        message: "Invalid pincode — pincode must be exactly 6 digits.",
      },
    },
    phone: {
      type: String,
      validate: {
        validator: (v) => !v || PHONE_REGEX.test(v),
        message: "Invalid number — phone number must be exactly 10 digits.",
      },
    },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["customer", "seller", "admin"],
      default: "customer",
      index: true,
    },
    customerId: { type: String, unique: true, sparse: true, index: true },
    addresses: [addressSchema],
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (this.isNew && this.role === "customer" && !this.customerId) {
    try {
      const counter = await Counter.findByIdAndUpdate(
        "customerId",
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      this.customerId = `CUST${String(counter.seq).padStart(5, "0")}`;
    } catch {
      this.customerId = `CUST${Date.now().toString(36).toUpperCase()}`;
    }
  }
  next();
});

userSchema.methods.setPassword = async function (plain) {
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(plain, salt);
};

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

export default mongoose.model("User", userSchema);
