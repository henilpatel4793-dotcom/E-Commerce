import mongoose from "mongoose";

// Generic atomic counter — used to generate sequential, human-readable IDs
// (e.g. customer IDs) without race conditions across concurrent signups.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // counter name, e.g. "customerId"
  seq: { type: Number, default: 0 },
});

export default mongoose.model("Counter", counterSchema);
