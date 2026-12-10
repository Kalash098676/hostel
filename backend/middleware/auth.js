const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

/**
 * Verifies the Bearer token AND that the account still exists, so deleted users
 * cannot keep using an old token. The role is read from the database rather than
 * trusted from the token, so role changes take effect immediately.
 */
const auth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token, access denied" });
  }

  let decoded;
  try {
    decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  if (!mongoose.isValidObjectId(decoded.id)) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  const user = await User.findById(decoded.id).select("name email role").lean();
  if (!user) {
    return res.status(401).json({ message: "Account no longer exists" });
  }

  req.user = { id: String(user._id), role: user.role, name: user.name, email: user.email };
  next();
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Forbidden: You do not have permission for this resource" });
  }
  next();
};

// Hostel administration (wardens) and operations staff share the admin dashboard.
const requireStaff = authorize("ROLE_WARDEN", "ROLE_STAFF");
// Account management is reserved for wardens.
const requireWarden = authorize("ROLE_WARDEN");
const requireStudent = authorize("ROLE_STUDENT");

/** Rejects malformed ObjectIds in route params with 400 instead of a 500 CastError. */
const validateId = (...params) => (req, res, next) => {
  const names = params.length ? params : ["id"];
  for (const name of names) {
    if (!mongoose.isValidObjectId(req.params[name])) {
      return res.status(400).json({ message: `Invalid ${name}` });
    }
  }
  next();
};

module.exports = { auth, authorize, requireStaff, requireWarden, requireStudent, validateId };
