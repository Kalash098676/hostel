const express = require("express");
const router = express.Router();
const { auth, requireStudent, requireStaff } = require("../middleware/auth");
const Feedback = require("../models/Feedback");

router.use(auth);

// POST /api/feedback — student submits mess feedback
router.post("/", requireStudent, async (req, res) => {
  const { rating, comment } = req.body || {};
  if (!Number.isInteger(Number(rating))) {
    return res.status(400).json({ message: "Rating must be a whole number from 1 to 5" });
  }
  const feedback = await Feedback.create({ userId: req.user.id, rating: Number(rating), comment });
  res.status(201).json(feedback);
});

// GET /api/feedback/my — student's own feedback
router.get("/my", requireStudent, async (req, res) => {
  res.json(await Feedback.find({ userId: req.user.id }).sort({ createdAt: -1 }));
});

// GET /api/feedback — wardens/staff see all feedback
router.get("/", requireStaff, async (req, res) => {
  const feedbacks = await Feedback.find()
    .populate("userId", "name email")
    .sort({ createdAt: -1 })
    .lean();
  res.json(feedbacks);
});

module.exports = router;
