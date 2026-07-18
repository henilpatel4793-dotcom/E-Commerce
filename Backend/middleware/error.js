// 404 handler
export const notFound = (req, res, next) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

// Central error handler — friendly messages, logs technical detail
export const errorHandler = (err, req, res, next) => {
  console.error("🔥 Error:", err.message);

  // Mongoose validation
  if (err.name === "ValidationError") {
    const fields = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: fields.join(", ") });
  }
  // Duplicate key (e.g. email already exists)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({ message: `${field} already in use.` });
  }
  // Invalid ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({ message: `Invalid ${err.path}.` });
  }

  res.status(err.statusCode || 500).json({
    message: err.message || "Oops, something went wrong on our end.",
  });
};
