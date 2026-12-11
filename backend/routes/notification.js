const express = require("express");
const router = express.Router();
const { auth, requireStaff, requireStudent, validateId } = require("../middleware/auth");
const Notification = require("../models/Notification");
const StudentProfile = require("../models/StudentProfile");

// Types a warden can broadcast; students only ever see these.
const ANNOUNCEMENT_TYPES = ["GENERAL", "MAINTENANCE", "ROOMMATE", "ALERT"];

router.use(auth);

// GET / and /all — wardens/staff get everything (newest first); students get announcements.
// ?limit= caps the result (default 100, max 500).
router.get(["/", "/all"], async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
  const isStudent = req.user.role === "ROLE_STUDENT";
  const filter = isStudent ? { type: { $in: ANNOUNCEMENT_TYPES } } : {};
  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(isStudent ? Math.min(limit, 20) : limit)
    .lean();
  res.json(notifications);
});

// POST / — warden/staff broadcast an announcement
router.post("/", requireStaff, async (req, res) => {
  const { message, type = "GENERAL" } = req.body || {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ message: "Message is required" });
  }
  if (!ANNOUNCEMENT_TYPES.includes(type)) {
    return res.status(400).json({ message: `Type must be one of: ${ANNOUNCEMENT_TYPES.join(", ")}` });
  }
  res.status(201).json(await Notification.create({ message, type }));
});

// POST /sos — a student raises an emergency alert for the wardens
router.post("/sos", requireStudent, async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user.id }).lean();
  const room = profile?.roomId && profile.roomId !== "Not Assigned" ? `room ${profile.roomId}` : "no room assigned";
  const notification = await Notification.create({
    type: "SOS",
    message: `🚨 EMERGENCY SOS from ${req.user.name} (${req.user.email}, ${room})`,
  });
  res.status(201).json(notification);
});

// PUT /:id — mark as read
router.put("/:id", requireStaff, validateId(), async (req, res) => {
  const notification = await Notification.findByIdAndUpdate(req.params.id, { unread: false }, { returnDocument: "after" });
  if (!notification) return res.status(404).json({ message: "Notification not found" });
  res.json(notification);
});

module.exports = router;
