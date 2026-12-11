const express = require("express");
const router = express.Router();
const { auth, requireStaff, requireStudent, validateId } = require("../middleware/auth");
const mongoose = require("mongoose");
const User = require("../models/User");
const Room = require("../models/Room");
const { syncRoom } = require("../utils/helpers");
const StudentProfile = require("../models/StudentProfile");
const Preference = require("../models/Preference");
const RoommateMatch = require("../models/RoommateMatch");

// ── Scoring function ──────────────────────────────────────────
// Takes two preference objects, returns a score 0-100
function calculateCompatibility(prefA, prefB) {
  let score = 0;

  if (prefA.scheduleType === prefB.scheduleType) score += 20;
  if (prefA.cleanlinessLevel === prefB.cleanlinessLevel) score += 20;
  if (prefA.noisePreference === prefB.noisePreference) score += 20;
  if (prefA.studyPreference === prefB.studyPreference) score += 20;
  if (prefA.roomTempPreference === prefB.roomTempPreference) score += 10;

  // allergy check — if neither has allergies, or allergies don't conflict
  const noAllergyConflict =
    prefA.allergy === "NONE" ||
    prefB.allergy === "NONE" ||
    prefA.allergy === prefB.allergy;
  if (noAllergyConflict) score += 10;

  return score;
}

// ── Room type to number ───────────────────────────────────────
const roomTypeToNumber = {
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
};

// ── POST /api/matching/run ────────────────────────────────────
// Warden triggers this to run the algorithm
router.post("/run", auth, requireStaff, async (req, res) => {
  {
    // Step 1 — find all students already in a match
    const existingMatches = await RoommateMatch.find({
      status: { $in: ["INCOMPLETE", "COMPLETE", "CONFIRMED"] },
    });

    const alreadyMatchedIds = new Set(
      existingMatches.flatMap((m) => m.students.map((s) => s.toString()))
    );

    // Step 2 — get eligible students
    // Must have: profileComplete, preferences, NOT already matched
    const profiles = await StudentProfile.find({ profileComplete: true });
<<<<<<< HEAD
    // A group needs a hostel, so skip profiles that were verified without one
    // (otherwise saving that group fails and aborts the run halfway).
    const eligibleProfiles = profiles.filter(
      (p) => p.hostelType && !alreadyMatchedIds.has(p.userId.toString())
=======
    const eligibleProfiles = profiles.filter(
      (p) => !alreadyMatchedIds.has(p.userId.toString())
>>>>>>> 3bccf7b2f5ed7491e5e0af6e7e2f7067c5520880
    );

    if (eligibleProfiles.length === 0) {
      return res.json({ message: "No eligible students to match.", created: 0 });
    }

    // Step 3 — get preferences for all eligible students
    const eligibleUserIds = eligibleProfiles.map((p) => p.userId);
    const preferences = await Preference.find({
      userId: { $in: eligibleUserIds },
    });

    // Map userId → preference for quick lookup
    const prefMap = {};
    preferences.forEach((p) => {
      prefMap[p.userId.toString()] = p;
    });

    // Map userId → profile for quick lookup
    const profileMap = {};
    eligibleProfiles.forEach((p) => {
      profileMap[p.userId.toString()] = p;
    });

    // Step 4 — filter to students who have both profile AND preference
    const fullyEligible = eligibleProfiles.filter(
      (p) => prefMap[p.userId.toString()]
    );

    if (fullyEligible.length === 0) {
      return res.json({
        message: "No students with complete profiles and preferences.",
        created: 0,
      });
    }

    // Step 5 — group by hostelType + roomType
    const pools = {};
    fullyEligible.forEach((profile) => {
      const pref = prefMap[profile.userId.toString()];
      const key = `${profile.hostelType}_${pref.roomType}_${profile.year}`;
      if (!pools[key]) pools[key] = [];
      pools[key].push({
        userId: profile.userId.toString(),
        hostelType: profile.hostelType,
        roomType: pref.roomType,
        pref,
      });
    });

    // Step 6 — for each pool, greedily form groups
    const createdMatches = [];
    const usedStudents = new Set();

    for (const key of Object.keys(pools)) {
      const pool = pools[key].filter((s) => !usedStudents.has(s.userId));
      if (pool.length < 2) continue;

      const targetSize = roomTypeToNumber[pool[0].roomType];
      const hostelType = pool[0].hostelType;
      const roomType = pool[0].roomType;

      // Calculate pairwise scores for everyone in this pool
      const pairScores = {};
      for (let i = 0; i < pool.length; i++) {
        for (let j = i + 1; j < pool.length; j++) {
          const idA = pool[i].userId;
          const idB = pool[j].userId;
          const score = calculateCompatibility(pool[i].pref, pool[j].pref);
          pairScores[`${idA}_${idB}`] = score;
          pairScores[`${idB}_${idA}`] = score;
        }
      }

      // Greedy group formation
      const remaining = [...pool];

      while (remaining.length >= 2) {
        // Start with the pair with the highest score
        let bestScore = -1;
        let bestPair = null;

        for (let i = 0; i < remaining.length; i++) {
          for (let j = i + 1; j < remaining.length; j++) {
            const score =
              pairScores[`${remaining[i].userId}_${remaining[j].userId}`] || 0;
            if (score > bestScore) {
              bestScore = score;
              bestPair = [remaining[i], remaining[j]];
            }
          }
        }

        if (!bestPair) break;

        const group = [...bestPair];
        // Remove these two from remaining
        bestPair.forEach((s) => {
          const idx = remaining.findIndex((r) => r.userId === s.userId);
          if (idx !== -1) remaining.splice(idx, 1);
        });

        // Try to fill the group to targetSize
        while (group.length < targetSize && remaining.length > 0) {
          // Find the remaining student with highest avg score vs current group
          let bestCandidate = null;
          let bestAvgScore = -1;

          for (const candidate of remaining) {
            const avgScore =
              group.reduce((sum, member) => {
                return (
                  sum +
                  (pairScores[`${candidate.userId}_${member.userId}`] || 0)
                );
              }, 0) / group.length;

            if (avgScore > bestAvgScore) {
              bestAvgScore = avgScore;
              bestCandidate = candidate;
            }
          }

          if (bestCandidate) {
            group.push(bestCandidate);
            const idx = remaining.findIndex(
              (r) => r.userId === bestCandidate.userId
            );
            if (idx !== -1) remaining.splice(idx, 1);
          } else {
            break;
          }
        }

        // Calculate average compatibility score for the group
        let totalScore = 0;
        let pairs = 0;
        for (let i = 0; i < group.length; i++) {
          for (let j = i + 1; j < group.length; j++) {
            totalScore +=
              pairScores[`${group[i].userId}_${group[j].userId}`] || 0;
            pairs++;
          }
        }
        const avgScore = pairs > 0 ? Math.round(totalScore / pairs) : 0;

        // Determine status
        const status = group.length >= targetSize ? "COMPLETE" : "INCOMPLETE";

        // Save match
        const match = await RoommateMatch.create({
          students: group.map((s) => s.userId),
          hostelType,
          roomType,
          compatibilityScore: avgScore,
          status,
        });

        createdMatches.push(match);
        group.forEach((s) => usedStudents.add(s.userId));
      }
    }

    res.json({
      message: `Matching complete. ${createdMatches.length} groups created.`,
      created: createdMatches.length,
      matches: createdMatches,
    });
  }
});

// ── GET /api/matching/all ─────────────────────────────────────
// Warden gets all matches with student details
router.get("/all", auth, requireStaff, async (req, res) => {
  const matches = await RoommateMatch.find()
    .populate("students", "name email")
    .sort({ createdAt: -1 })
    .lean();
  res.json(matches);
});

// ── GET /api/matching/my ──────────────────────────────────────
// Student gets their own match
router.get("/my", auth, requireStudent, async (req, res) => {
  const match = await RoommateMatch.findOne({ students: req.user.id }).populate("students", "name email");
  res.json(match || null);
});


// ── PUT /api/matching/:id/add-student ─────────────────────────
// Warden manually adds an unmatched student to an incomplete group
router.put("/:id/add-student", auth, requireStaff, validateId(), async (req, res) => {
  const { studentId } = req.body || {};
  if (!mongoose.isValidObjectId(studentId)) {
    return res.status(400).json({ message: "Select a valid student" });
  }

  const match = await RoommateMatch.findById(req.params.id);
  if (!match) return res.status(404).json({ message: "Match not found" });

  const targetSize = roomTypeToNumber[match.roomType];
  if (match.students.length >= targetSize) {
    return res.status(400).json({ message: "Group is already full" });
  }

  const student = await User.findOne({ _id: studentId, role: "ROLE_STUDENT" }).select("_id").lean();
  if (!student) return res.status(404).json({ message: "Student not found" });

  if (await RoommateMatch.exists({ students: studentId })) {
    return res.status(400).json({ message: "Student already matched" });
  }

  const profile = await StudentProfile.findOne({ userId: studentId }).lean();
  if (profile?.hostelType && profile.hostelType !== match.hostelType) {
    return res.status(400).json({ message: "Student belongs to a different hostel than this group" });
  }

  match.students.push(studentId);
  if (match.students.length >= targetSize && match.status === "INCOMPLETE") {
    match.status = "COMPLETE";
  }
  await match.save();

  res.json(await RoommateMatch.findById(match._id).populate("students", "name email"));
});

// ── PUT /api/matching/:id/assign-room ─────────────────────────
// Warden assigns a room — updates the match, every member's profile and the
// occupancy of both the old and the new room.
router.put("/:id/assign-room", auth, requireStaff, validateId(), async (req, res) => {
  const roomNumber = typeof req.body?.roomId === "string" ? req.body.roomId.trim() : "";
  if (!roomNumber) return res.status(400).json({ message: "Room number is required" });

  const match = await RoommateMatch.findById(req.params.id);
  if (!match) return res.status(404).json({ message: "Match not found" });

  const room = await Room.findOne({ roomNumber });
  if (!room) return res.status(404).json({ message: `Room ${roomNumber} does not exist` });
  if (room.status === "MAINTENANCE") return res.status(400).json({ message: `Room ${roomNumber} is under maintenance` });
  if (room.hostelType !== match.hostelType) {
    return res.status(400).json({ message: `Room ${roomNumber} is in the ${room.hostelType.replace("_", " ").toLowerCase()}, but this group is for the ${match.hostelType.replace("_", " ").toLowerCase()}` });
  }

  // Beds already taken by people who are NOT in this group
  const othersInRoom = await StudentProfile.countDocuments({ roomId: roomNumber, userId: { $nin: match.students } });
  if (othersInRoom + match.students.length > room.capacity) {
    return res.status(400).json({ message: `Room ${roomNumber} has ${room.capacity - othersInRoom} free bed(s); this group needs ${match.students.length}` });
  }

  const previousRooms = await StudentProfile.distinct("roomId", { userId: { $in: match.students } });

  match.roomId = roomNumber;
  match.status = "CONFIRMED";
  await match.save();

  // Members added by hand may never have saved a profile; give them one so the
  // room assignment (and the room's occupancy) actually includes them.
  const withProfile = new Set((await StudentProfile.distinct("userId", { userId: { $in: match.students } })).map(String));
  const missing = match.students.filter((id) => !withProfile.has(String(id)));
  if (missing.length) {
    await StudentProfile.insertMany(missing.map((userId) => ({ userId, hostelType: match.hostelType, roomId: roomNumber })));
  }

  await StudentProfile.updateMany({ userId: { $in: match.students } }, { roomId: roomNumber });
  await Promise.all([...new Set([...previousRooms, roomNumber])].map(syncRoom));

  res.json(await RoommateMatch.findById(match._id).populate("students", "name email"));
});

module.exports = router;