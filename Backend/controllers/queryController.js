import Query from "../models/Query.js";

// GET /api/queries  (seller/admin)
// Powers the "Customer Queries" dashboard section — every question asked to
// the AI assistant, its answer, urgency, and any customer feedback.
export const getAllQueries = async (req, res, next) => {
  try {
    const queries = await Query.find({ resolved: { $ne: true } })
      .sort({ priority: -1, createdAt: -1 })
      .limit(500);
    res.json({ queries });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/queries/:id/resolve  (seller/admin)
// Marks a query as handled so it drops off the Customer Queries list.
export const resolveQuery = async (req, res, next) => {
  try {
    const query = await Query.findById(req.params.id);
    if (!query) return res.status(404).json({ message: "Query not found." });

    query.resolved = true;
    await query.save();

    res.json({ query });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/queries/:id/feedback
// Open to whoever the chat widget is talking to (guest or logged in) —
// the widget only ever shows this prompt right after that query was answered.
export const submitFeedback = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const r = Number(rating);
    if (!r || r < 1 || r > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5." });
    }

    const query = await Query.findById(req.params.id);
    if (!query) return res.status(404).json({ message: "Query not found." });

    query.feedback = { rating: r, comment: (comment || "").trim(), submittedAt: new Date() };
    query.status = "closed";
    await query.save();

    res.json({ query });
  } catch (err) {
    next(err);
  }
};
