const express = require("express");
const router = express.Router();
const { auth, requireWarden } = require("../middleware/auth");

// POST /api/email/send-staff-credentials
// Stub: no mail provider is configured yet, so this only records the request.
// It deliberately does NOT log the email body, which contains a password.
router.post("/send-staff-credentials", auth, requireWarden, async (req, res) => {
  const { to, subject } = req.body || {};
  if (!to) return res.status(400).json({ message: "Recipient is required" });
  console.log(`[email stub] would send "${subject || "(no subject)"}" to ${to}`);
  res.status(501).json({ message: "Email delivery is not configured on this server. Share the credentials manually." });
});

module.exports = router;
