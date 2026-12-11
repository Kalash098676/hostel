const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const bcrypt = require("bcryptjs");
const { auth, requireStaff, requireWarden, validateId } = require("../middleware/auth");
const User = require("../models/User");
const WardenProfile = require("../models/WardenProfile");
const StaffProfile = require("../models/StaffProfile");
const StudentProfile = require("../models/StudentProfile");
const Preference = require("../models/Preference");
const Complaint = require("../models/Complaint");
const Feedback = require("../models/Feedback");
const VisitorPass = require("../models/VisitorPass");
const Room = require("../models/Room");
const RoommateMatch = require("../models/RoommateMatch");
const { normalizeEmail, isEmail, isNonEmptyString, escapeRegex, syncRoom, NOT_ASSIGNED } = require("../utils/helpers");

// Every route here is for wardens and staff; account management is warden-only.
router.use(auth, requireStaff);

const countBy = async (Model, field) => {
  const rows = await Model.aggregate([{ $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
};

async function emailTaken(email, exceptId) {
  const filter = { email };
  if (exceptId) filter._id = { $ne: exceptId };
  return Boolean(await User.exists(filter));
}

// ─────────────────────────────── Own profile ───────────────────────────────

// GET /api/warden/profile
router.get("/profile", async (req, res) => {
  const [user, profile] = await Promise.all([
    User.findById(req.user.id).select("-password").lean(),
    WardenProfile.findOne({ userId: req.user.id }).lean(),
  ]);
  res.json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    contactNo: profile?.contactNo || user.contactNo || "",
    hostelType: profile?.hostelType || "BOYS_HOSTEL",
  });
});

// PUT /api/warden/update-profile
router.put("/update-profile", async (req, res) => {
  const { name, contactNo, hostelType } = req.body || {};
  const email = normalizeEmail(req.body?.email);

  if (!isNonEmptyString(name)) return res.status(400).json({ message: "Name is required" });
  if (!isEmail(email)) return res.status(400).json({ message: "Please enter a valid email address" });
  if (await emailTaken(email, req.user.id)) return res.status(400).json({ message: "That email is already used by another account" });

  await User.findByIdAndUpdate(req.user.id, { name: name.trim(), email, contactNo }, { runValidators: true });

  let profile = await WardenProfile.findOne({ userId: req.user.id });
  if (!profile) profile = new WardenProfile({ userId: req.user.id });
  profile.contactNo = contactNo;
  if (hostelType) profile.hostelType = hostelType;
  await profile.save();

  res.json({ message: "Profile updated successfully" });
});

// PUT /api/warden/update-profile/update-password
router.put("/update-profile/update-password", async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (typeof oldPassword !== "string" || typeof newPassword !== "string") {
    return res.status(400).json({ message: "Current and new password are required" });
  }
  if (newPassword.length < 6) return res.status(400).json({ message: "New password must be at least 6 characters" });

  const user = await User.findById(req.user.id);
  if (!(await bcrypt.compare(oldPassword, user.password))) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }
  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: "Password updated successfully" });
});

// ─────────────────────────────── Dashboard ───────────────────────────────

// GET /api/warden/dashboard — aggregate counts computed in the database
router.get("/dashboard", async (req, res) => {
  const [
    totalStudents, verifiedStudents, occupiedBeds, roomAgg, complaintsByStatus, urgentComplaints,
    totalStaff, pendingPasses, ratingAgg, recentStudents, recentComplaints, recentPasses,
  ] = await Promise.all([
    User.countDocuments({ role: "ROLE_STUDENT" }),
    StudentProfile.countDocuments({ profileComplete: true }),
    StudentProfile.countDocuments({ roomId: { $nin: [null, "", NOT_ASSIGNED] } }),
    Room.aggregate([{ $group: { _id: null, rooms: { $sum: 1 }, capacity: { $sum: "$capacity" } } }]),
    countBy(Complaint, "status"),
    Complaint.countDocuments({ priority: "HIGH", status: { $ne: "RESOLVED" } }),
    User.countDocuments({ role: "ROLE_STAFF" }),
    VisitorPass.countDocuments({ status: "PENDING" }),
    Feedback.aggregate([{ $group: { _id: null, avg: { $avg: "$rating" } } }]),
    User.find({ role: "ROLE_STUDENT" }).sort({ createdAt: -1 }).limit(5).select("name createdAt").lean(),
    Complaint.find().sort({ createdAt: -1 }).limit(5).lean(),
    VisitorPass.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const totalRooms = roomAgg[0]?.rooms || 0;
  const totalCapacity = roomAgg[0]?.capacity || 0;

  const activityFeed = [
    ...recentStudents.map((s) => ({ id: s._id, type: "STUDENT_REGISTRATION", title: `New student registered: ${s.name}`, time: s.createdAt, badge: "New Student" })),
    ...recentComplaints.map((c) => ({ id: c._id, type: "COMPLAINT", title: `Complaint: ${c.title}`, time: c.createdAt, badge: c.status })),
    ...recentPasses.map((p) => ({ id: p._id, type: "VISITOR_PASS", title: `Visitor pass: ${p.visitorName}`, time: p.createdAt, badge: p.status })),
  ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);

  res.json({
    totalStudents,
    verifiedStudents,
    pendingVerification: Math.max(0, totalStudents - verifiedStudents),
    totalRooms,
    totalCapacity,
    occupiedBeds,
    availableBeds: Math.max(0, totalCapacity - occupiedBeds),
    occupancyPercentage: totalCapacity > 0 ? Math.round((occupiedBeds / totalCapacity) * 100) : 0,
    totalComplaints: Object.values(complaintsByStatus).reduce((a, b) => a + b, 0),
    pendingComplaints: complaintsByStatus.PENDING || 0,
    inProgressComplaints: complaintsByStatus.IN_PROGRESS || 0,
    resolvedComplaints: complaintsByStatus.RESOLVED || 0,
    urgentComplaints,
    totalStaff,
    pendingPasses,
    averageRating: ratingAgg[0] ? Number(ratingAgg[0].avg.toFixed(1)) : 0,
    activityFeed,
  });
});

// ─────────────────────────────── Students ───────────────────────────────

// GET /api/warden/all-students?search=&branch=&year=&hostelType=&status=
router.get("/all-students", async (req, res) => {
  const { search, branch, year, hostelType, status } = req.query;

  const userQuery = { role: "ROLE_STUDENT" };
  if (typeof search === "string" && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    userQuery.$or = [{ name: rx }, { email: rx }];
  }

  const students = await User.find(userQuery).select("-password").sort({ createdAt: -1 }).lean();

  // One query for all profiles instead of one query per student
  const profiles = await StudentProfile.find({ userId: { $in: students.map((s) => s._id) } }).lean();
  const profileByUser = new Map(profiles.map((p) => [String(p.userId), p]));

  let result = students.map((student) => {
    const profile = profileByUser.get(String(student._id));
    return {
      id: student._id,
      name: student.name,
      email: student.email,
      contactNo: student.contactNo || "N/A",
      room: profile?.roomId || NOT_ASSIGNED,
      gender: profile?.gender || "N/A",
      branch: profile?.branch || "N/A",
      year: profile?.year || "N/A",
      hostelType: profile?.hostelType || "BOYS_HOSTEL",
      parentContactNo: profile?.parentContactNo || "N/A",
      profileComplete: profile?.profileComplete || false,
      status: profile?.profileComplete ? "VERIFIED" : "PENDING",
      registrationDate: student.createdAt ? student.createdAt.toISOString().split("T")[0] : "N/A",
    };
  });

  if (branch) result = result.filter((s) => s.branch === branch);
  if (year) result = result.filter((s) => String(s.year) === String(year));
  if (hostelType) result = result.filter((s) => s.hostelType === hostelType);
  if (status) result = result.filter((s) => s.status === status);

  res.json(result);
});

// GET /api/warden/student/:id — full record for the detail view
router.get("/student/:id", validateId(), async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: "ROLE_STUDENT" }).select("-password").lean();
  if (!user) return res.status(404).json({ message: "Student not found" });

  const [profile, preference, match, complaints, visitorPasses] = await Promise.all([
    StudentProfile.findOne({ userId: user._id }).lean(),
    Preference.findOne({ userId: user._id }).lean(),
    RoommateMatch.findOne({ students: user._id }).populate("students", "name email").lean(),
    Complaint.countDocuments({ userId: user._id }),
    VisitorPass.countDocuments({ userId: user._id }),
  ]);

  res.json({ user, profile, preference, match, stats: { complaints, visitorPasses } });
});

// POST /api/warden/register-student
router.post("/register-student", async (req, res) => {
  const { name, password, contactNo, branch, year, gender, hostelType, roomId, parentContactNo } = req.body || {};
  const email = normalizeEmail(req.body?.email);

  if (!isNonEmptyString(name) || !email || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Name, email, and password are required" });
  }
  if (!isEmail(email)) return res.status(400).json({ message: "Please enter a valid email address" });
  if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
  if (await emailTaken(email)) return res.status(400).json({ message: "Email already registered" });

  const room = roomId && roomId !== NOT_ASSIGNED ? String(roomId).trim() : NOT_ASSIGNED;
  if (room !== NOT_ASSIGNED) {
    const r = await Room.findOne({ roomNumber: room }).lean();
    if (!r) return res.status(404).json({ message: `Room ${room} does not exist` });
<<<<<<< HEAD
    if (r.status === "MAINTENANCE") return res.status(400).json({ message: `Room ${room} is under maintenance` });
=======
>>>>>>> 3bccf7b2f5ed7491e5e0af6e7e2f7067c5520880
    if (r.occupiedBeds >= r.capacity) return res.status(400).json({ message: `Room ${room} is full` });
    if (r.hostelType !== (hostelType || "BOYS_HOSTEL")) {
      return res.status(400).json({ message: `Room ${room} is in a different hostel than this student` });
    }
  }

  // Validate the profile before creating the user so a bad value doesn't leave an orphan account.
  const profile = new StudentProfile({
    branch: branch || "Computer Science",
    year: Number(year) || 1,
    gender: gender || "MALE",
    hostelType: hostelType || "BOYS_HOSTEL",
    roomId: room,
    parentContactNo: parentContactNo || "",
    profileComplete: true,
  });
  const user = new User({ name: name.trim(), email, password: await bcrypt.hash(password, 10), contactNo, role: "ROLE_STUDENT" });
  profile.userId = user._id;
  await Promise.all([user.validate(), profile.validate()]);

  await user.save();
  await profile.save();
  await syncRoom(room);

  res.status(201).json({ message: "Student registered successfully", userId: user._id });
});

// PUT /api/warden/student/:id
router.put("/student/:id", validateId(), async (req, res) => {
  const { name, contactNo, branch, year, gender, hostelType, roomId, parentContactNo, profileComplete } = req.body || {};

  const user = await User.findOne({ _id: req.params.id, role: "ROLE_STUDENT" });
  if (!user) return res.status(404).json({ message: "Student not found" });

  if (name !== undefined) {
    if (!isNonEmptyString(name)) return res.status(400).json({ message: "Name cannot be empty" });
    user.name = name.trim();
  }
  if (req.body?.email !== undefined) {
    const email = normalizeEmail(req.body.email);
    if (!isEmail(email)) return res.status(400).json({ message: "Please enter a valid email address" });
    if (await emailTaken(email, user._id)) return res.status(400).json({ message: "That email is already used by another account" });
    user.email = email;
  }
  if (contactNo !== undefined) user.contactNo = contactNo;

  // Password reset for a student who forgot theirs (wardens only).
  const { password } = req.body || {};
  if (password !== undefined && password !== "") {
    if (req.user.role !== "ROLE_WARDEN") return res.status(403).json({ message: "Only wardens can reset passwords" });
    if (typeof password !== "string" || password.length < 6) return res.status(400).json({ message: "New password must be at least 6 characters" });
    if (password.length > 128) return res.status(400).json({ message: "Password is too long" });
    user.password = await bcrypt.hash(password, 10);
  }

  let profile = await StudentProfile.findOne({ userId: user._id });
  if (!profile) profile = new StudentProfile({ userId: user._id });
  const oldRoom = profile.roomId;

  if (branch !== undefined) profile.branch = branch;
  if (year !== undefined) profile.year = Number(year);
  if (gender !== undefined) profile.gender = gender;
  if (hostelType !== undefined) profile.hostelType = hostelType;
  if (parentContactNo !== undefined) profile.parentContactNo = parentContactNo;
  if (profileComplete !== undefined) profile.profileComplete = Boolean(profileComplete);

  if (roomId !== undefined) {
    const newRoom = roomId ? String(roomId).trim() : NOT_ASSIGNED;
    if (newRoom !== NOT_ASSIGNED && newRoom !== oldRoom) {
      const r = await Room.findOne({ roomNumber: newRoom }).lean();
      if (!r) return res.status(404).json({ message: `Room ${newRoom} does not exist` });
<<<<<<< HEAD
      if (r.status === "MAINTENANCE") return res.status(400).json({ message: `Room ${newRoom} is under maintenance` });
=======
>>>>>>> 3bccf7b2f5ed7491e5e0af6e7e2f7067c5520880
      if (r.occupiedBeds >= r.capacity) return res.status(400).json({ message: `Room ${newRoom} is full` });
      if (profile.hostelType && r.hostelType !== profile.hostelType) {
        return res.status(400).json({ message: `Room ${newRoom} is in a different hostel than this student` });
      }
    }
    profile.roomId = newRoom;
  }

<<<<<<< HEAD
  // Changing the hostel while keeping the same room must not leave the student in the other hostel's room.
  if (hostelType !== undefined && profile.roomId && profile.roomId !== NOT_ASSIGNED && profile.roomId === oldRoom) {
    const current = await Room.findOne({ roomNumber: profile.roomId }).select("hostelType").lean();
    if (current && current.hostelType !== profile.hostelType) {
      return res.status(400).json({ message: `Room ${profile.roomId} is in a different hostel. Move the student to another room or unassign them first.` });
    }
  }

=======
>>>>>>> 3bccf7b2f5ed7491e5e0af6e7e2f7067c5520880
  await Promise.all([user.validate(), profile.validate()]);
  await user.save();
  await profile.save();
  if (oldRoom !== profile.roomId) await Promise.all([syncRoom(oldRoom), syncRoom(profile.roomId)]);

  res.json({ message: "Student record updated successfully" });
});

// PUT /api/warden/student/:id/verify  { status: "VERIFIED" | "PENDING" }
router.put("/student/:id/verify", validateId(), async (req, res) => {
  const { status } = req.body || {};
  if (!["VERIFIED", "PENDING"].includes(status)) {
    return res.status(400).json({ message: "Status must be VERIFIED or PENDING" });
  }
  const profile = await StudentProfile.findOne({ userId: req.params.id });
  if (!profile) return res.status(404).json({ message: "Student profile not found" });

  profile.profileComplete = status === "VERIFIED";
  await profile.save();
  res.json({ message: `Student status updated to ${status}` });
});

// DELETE /api/warden/student/:id — removes the student and everything linked to them
router.delete("/student/:id", requireWarden, validateId(), async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: "ROLE_STUDENT" });
  if (!user) return res.status(404).json({ message: "Student not found" });

  const profile = await StudentProfile.findOne({ userId: user._id }).lean();

  await Promise.all([
    User.deleteOne({ _id: user._id }),
    StudentProfile.deleteOne({ userId: user._id }),
    Preference.deleteOne({ userId: user._id }),
    Complaint.deleteMany({ userId: user._id }),
    Feedback.deleteMany({ userId: user._id }),
    VisitorPass.deleteMany({ userId: user._id }),
    RoommateMatch.updateMany({ students: user._id }, { $pull: { students: user._id } }),
  ]);
  // A group left with fewer than two people is no longer a match
  await RoommateMatch.deleteMany({ "students.1": { $exists: false } });
  await syncRoom(profile?.roomId);

  res.json({ message: "Student record deleted successfully" });
});

// ─────────────────────────────── Rooms ───────────────────────────────

// GET /api/warden/rooms — every room with its occupants
router.get("/rooms", async (req, res) => {
  const rooms = await Room.find().sort({ roomNumber: 1 }).lean();

  // Two queries for all occupants instead of one per room plus one per student
  const allProfiles = await StudentProfile.find({ roomId: { $in: rooms.map((r) => r.roomNumber) } }).lean();
  const occupantUsers = await User.find({ _id: { $in: allProfiles.map((p) => p.userId) } }).select("name email").lean();
  const userById = new Map(occupantUsers.map((u) => [String(u._id), u]));
  const profilesByRoom = new Map();
  for (const sp of allProfiles) {
    if (!profilesByRoom.has(sp.roomId)) profilesByRoom.set(sp.roomId, []);
    profilesByRoom.get(sp.roomId).push(sp);
  }

  res.json(rooms.map((room) => {
    const occupants = (profilesByRoom.get(room.roomNumber) || []).map((sp) => {
      const u = userById.get(String(sp.userId));
      return { id: sp.userId, name: u?.name || "Student", email: u?.email || "", branch: sp.branch, year: sp.year };
    });
    return {
      id: room._id,
      roomNumber: room.roomNumber,
      block: room.block,
      floor: room.floor,
      capacity: room.capacity,
      occupiedBeds: occupants.length,
      hostelType: room.hostelType,
      amenities: room.amenities || [],
      status: room.status === "MAINTENANCE" ? "MAINTENANCE" : occupants.length >= room.capacity ? "FULL" : "AVAILABLE",
      occupants,
    };
  }));
});

const cleanBlock = (block) => (block ? String(block).replace(/Block\s*/i, "").trim().toUpperCase().slice(0, 3) : "A");

// POST /api/warden/rooms — create a room (or update it if the number already exists)
router.post("/rooms", async (req, res) => {
  const { roomNumber, block, floor, capacity, hostelType } = req.body || {};
  const number = roomNumber !== undefined ? String(roomNumber).trim() : "";
  if (!number) return res.status(400).json({ message: "Room number is required" });

  const fields = {
    block: cleanBlock(block),
    floor: floor === undefined ? 1 : Number(floor),
    capacity: capacity === undefined ? 2 : Number(capacity),
    hostelType: hostelType || "BOYS_HOSTEL",
  };

  const existing = await Room.findOne({ roomNumber: number });
  if (existing) {
<<<<<<< HEAD
    // Only change what the request actually sent; don't reset other fields to defaults.
    const updates = {};
    if (block !== undefined) updates.block = fields.block;
    if (floor !== undefined) updates.floor = fields.floor;
    if (capacity !== undefined) updates.capacity = fields.capacity;
    if (hostelType !== undefined) updates.hostelType = fields.hostelType;

    const occupants = await StudentProfile.countDocuments({ roomId: number });
    if (updates.capacity !== undefined && updates.capacity < occupants) {
      return res.status(400).json({ message: `Room ${number} has ${occupants} occupants; capacity can't be lower than that` });
    }
    if (updates.hostelType !== undefined && updates.hostelType !== existing.hostelType && occupants > 0) {
      return res.status(400).json({ message: `Room ${number} has ${occupants} occupant(s); move them out before changing its hostel` });
    }
    Object.assign(existing, updates);
=======
    const occupants = await StudentProfile.countDocuments({ roomId: number });
    if (fields.capacity < occupants) {
      return res.status(400).json({ message: `Room ${number} has ${occupants} occupants; capacity can't be lower than that` });
    }
    Object.assign(existing, fields);
>>>>>>> 3bccf7b2f5ed7491e5e0af6e7e2f7067c5520880
    await existing.save();
    await syncRoom(number);
    return res.json({ message: `Room ${number} updated successfully!`, room: existing });
  }

  const room = await Room.create({ roomNumber: number, ...fields, status: "AVAILABLE" });
  res.status(201).json({ message: `Room ${number} created successfully!`, room });
});

// PUT /api/warden/rooms/:id
router.put("/rooms/:id", validateId(), async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ message: "Room not found" });

  const { roomNumber, block, floor, capacity, hostelType, status } = req.body || {};
  const oldNumber = room.roomNumber;
  const occupants = await StudentProfile.countDocuments({ roomId: oldNumber });

  if (roomNumber !== undefined) {
    const number = String(roomNumber).trim();
    if (!number) return res.status(400).json({ message: "Room number cannot be empty" });
    if (number !== oldNumber && (await Room.exists({ roomNumber: number }))) {
      return res.status(400).json({ message: `Room ${number} already exists` });
    }
    room.roomNumber = number;
  }
  if (block !== undefined) room.block = cleanBlock(block);
  if (floor !== undefined) room.floor = Number(floor);
  if (capacity !== undefined) {
    if (Number(capacity) < occupants) {
      return res.status(400).json({ message: `This room has ${occupants} occupants; capacity can't be lower than that` });
    }
    room.capacity = Number(capacity);
  }
<<<<<<< HEAD
  if (hostelType !== undefined && hostelType !== room.hostelType) {
    if (occupants > 0) {
      return res.status(400).json({ message: `This room has ${occupants} occupant(s); move them out before changing its hostel` });
    }
    room.hostelType = hostelType;
  }
=======
  if (hostelType !== undefined) room.hostelType = hostelType;
>>>>>>> 3bccf7b2f5ed7491e5e0af6e7e2f7067c5520880
  if (status !== undefined) room.status = status;

  await room.save();
  if (room.roomNumber !== oldNumber) {
    // Keep students and matches pointing at the renamed room
    await StudentProfile.updateMany({ roomId: oldNumber }, { roomId: room.roomNumber });
    await RoommateMatch.updateMany({ roomId: oldNumber }, { roomId: room.roomNumber });
  }
  await syncRoom(room.roomNumber);

  res.json({ message: "Room updated successfully", room: await Room.findById(room._id) });
});

// DELETE /api/warden/rooms/:id — only empty rooms can be removed
router.delete("/rooms/:id", requireWarden, validateId(), async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ message: "Room not found" });
  const occupants = await StudentProfile.countDocuments({ roomId: room.roomNumber });
  if (occupants > 0) {
    return res.status(400).json({ message: `Room ${room.roomNumber} still has ${occupants} occupant(s). Move them out first.` });
  }
  await room.deleteOne();
  await RoommateMatch.updateMany({ roomId: room.roomNumber }, { roomId: null, status: "COMPLETE" });
  res.json({ message: `Room ${room.roomNumber} deleted` });
});

// POST /api/warden/rooms/allocate — move one student into a room
router.post("/rooms/allocate", async (req, res) => {
  const { studentId, roomNumber } = req.body || {};
  if (!mongoose.isValidObjectId(studentId) || !roomNumber) {
    return res.status(400).json({ message: "Student and room number are required" });
  }
  const number = String(roomNumber).trim();

  const student = await User.findOne({ _id: studentId, role: "ROLE_STUDENT" }).select("_id").lean();
  if (!student) return res.status(404).json({ message: "Student not found" });

  const room = await Room.findOne({ roomNumber: number });
  if (!room) return res.status(404).json({ message: `Room ${number} does not exist` });
  if (room.status === "MAINTENANCE") return res.status(400).json({ message: `Room ${number} is under maintenance` });

  let profile = await StudentProfile.findOne({ userId: studentId });
  if (profile?.roomId === number) {
    return res.json({ message: `Student is already in room ${number}`, room });
  }
  if (profile?.hostelType && profile.hostelType !== room.hostelType) {
    return res.status(400).json({ message: `Room ${number} is in a different hostel than this student` });
  }
  const occupants = await StudentProfile.countDocuments({ roomId: number });
  if (occupants >= room.capacity) {
    return res.status(400).json({ message: `Room ${number} is full (${occupants}/${room.capacity})` });
  }

  const oldRoom = profile?.roomId;
  if (!profile) profile = new StudentProfile({ userId: studentId, hostelType: room.hostelType });
  profile.roomId = number;
  await profile.save();

  const [updatedRoom] = await Promise.all([syncRoom(number), syncRoom(oldRoom)]);
  res.json({ message: `Student allocated to room ${number} successfully`, room: updatedRoom });
});

// ─────────────────────────────── Staff ───────────────────────────────

// GET /api/warden/all-staff
router.get("/all-staff", async (req, res) => {
  const staffMembers = await User.find({ role: "ROLE_STAFF" }).select("-password").sort({ createdAt: -1 }).lean();

  // One query for all profiles instead of one query per staff member
  const profiles = await StaffProfile.find({ userId: { $in: staffMembers.map((s) => s._id) } }).lean();
  const profileByUser = new Map(profiles.map((p) => [String(p.userId), p]));

  res.json(staffMembers.map((staff) => {
    const profile = profileByUser.get(String(staff._id));
    return {
      id: staff._id,
      name: staff.name,
      email: staff.email,
      dept: profile?.dept || "MAINTENANCE",
      shift: profile?.shift || "MORNING",
      hostelType: profile?.hostelType || "BOYS_HOSTEL",
      createdAt: staff.createdAt,
    };
  }));
});

// POST /api/warden/register-staff
router.post("/register-staff", requireWarden, async (req, res) => {
  const { name, dept, shift, hostelType, generatedPassword } = req.body || {};
  const email = normalizeEmail(req.body?.email);

  if (!isNonEmptyString(name) || !email || typeof generatedPassword !== "string" || !generatedPassword) {
    return res.status(400).json({ message: "Name, email, and password are required" });
  }
  if (!isEmail(email)) return res.status(400).json({ message: "Please enter a valid email address" });
  if (generatedPassword.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
  if (await emailTaken(email)) return res.status(400).json({ message: "Email already registered" });

  const user = new User({ name: name.trim(), email, password: await bcrypt.hash(generatedPassword, 10), role: "ROLE_STAFF" });
  const profile = new StaffProfile({ userId: user._id, dept: dept || "MAINTENANCE", shift: shift || "MORNING", hostelType: hostelType || "BOYS_HOSTEL" });
  await Promise.all([user.validate(), profile.validate()]);
  await user.save();
  await profile.save();

  res.status(201).json({ message: "Staff registered successfully", staff: { id: user._id, name: user.name, email } });
});

// DELETE /api/warden/staff/:id — only removes STAFF accounts
router.delete("/staff/:id", requireWarden, validateId(), async (req, res) => {
  const staff = await User.findOneAndDelete({ _id: req.params.id, role: "ROLE_STAFF" });
  if (!staff) return res.status(404).json({ message: "Staff member not found" });
  await StaffProfile.deleteOne({ userId: staff._id });
  res.json({ message: "Staff member removed successfully" });
});

// ─────────────────────────────── Reports ───────────────────────────────

// GET /api/warden/reports — live database report summary
router.get("/reports", async (req, res) => {
  const [totalStudents, verified, pending, roomAgg, occupiedBeds, complaintsByStatus, passesByStatus, ratingAgg] = await Promise.all([
    User.countDocuments({ role: "ROLE_STUDENT" }),
    StudentProfile.countDocuments({ profileComplete: true }),
    StudentProfile.countDocuments({ profileComplete: false }),
    Room.aggregate([{ $group: { _id: null, rooms: { $sum: 1 }, capacity: { $sum: "$capacity" } } }]),
    StudentProfile.countDocuments({ roomId: { $nin: [null, "", NOT_ASSIGNED] } }),
    countBy(Complaint, "status"),
    countBy(VisitorPass, "status"),
    Feedback.aggregate([{ $group: { _id: "$rating", n: { $sum: 1 } } }]),
  ]);

  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const ratingDistribution = Object.fromEntries([1, 2, 3, 4, 5].map((r) => [r, ratingAgg.find((x) => x._id === r)?.n || 0]));
  const feedbackTotal = sum(ratingDistribution);

  res.json({
    timestamp: new Date().toISOString(),
    studentMetrics: { total: totalStudents, verified, pending },
    roomMetrics: { totalRooms: roomAgg[0]?.rooms || 0, totalCapacity: roomAgg[0]?.capacity || 0, occupiedBeds },
    complaintMetrics: {
      total: sum(complaintsByStatus),
      pending: complaintsByStatus.PENDING || 0,
      inProgress: complaintsByStatus.IN_PROGRESS || 0,
      resolved: complaintsByStatus.RESOLVED || 0,
    },
    visitorPassMetrics: {
      total: sum(passesByStatus),
      approved: passesByStatus.APPROVED || 0,
      pending: passesByStatus.PENDING || 0,
      rejected: passesByStatus.REJECTED || 0,
      expired: passesByStatus.EXPIRED || 0,
    },
    feedbackMetrics: {
      total: feedbackTotal,
      average: feedbackTotal ? Number((Object.entries(ratingDistribution).reduce((s, [r, n]) => s + r * n, 0) / feedbackTotal).toFixed(2)) : 0,
      distribution: ratingDistribution,
    },
  });
});

module.exports = router;
