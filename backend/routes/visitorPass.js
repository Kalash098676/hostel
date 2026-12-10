const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const { auth, requireStaff, validateId } = require("../middleware/auth");
const VisitorPass = require("../models/VisitorPass");
const Notification = require("../models/Notification");
const User = require("../models/User");

router.use(auth);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_RE = /^[+\d][\d\s-]{6,18}$/;

async function uniquePassCode() {
  for (let i = 0; i < 5; i++) {
    const code = `VP-${crypto.randomInt(1000, 10000)}-${crypto.randomInt(1000, 10000)}`;
    if (!(await VisitorPass.exists({ passCode: code }))) return code;
  }
  throw new Error("Could not generate a unique pass code");
}

// POST /api/visitor-pass
//  - Students request a pass for themselves; it starts PENDING until a warden approves it.
//  - Wardens/staff issue a pass for a chosen student, APPROVED or PENDING.
router.post("/", async (req, res) => {
  const { studentId, visitorName, relation, phone, visitDate, visitTime, reason, status } = req.body || {};
  const isStudent = req.user.role === "ROLE_STUDENT";

  if (!visitorName || !relation || !phone || !visitDate || !visitTime) {
    return res.status(400).json({ message: "Visitor name, relation, phone, date and time are required" });
  }
  if (!DATE_RE.test(visitDate) || Number.isNaN(Date.parse(visitDate))) {
    return res.status(400).json({ message: "Visit date must be in YYYY-MM-DD format" });
  }
  if (!PHONE_RE.test(String(phone).trim())) {
    return res.status(400).json({ message: "Please enter a valid phone number" });
  }

  let targetUserId = req.user.id;
  let passStatus = "PENDING";
  if (!isStudent) {
    if (!mongoose.isValidObjectId(studentId)) {
      return res.status(400).json({ message: "Select the student this pass is for" });
    }
    const student = await User.findOne({ _id: studentId, role: "ROLE_STUDENT" }).select("_id").lean();
    if (!student) return res.status(404).json({ message: "Student not found" });
    targetUserId = studentId;
    passStatus = status === "PENDING" ? "PENDING" : "APPROVED";
  }

  const pass = await VisitorPass.create({
    userId: targetUserId,
    visitorName,
    relation,
    phone,
    visitDate,
    visitTime,
    reason: reason || "Personal Visit",
    passCode: await uniquePassCode(),
    status: passStatus,
  });

  await Notification.create({
    message: isStudent
      ? `Visitor pass requested by ${req.user.name} for ${pass.visitorName} on ${pass.visitDate} (${pass.passCode})`
      : `Visitor pass issued for ${pass.visitorName} (${pass.passCode})`,
    type: "GENERAL",
  });

  res.status(201).json(await VisitorPass.findById(pass._id).populate("userId", "name email contactNo"));
});

// GET /api/visitor-pass/my — the student's own passes
router.get("/my", async (req, res) => {
  res.json(await VisitorPass.find({ userId: req.user.id }).sort({ createdAt: -1 }));
});

// GET /api/visitor-pass/all — wardens/staff
router.get("/all", requireStaff, async (req, res) => {
  const passes = await VisitorPass.find()
    .populate("userId", "name email contactNo")
    .sort({ createdAt: -1 })
    .lean();
  res.json(passes);
});

// PUT /api/visitor-pass/:id/status — approve / reject / expire
router.put("/:id/status", requireStaff, validateId(), async (req, res) => {
  const { status } = req.body || {};
  if (!["APPROVED", "PENDING", "REJECTED", "EXPIRED"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }
  const pass = await VisitorPass.findByIdAndUpdate(req.params.id, { status }, { returnDocument: "after" })
    .populate("userId", "name email");
  if (!pass) return res.status(404).json({ message: "Visitor pass not found" });
  res.json(pass);
});

// DELETE /api/visitor-pass/:id — a student cancels their own pass; staff can cancel any
router.delete("/:id", validateId(), async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role === "ROLE_STUDENT") filter.userId = req.user.id;
  const pass = await VisitorPass.findOneAndDelete(filter);
  if (!pass) return res.status(404).json({ message: "Pass not found" });
  res.json({ message: "Visitor pass cancelled successfully" });
});

module.exports = router;
