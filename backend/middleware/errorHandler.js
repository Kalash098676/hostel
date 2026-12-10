/**
 * Central error handling. Express 5 forwards errors thrown in async route
 * handlers here, so routes don't need their own try/catch.
 * Client errors get a useful message; server errors never leak internals.
 */
const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Malformed JSON body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed JSON in request body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body too large" });
  }
  // Mongoose schema validation (required fields, enums, min/max)
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors).map((e) => e.message).join(". ");
    return res.status(400).json({ message: message || "Invalid data" });
  }
  // Bad ObjectId or type somewhere in a query
  if (err.name === "CastError") {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }
  // Unique index violation
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    return res.status(400).json({ message: `That ${field} is already in use` });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    return res.status(status).json({ message: "Internal server error" });
  }
  res.status(status).json({ message: err.message });
};

/** Throw from a route to send a specific status + message. */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = { notFound, errorHandler, HttpError };
