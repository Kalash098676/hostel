const express = require("express");
const router = express.Router();
const { auth, requireStudent } = require("../middleware/auth");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const { isNonEmptyString } = require("../utils/helpers");

router.use(auth, requireStudent);

const toProfileResponse = (user, profile) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  contactNo: user.contactNo,
  branch: profile?.branch || null,
  year: profile?.year || null,
  gender: profile?.gender || null,
  hostelType: profile?.hostelType || null,
  roomId: profile?.roomId && profile.roomId !== "Not Assigned" ? profile.roomId : null,
  parentContactNo: profile?.parentContactNo || null,
  profileComplete: profile?.profileComplete || false,
});

// GET /api/student/profile
router.get("/profile", async (req, res) => {
  const [user, profile] = await Promise.all([
    User.findById(req.user.id).select("-password").lean(),
    StudentProfile.findOne({ userId: req.user.id }).lean(),
  ]);
  res.json(toProfileResponse(user, profile));
});

// PUT /api/student/profile — students edit their own details (not their room).
router.put("/profile", async (req, res) => {
  const { name, contactNo, branch, year, gender, hostelType, parentContactNo } = req.body || {};

  if (name !== undefined && !isNonEmptyString(name)) {
    return res.status(400).json({ message: "Name cannot be empty" });
  }

  const user = await User.findById(req.user.id);
  if (name !== undefined) user.name = name.trim();
  if (contactNo !== undefined) user.contactNo = contactNo;
  await user.save();

  let profile = await StudentProfile.findOne({ userId: req.user.id });
  if (!profile) profile = new StudentProfile({ userId: req.user.id });

  if (branch !== undefined) profile.branch = branch;
  if (year !== undefined) profile.year = Number(year);
  if (gender !== undefined) profile.gender = gender;
  if (hostelType !== undefined) profile.hostelType = hostelType;
  if (parentContactNo !== undefined) profile.parentContactNo = parentContactNo;
  profile.profileComplete = Boolean(profile.branch && profile.year && profile.gender && profile.hostelType);

  await profile.save(); // schema validation rejects bad enums / year out of range with 400

  res.json({ message: "Profile updated successfully", profile: toProfileResponse(user, profile) });
});

module.exports = router;
