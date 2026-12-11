const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const { normalizeEmail, isEmail, isNonEmptyString } = require("../utils/helpers");

const dbReady = () => mongoose.connection.readyState === 1;

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

const authResponse = (user) => ({
  token: signToken(user),
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// POST /api/auth/register — public sign-up. Always creates a STUDENT account:
// staff and wardens are created by a warden from the dashboard.
router.post("/register", async (req, res) => {
  if (!dbReady()) {
    return res.status(503).json({ message: "Database not connected. Please try again shortly." });
  }

  const { name, password, contactNo } = req.body || {};
  const email = normalizeEmail(req.body?.email);

  if (!isNonEmptyString(name) || !email || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Name, email and password are required" });
  }
  if (!isEmail(email)) {
    return res.status(400).json({ message: "Please enter a valid email address" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }
  if (password.length > 128) {
    return res.status(400).json({ message: "Password is too long" });
  }

  if (await User.exists({ email })) {
    return res.status(400).json({ message: "Email already registered" });
  }

  const user = await User.create({
    name: name.trim(),
    email,
    password: await bcrypt.hash(password, 10),
    contactNo: typeof contactNo === "string" ? contactNo.trim() : undefined,
    role: "ROLE_STUDENT",
  });

  res.status(201).json(authResponse(user));
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  if (!dbReady()) {
    return res.status(503).json({ message: "Database not connected. Please try again shortly." });
  }

  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  if (!email || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(400).json({ message: "Invalid email or password" });
  }

  res.json(authResponse(user));
});

module.exports = router;
