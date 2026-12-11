/**
 * Large-volume seed for the UniNest database (>= 1000 documents per collection).
 *
 *   node scratch/seed-large.js
 *
 * Safe to re-run: it first removes data created by a previous run
 * (every user with an @uninest.edu email and everything linked to them) and
 * fully replaces rooms, menus, notifications and roommate matches.
 * Other users (e.g. admin@uninest.com, real sign-ups) are kept.
 *
 * Login passwords for generated accounts:
 *   students  -> Student@123
 *   staff     -> Staff@123
 *   wardens   -> Warden@123
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");

const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const WardenProfile = require("../models/WardenProfile");
const StaffProfile = require("../models/StaffProfile");
const Preference = require("../models/Preference");
const Complaint = require("../models/Complaint");
const VisitorPass = require("../models/VisitorPass");
const Feedback = require("../models/Feedback");
const Menu = require("../models/Menu");
const Notification = require("../models/Notification");
const Room = require("../models/Room");
const RoommateMatch = require("../models/RoommateMatch");

// ---------- sizes ----------
const N = {
  students: 4000,
  staff: 1000,
  wardens: 1000,
  rooms: 1500,
  matches: 1000,
  complaints: 2500,
  feedbacks: 2500,
  visitorPasses: 2500,
  notifications: 1500,
  menus: 1000,
};
const SEED_DOMAIN = "uninest.edu";

// ---------- deterministic random ----------
let _s = 20261210;
const rand = () => ((_s = (_s * 1664525 + 1013904223) >>> 0) / 4294967296);
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const weighted = (pairs) => {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of pairs) if ((r -= w) < 0) return v;
  return pairs[pairs.length - 1][0];
};
const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};
const phone = () => String(pick([6, 7, 8, 9])) + String(int(100000000, 999999999));
const NOW = Date.now();
const DAY = 86400000;
const daysAgo = (maxDays, minDays = 0) => new Date(NOW - int(minDays * 24, maxDays * 24) * 3600000 - int(0, 3599) * 1000);
const stamp = (created) => {
  const updated = new Date(Math.min(NOW, created.getTime() + int(0, 20) * DAY));
  return { createdAt: created, updatedAt: updated };
};
const ymd = (d) => d.toISOString().slice(0, 10);

// ---------- vocab ----------
const MALE = ["Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan", "Shaurya", "Atharv", "Advik", "Pranav", "Advait", "Dhruv", "Kabir", "Ritvik", "Aarush", "Kayaan", "Darsh", "Veer", "Rohan", "Yash", "Karan", "Rahul", "Siddharth", "Aniket", "Harsh", "Manav", "Nikhil", "Parth", "Rudra", "Samar", "Tanmay", "Utkarsh", "Varun", "Devansh", "Kunal", "Mohit", "Aryan", "Laksh", "Om", "Raghav", "Shivam", "Tushar", "Abhinav", "Gaurav", "Hrithik", "Jay"];
const FEMALE = ["Saanvi", "Aanya", "Aadhya", "Aaradhya", "Ananya", "Pari", "Anika", "Navya", "Angel", "Diya", "Myra", "Sara", "Iraa", "Ahana", "Anvi", "Prisha", "Riya", "Kiara", "Avni", "Kavya", "Ishita", "Meera", "Nisha", "Pooja", "Priya", "Sneha", "Tanvi", "Shruti", "Neha", "Simran", "Aditi", "Bhavya", "Charvi", "Divya", "Esha", "Gauri", "Hiral", "Jiya", "Khushi", "Lavanya", "Mahi", "Naina", "Palak", "Radhika", "Sakshi", "Tara", "Vaani", "Yashvi", "Zoya", "Anushka"];
const LAST = ["Sharma", "Verma", "Gupta", "Singh", "Kumar", "Mehta", "Iyer", "Nair", "Reddy", "Rao", "Patel", "Shah", "Joshi", "Desai", "Kulkarni", "Chopra", "Malhotra", "Kapoor", "Bose", "Das", "Banerjee", "Mukherjee", "Chatterjee", "Pillai", "Menon", "Agarwal", "Bansal", "Jain", "Saxena", "Srivastava", "Tiwari", "Mishra", "Pandey", "Yadav", "Chauhan", "Rathore", "Thakur", "Bhatt", "Naidu", "Hegde", "Shetty", "Kaur", "Gill", "Sethi", "Arora", "Khanna", "Bhatia", "Goel", "Mittal", "Sinha"];
const BRANCHES = ["Computer Science", "Information Technology", "Electronics", "Electrical", "Mechanical", "Civil", "Chemical", "Biotechnology", "Data Science", "Artificial Intelligence", "Aerospace", "Mathematics & Computing"];
const AMENITIES = ["Wi-Fi", "AC", "Attached Bathroom", "Balcony", "Study Table", "Wardrobe", "Geyser", "Cooler", "Bookshelf", "Mini Fridge"];
const RELATIONS = ["Father", "Mother", "Brother", "Sister", "Uncle", "Aunt", "Cousin", "Guardian", "Grandfather", "Grandmother", "Friend"];
const VISIT_REASONS = ["Family visit", "Bringing winter clothes", "Dropping off books", "Medical check-up support", "Festival celebration", "Admission paperwork", "Birthday visit", "Delivering home-cooked food", "Fee payment discussion", "Picking up for weekend trip", "Parent-teacher meeting", "Delivering laptop"];

const COMPLAINT_TEMPLATES = [
  ["AC Water Leakage", "Water is leaking from the AC unit onto the study table.", "HIGH"],
  ["Wi-Fi Signal Weak", "Wi-Fi keeps disconnecting every few minutes in the room.", "MEDIUM"],
  ["Bathroom Light Flickering", "The bathroom tube light flickers continuously.", "LOW"],
  ["Ceiling Fan Not Working", "The ceiling fan stopped working and makes a grinding noise.", "HIGH"],
  ["Broken Window Latch", "The window latch is broken and the window won't close.", "MEDIUM"],
  ["Tap Leaking", "The washbasin tap leaks constantly and wastes water.", "LOW"],
  ["Geyser Not Heating", "No hot water from the geyser since yesterday.", "MEDIUM"],
  ["Power Socket Sparking", "The power socket near the bed sparks when plugging in a charger.", "HIGH"],
  ["Door Lock Jammed", "The room door lock is jammed and hard to open.", "HIGH"],
  ["Cockroach Infestation", "Cockroaches seen in the room; pest control needed.", "MEDIUM"],
  ["Clogged Drain", "The bathroom drain is clogged and water is overflowing.", "HIGH"],
  ["Mattress Torn", "The mattress is torn and springs are coming out.", "LOW"],
  ["Wardrobe Hinge Broken", "The wardrobe door hinge broke off.", "LOW"],
  ["Mess Food Quality", "Food served at dinner was undercooked.", "MEDIUM"],
  ["Noise After Quiet Hours", "Loud music from the neighbouring room after 11 PM.", "LOW"],
  ["Water Cooler Not Cooling", "The floor water cooler only gives warm water.", "MEDIUM"],
  ["Laundry Machine Broken", "Washing machine on this floor doesn't spin.", "MEDIUM"],
  ["Room Not Cleaned", "Housekeeping hasn't cleaned the room this week.", "LOW"],
  ["Study Lamp Not Working", "The study lamp provided does not switch on.", "LOW"],
  ["Seepage on Wall", "Damp patch and seepage on the wall near the window.", "MEDIUM"],
];
const FEEDBACK_BY_RATING = {
  1: ["Food was cold and tasteless today.", "Found a hair in the dal, very disappointing.", "Breakfast ran out before 8:30 AM again.", "Rice was undercooked at lunch."],
  2: ["Too oily, please reduce the oil.", "Portions were small for dinner.", "Same sabzi repeated three days in a row.", "Chapatis were hard and dry."],
  3: ["Food was okay, nothing special.", "Decent meal but could use more variety.", "Snacks were good, dinner average.", "Average taste, but the mess was clean."],
  4: ["Paneer dish was really good today.", "Breakfast variety is great, keep it up.", "Liked the Sunday special thali.", "Fresh salad and good dal today."],
  5: ["Best biryani I've had in the hostel!", "Idli sambar was super fresh this morning.", "Gulab jamun was amazing, thank you mess team!", "Excellent food and quick service."],
};
const NOTIFICATION_GENERAL = [
  "Weekly hostel cleanliness inspection scheduled for Friday at 10 AM.",
  "Mess special Sunday lunch thali starts at 12:30 PM.",
  "Water supply will be interrupted on Block {b} from 2 PM to 4 PM.",
  "Fire drill on {d} at 5 PM. Please assemble in the main courtyard.",
  "Hostel fee for next semester is due by {d}.",
  "Pest control in Block {b} on {d}. Keep food items sealed.",
  "Wi-Fi maintenance tonight from 1 AM to 3 AM.",
  "Lost and found: items collected at the warden office.",
  "Cultural night registrations close on {d}.",
  "Laundry service timings changed to 8 AM - 6 PM.",
];

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const FOOD = {
  BREAKFAST: ["Poha", "Upma", "Aloo Paratha", "Idli Sambar", "Masala Dosa", "Puri Bhaji", "Uttapam", "Chole Bhature", "Bread Omelette", "Boiled Eggs", "Cornflakes & Milk", "Banana", "Tea / Coffee", "Curd", "Sprouts Salad", "Methi Thepla", "Vada Sambar", "Pongal"],
  LUNCH: ["Dal Tadka", "Rajma Masala", "Kadi Pakoda", "Chole Masala", "Mix Veg", "Aloo Gobi", "Bhindi Masala", "Palak Paneer", "Jeera Rice", "Steamed Rice", "Peas Pulao", "Roti", "Phulka", "Salad", "Papad", "Raita", "Sambar Rice", "Veg Kolhapuri"],
  SNACKS: ["Samosa", "Veg Cutlet", "Bread Pakora", "Dhokla", "Pav Bhaji", "Bhel Puri", "Kachori", "Spring Roll", "French Fries", "Maggi", "Masala Chai", "Lemon Tea", "Cold Coffee", "Biscuits"],
  DINNER: ["Paneer Butter Masala", "Dal Makhani", "Malai Kofta", "Kadhai Paneer", "Chicken Curry", "Egg Curry", "Veg Biryani", "Mix Veg Handi", "Shahi Paneer", "Butter Naan", "Roti", "Jeera Rice", "Gulab Jamun", "Kheer", "Rasgulla", "Halwa", "Ice Cream", "Jalebi"],
};
const CANONICAL_MENU = {
  MONDAY: { BREAKFAST: ["Poha", "Boiled Eggs", "Tea / Coffee", "Banana"], LUNCH: ["Dal Tadka", "Mix Veg", "Jeera Rice", "Roti", "Salad"], SNACKS: ["Samosa", "Masala Chai"], DINNER: ["Paneer Butter Masala", "Dal Makhani", "Naan / Roti", "Gulab Jamun"] },
  TUESDAY: { BREAKFAST: ["Aloo Paratha", "Curd", "Tea / Coffee"], LUNCH: ["Rajma Masala", "Steamed Rice", "Roti", "Cucumber Salad"], SNACKS: ["Veg Cutlet", "Tea"], DINNER: ["Kadhai Chicken / Kadhai Paneer", "Biryani Rice", "Butter Roti", "Kheer"] },
  WEDNESDAY: { BREAKFAST: ["Idli Sambar", "Coconut Chutney", "Coffee"], LUNCH: ["Kadi Pakoda", "Jeera Rice", "Chapati", "Papad"], SNACKS: ["Bread Pakora", "Tea"], DINNER: ["Sev Tamatar", "Dal Fry", "Plain Rice", "Roti", "Rasgulla"] },
  THURSDAY: { BREAKFAST: ["Chole Bhature", "Lassi / Tea"], LUNCH: ["Veg Kolhapuri", "Yellow Dal", "Rice", "Phulka"], SNACKS: ["Dhokla", "Green Chutney", "Tea"], DINNER: ["Malai Kofta", "Jeera Rice", "Butter Naan", "Ice Cream"] },
  FRIDAY: { BREAKFAST: ["Puri Bhaji", "Tea / Milk"], LUNCH: ["Palak Paneer", "Dal Makhani", "Peas Pulao", "Roti"], SNACKS: ["Pav Bhaji", "Lemon Tea"], DINNER: ["Chicken Curry / Egg Curry / Shahi Paneer", "Veg Pulao", "Roti", "Halwa"] },
  SATURDAY: { BREAKFAST: ["Uttapam", "Tomato Chutney", "Tea"], LUNCH: ["Aloo Gobi", "Dal Tadka", "Steamed Rice", "Roti"], SNACKS: ["Bhel Puri", "Tea"], DINNER: ["Mix Veg Handi", "Dal Fry", "Jeera Rice", "Jalebi"] },
  SUNDAY: { BREAKFAST: ["Masala Dosa", "Sambar", "Filter Coffee"], LUNCH: ["Special Sunday Thali", "Veg Dum Biryani", "Raita", "Sweet Paan"], SNACKS: ["French Fries", "Cold Coffee"], DINNER: ["Dal Makhani", "Paneer Do Pyaza", "Stuffed Naan", "Brownie with Ice Cream"] },
};

const ROOM_SIZE = { TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
const SIZE_TO_TYPE = { 2: "TWO", 3: "THREE", 4: "FOUR", 5: "FIVE" };

// ---------- helpers ----------
const usedEmails = new Set();
function makePerson(gender, prefix) {
  const first = pick(gender === "FEMALE" ? FEMALE : gender === "MALE" ? MALE : rand() < 0.5 ? MALE : FEMALE);
  const last = pick(LAST);
  let base = `${first}.${last}`.toLowerCase();
  let email, n = 0;
  do {
    email = `${prefix}${base}${n ? n : ""}@${SEED_DOMAIN}`;
    n = n ? n + 1 : int(1, 99);
  } while (usedEmails.has(email));
  usedEmails.add(email);
  return { name: `${first} ${last}`, email };
}

async function insertInBatches(Model, docs, label, size = 1000) {
  for (let i = 0; i < docs.length; i += size) {
    await Model.insertMany(docs.slice(i, i + size), { ordered: true, timestamps: false });
  }
  console.log(`  ✓ ${label.padEnd(16)} ${docs.length}`);
}

// ---------- main ----------
async function main() {
  const t0 = Date.now();
  await connectDB();

  // 1. Clean up a previous run
  console.log("Removing previous seed data...");
  const oldIds = (await User.find({ email: new RegExp(`@${SEED_DOMAIN.replace(".", "\\.")}$`) }, "_id")).map((u) => u._id);
  await Promise.all([
    StudentProfile.deleteMany({ userId: { $in: oldIds } }),
    WardenProfile.deleteMany({ userId: { $in: oldIds } }),
    StaffProfile.deleteMany({ userId: { $in: oldIds } }),
    Preference.deleteMany({ userId: { $in: oldIds } }),
    Complaint.deleteMany({ userId: { $in: oldIds } }),
    Feedback.deleteMany({ userId: { $in: oldIds } }),
    VisitorPass.deleteMany({ userId: { $in: oldIds } }),
    Room.deleteMany({}),
    Menu.deleteMany({}),
    Notification.deleteMany({}),
    RoommateMatch.deleteMany({}),
  ]);
  await User.deleteMany({ _id: { $in: oldIds } });
  console.log(`  removed ${oldIds.length} previously seeded users`);

  const [studentHash, staffHash, wardenHash] = await Promise.all([
    bcrypt.hash("Student@123", 10),
    bcrypt.hash("Staff@123", 10),
    bcrypt.hash("Warden@123", 10),
  ]);

  console.log("Generating data...");

  // 2. Students + profiles + preferences
  const users = [];
  const students = []; // { _id, gender, hostelType, pref, created, ... }
  for (let i = 0; i < N.students; i++) {
    const gender = weighted([["MALE", 49], ["FEMALE", 49], ["OTHER", 2]]);
    const hostelType = gender === "MALE" ? "BOYS_HOSTEL" : gender === "FEMALE" ? "GIRLS_HOSTEL" : pick(["BOYS_HOSTEL", "GIRLS_HOSTEL"]);
    const { name, email } = makePerson(gender, "");
    const created = daysAgo(540, 1);
    const _id = new mongoose.Types.ObjectId();
    users.push({ _id, name, email, password: studentHash, contactNo: phone(), role: "ROLE_STUDENT", ...stamp(created) });
    students.push({
      _id, gender, hostelType, created,
      year: int(1, 4),
      branch: pick(BRANCHES),
      pref: {
        scheduleType: pick(["MORNING_PERSON", "NIGHT_PERSON", "FLEXIBLE"]),
        cleanlinessLevel: pick(["HIGH", "MEDIUM", "LOW"]),
        noisePreference: pick(["QUIET", "OKAY", "NOISY"]),
        studyPreference: pick(["ALONE", "GROUP", "FLEXIBLE"]),
        allergy: weighted([["NONE", 70], ["DIRT", 12], ["PERFUME", 10], ["OTHERS", 8]]),
        roomTempPreference: pick(["CHILLED", "COOL", "NORMAL", "FLEXIBLE"]),
        roomType: weighted([["TWO", 40], ["THREE", 30], ["FOUR", 20], ["FIVE", 10]]),
      },
      roomId: "Not Assigned",
    });
  }

  // 3. Staff
  const staffProfiles = [];
  for (let i = 0; i < N.staff; i++) {
    const { name, email } = makePerson(pick(["MALE", "FEMALE"]), "staff.");
    const _id = new mongoose.Types.ObjectId();
    const created = daysAgo(900, 1);
    users.push({ _id, name, email, password: staffHash, contactNo: phone(), role: "ROLE_STAFF", ...stamp(created) });
    staffProfiles.push({
      userId: _id,
      dept: weighted([["HOUSEKEEPING", 22], ["CLEANING", 20], ["MESS", 18], ["SECURITY", 18], ["MAINTENANCE", 14], ["LAUNDRY", 8]]),
      shift: weighted([["MORNING", 35], ["AFTERNOON", 25], ["NIGHT", 25], ["FULL_DAY", 15]]),
      hostelType: pick(["BOYS_HOSTEL", "GIRLS_HOSTEL"]),
      ...stamp(created),
    });
  }

  // 4. Wardens
  const wardenProfiles = [];
  for (let i = 0; i < N.wardens; i++) {
    const g = pick(["MALE", "FEMALE"]);
    const { name, email } = makePerson(g, "warden.");
    const _id = new mongoose.Types.ObjectId();
    const created = daysAgo(1200, 1);
    const contactNo = phone();
    users.push({ _id, name, email, password: wardenHash, contactNo, role: "ROLE_WARDEN", ...stamp(created) });
    wardenProfiles.push({ userId: _id, contactNo, hostelType: g === "MALE" ? "BOYS_HOSTEL" : "GIRLS_HOSTEL", ...stamp(created) });
  }

  // 5. Rooms: boys in blocks A-C, girls in D-F, 5 floors each
  const rooms = [];
  const blocks = { BOYS_HOSTEL: ["A", "B", "C"], GIRLS_HOSTEL: ["D", "E", "F"] };
  const perBlockFloor = Math.ceil(N.rooms / 30);
  outer: for (const hostelType of ["BOYS_HOSTEL", "GIRLS_HOSTEL"]) {
    for (const block of blocks[hostelType]) {
      for (let floor = 1; floor <= 5; floor++) {
        for (let n = 1; n <= perBlockFloor; n++) {
          if (rooms.length >= N.rooms) break outer;
          const amenities = shuffle([...AMENITIES]).slice(0, int(2, 6));
          if (!amenities.includes("Wi-Fi")) amenities.unshift("Wi-Fi");
          rooms.push({
            roomNumber: `${block}${floor}${String(n).padStart(2, "0")}`,
            block, floor, hostelType, amenities,
            capacity: weighted([[2, 40], [3, 30], [4, 20], [5, 10]]),
            occupants: [],
            maintenance: rand() < 0.03,
          });
        }
      }
    }
  }
  const freeRooms = {}; // `${hostelType}|${capacity}` -> empty rooms
  for (const r of rooms) {
    if (r.maintenance) continue;
    (freeRooms[`${r.hostelType}|${r.capacity}`] ||= []).push(r);
  }
  for (const k in freeRooms) shuffle(freeRooms[k]);

  // 6. Roommate matches: group students with the same hostel + room type, no student in two matches
  const buckets = {};
  for (const s of shuffle([...students])) (buckets[`${s.hostelType}|${s.pref.roomType}`] ||= []).push(s);
  const bucketKeys = Object.keys(buckets);
  const matches = [];
  const matched = new Set();
  let progress = true;
  while (matches.length < N.matches && progress) {
    progress = false;
    for (const key of bucketKeys) {
      if (matches.length >= N.matches) break;
      const [hostelType, roomType] = key.split("|");
      const size = ROOM_SIZE[roomType];
      let status = weighted([["CONFIRMED", 40], ["COMPLETE", 35], ["INCOMPLETE", 25]]);
      const groupSize = status === "INCOMPLETE" ? int(1, size - 1) : size;
      if (buckets[key].length < groupSize) continue;
      progress = true;
      const group = buckets[key].splice(0, groupSize);
      group.forEach((s) => matched.add(String(s._id)));

      let roomId = null;
      if (status === "CONFIRMED") {
        const room = (freeRooms[`${hostelType}|${size}`] || []).pop();
        if (room) {
          roomId = room.roomNumber;
          group.forEach((s) => { s.roomId = roomId; room.occupants.push(s); });
        } else {
          status = "COMPLETE";
        }
      }
      // Score: share of identical preference answers across the group
      const fields = ["scheduleType", "cleanlinessLevel", "noisePreference", "studyPreference", "roomTempPreference"];
      let agree = 0, total = 0;
      for (const f of fields) for (let a = 0; a < group.length; a++) for (let b = a + 1; b < group.length; b++) {
        total++; if (group[a].pref[f] === group[b].pref[f]) agree++;
      }
      const compatibilityScore = total ? Math.min(100, Math.round(55 + (agree / total) * 45)) : int(60, 90);
      const created = new Date(Math.max(...group.map((s) => s.created.getTime())) + int(1, 72) * 3600000);
      matches.push({ students: group.map((s) => s._id), hostelType, roomType, compatibilityScore, status, roomId, ...stamp(new Date(Math.min(created, NOW))) });
    }
  }
  if (matches.length < N.matches) throw new Error(`Only ${matches.length} matches possible; increase N.students`);

  // 7. Put ~60% of the remaining students in partly-filled rooms
  const openRooms = rooms.filter((r) => !r.maintenance);
  for (const s of students) {
    if (s.roomId !== "Not Assigned" || matched.has(String(s._id))) continue;
    if (rand() > 0.6) continue;
    const candidates = openRooms.filter((r) => r.hostelType === s.hostelType && r.occupants.length < r.capacity);
    if (!candidates.length) continue;
    const room = pick(candidates);
    s.roomId = room.roomNumber;
    room.occupants.push(s);
  }

  const roomDocs = rooms.map((r) => ({
    roomNumber: r.roomNumber, block: r.block, floor: r.floor, capacity: r.capacity, hostelType: r.hostelType, amenities: r.amenities,
    occupiedBeds: r.occupants.length,
    status: r.maintenance ? "MAINTENANCE" : r.occupants.length >= r.capacity ? "FULL" : "AVAILABLE",
    ...stamp(daysAgo(1000, 600)),
  }));

  const studentProfiles = students.map((s) => ({
    userId: s._id, branch: s.branch, year: s.year, gender: s.gender, hostelType: s.hostelType, roomId: s.roomId,
    parentContactNo: phone(), profileComplete: rand() < 0.85, ...stamp(s.created),
  }));
  const preferences = students.map((s) => ({ userId: s._id, ...s.pref, ...stamp(new Date(s.created.getTime() + int(0, 48) * 3600000)) }));

  // 8. Complaints (from students who live in a room)
  const housed = students.filter((s) => s.roomId !== "Not Assigned");
  const complaints = [];
  for (let i = 0; i < N.complaints; i++) {
    const s = pick(housed);
    const [title, description, priority] = pick(COMPLAINT_TEMPLATES);
    const created = daysAgo(Math.max(1, Math.floor((NOW - s.created) / DAY)));
    const age = (NOW - created) / DAY;
    const status = age > 30 ? weighted([["RESOLVED", 85], ["IN_PROGRESS", 10], ["PENDING", 5]])
      : age > 7 ? weighted([["RESOLVED", 50], ["IN_PROGRESS", 30], ["PENDING", 20]])
      : weighted([["RESOLVED", 15], ["IN_PROGRESS", 30], ["PENDING", 55]]);
    complaints.push({ userId: s._id, title, description, roomId: s.roomId, priority, status, ...stamp(created) });
  }

  // 9. Feedback
  const feedbacks = [];
  for (let i = 0; i < N.feedbacks; i++) {
    const s = pick(students);
    const rating = weighted([[1, 6], [2, 10], [3, 24], [4, 35], [5, 25]]);
    feedbacks.push({ userId: s._id, rating, comment: pick(FEEDBACK_BY_RATING[rating]), ...stamp(daysAgo(Math.max(1, Math.floor((NOW - s.created) / DAY)))) });
  }

  // 10. Visitor passes
  const visitorPasses = [];
  const usedCodes = new Set();
  for (let i = 0; i < N.visitorPasses; i++) {
    const s = pick(students);
    const created = daysAgo(Math.max(1, Math.floor((NOW - s.created) / DAY)));
    const visit = new Date(created.getTime() + int(1, 14) * DAY);
    const past = visit.getTime() < NOW;
    let passCode;
    do { passCode = `VP-${int(1000, 9999)}-${int(1000, 9999)}`; } while (usedCodes.has(passCode));
    usedCodes.add(passCode);
    const h = int(9, 18);
    visitorPasses.push({
      userId: s._id,
      visitorName: `${pick(rand() < 0.5 ? MALE : FEMALE)} ${pick(LAST)}`,
      relation: pick(RELATIONS),
      phone: phone(),
      visitDate: ymd(visit),
      visitTime: `${String(((h + 11) % 12) + 1).padStart(2, "0")}:${pick(["00", "15", "30", "45"])} ${h < 12 ? "AM" : "PM"}`,
      reason: pick(VISIT_REASONS),
      passCode,
      status: past ? weighted([["EXPIRED", 60], ["APPROVED", 25], ["REJECTED", 15]]) : weighted([["PENDING", 45], ["APPROVED", 45], ["REJECTED", 10]]),
      ...stamp(created),
    });
  }

  // 11. Notifications
  const notifications = [];
  for (let i = 0; i < N.notifications; i++) {
    const type = weighted([["NEW_STUDENT", 25], ["NEW_COMPLAINT", 30], ["NEW_FEEDBACK", 20], ["GENERAL", 25]]);
    const created = daysAgo(365);
    let message;
    if (type === "NEW_STUDENT") message = `New student registered: ${users[int(0, N.students - 1)].name}`;
    else if (type === "NEW_COMPLAINT") { const c = pick(complaints); message = `New complaint in room ${c.roomId}: ${c.title}`; }
    else if (type === "NEW_FEEDBACK") message = `New mess feedback received (${int(1, 5)}★)`;
    else message = pick(NOTIFICATION_GENERAL).replace("{b}", pick(["A", "B", "C", "D", "E", "F"])).replace("{d}", ymd(new Date(created.getTime() + int(2, 10) * DAY)));
    notifications.push({ message, type, unread: (NOW - created) / DAY < 14 ? rand() < 0.7 : rand() < 0.05, ...stamp(created) });
  }

  // 12. Menus: the app shows menus[0], so the canonical menu goes in first (oldest createdAt)
  const menus = [{ meals: CANONICAL_MENU, ...stamp(new Date(NOW - 1100 * DAY)) }];
  for (let i = 1; i < N.menus; i++) {
    const meals = {};
    for (const d of DAYS) {
      meals[d] = {};
      for (const m of Object.keys(FOOD)) meals[d][m] = shuffle([...FOOD[m]]).slice(0, int(2, 5));
    }
    menus.push({ meals, ...stamp(new Date(NOW - (1099 - i) * DAY)) });
  }

  // ---------- write ----------
  console.log("Writing to MongoDB...");
  await insertInBatches(User, users, "users");
  await insertInBatches(StudentProfile, studentProfiles, "studentprofiles");
  await insertInBatches(Preference, preferences, "preferences");
  await insertInBatches(StaffProfile, staffProfiles, "staffprofiles");
  await insertInBatches(WardenProfile, wardenProfiles, "wardenprofiles");
  await insertInBatches(Room, roomDocs, "rooms");
  await insertInBatches(RoommateMatch, matches, "roommatematches");
  await insertInBatches(Complaint, complaints, "complaints");
  await insertInBatches(Feedback, feedbacks, "feedbacks");
  await insertInBatches(VisitorPass, visitorPasses, "visitorpasses");
  await insertInBatches(Notification, notifications, "notifications");
  await insertInBatches(Menu, menus, "menus", 200);

  // Indexes for the lookups the app does most
  await Promise.all([
    StudentProfile.collection.createIndex({ roomId: 1 }),
    Complaint.collection.createIndex({ userId: 1 }),
    Complaint.collection.createIndex({ createdAt: -1 }),
    Feedback.collection.createIndex({ userId: 1 }),
    VisitorPass.collection.createIndex({ userId: 1 }),
    VisitorPass.collection.createIndex({ createdAt: -1 }),
    RoommateMatch.collection.createIndex({ students: 1 }),
    User.collection.createIndex({ role: 1, createdAt: -1 }),
    Notification.collection.createIndex({ createdAt: -1 }),
  ]);
  console.log("  ✓ indexes created");

  console.log(`\nDone in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  console.log("Logins:  <any student email> / Student@123   staff.* / Staff@123   warden.* / Warden@123");
  console.log(`Example student: ${users[0].email}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
