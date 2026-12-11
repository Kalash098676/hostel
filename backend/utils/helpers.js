const Room = require("../models/Room");
const StudentProfile = require("../models/StudentProfile");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");
const isEmail = (email) => EMAIL_RE.test(email);
const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

/** Escape user input before putting it in a RegExp (prevents regex injection / ReDoS). */
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const NOT_ASSIGNED = "Not Assigned";
const ROOM_SIZE = { TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

/**
 * Recount a room's occupants from student profiles (the source of truth) and
 * update occupiedBeds/status. Rooms under maintenance keep that status.
 */
async function syncRoom(roomNumber) {
  if (!roomNumber || roomNumber === NOT_ASSIGNED) return null;
  const room = await Room.findOne({ roomNumber });
  if (!room) return null;
  room.occupiedBeds = await StudentProfile.countDocuments({ roomId: roomNumber });
  if (room.status !== "MAINTENANCE") {
    room.status = room.occupiedBeds >= room.capacity ? "FULL" : "AVAILABLE";
  }
  await room.save();
  return room;
}

module.exports = { normalizeEmail, isEmail, isNonEmptyString, escapeRegex, syncRoom, NOT_ASSIGNED, ROOM_SIZE };
