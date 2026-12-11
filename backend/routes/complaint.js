const express = require("express");
const router = express.Router();
const { auth, requireStudent, requireStaff, validateId } = require("../middleware/auth");
const Complaint = require("../models/Complaint");
const Notification = require("../models/Notification");

router.use(auth);

// POST /api/complaint — student files a complaint
router.post("/", requireStudent, async (req, res) => {
  const { title, description, roomId } = req.body || {};

  const complaint = await Complaint.create({ userId: req.user.id, title, description, roomId });

  await Notification.create({
    message: `New complaint in room ${complaint.roomId}: ${complaint.title}`,
    type: "NEW_COMPLAINT",
  });

  res.status(201).json(complaint);
});

// GET /api/complaint/my — student gets their own complaints
router.get("/my", requireStudent, async (req, res) => {
  res.json(await Complaint.find({ userId: req.user.id }).sort({ createdAt: -1 }));
});

// GET /api/complaint — wardens/staff see every complaint
router.get("/", requireStaff, async (req, res) => {
  const complaints = await Complaint.find()
    .populate("userId", "name email")
    .sort({ createdAt: -1 })
    .lean();
  res.json(complaints);
});

// PUT /api/complaint/:id — wardens/staff update status/priority
router.put("/:id", requireStaff, validateId(), async (req, res) => {
  const update = {};
  if (req.body?.status !== undefined) update.status = req.body.status;
  if (req.body?.priority !== undefined) update.priority = req.body.priority;
  if (!Object.keys(update).length) {
    return res.status(400).json({ message: "Nothing to update: send status and/or priority" });
  }

  const complaint = await Complaint.findByIdAndUpdate(req.params.id, update, {
    returnDocument: "after",
    runValidators: true,
  }).populate("userId", "name email");

  if (!complaint) return res.status(404).json({ message: "Complaint not found" });
  res.json(complaint);
});

module.exports = router;
