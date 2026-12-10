/**
 * End-to-end API tests for the UniNest backend.
 *
 *   1. Start the server:   npm run dev
 *   2. Run the tests:      npm test
 *
 * Uses Node's built-in test runner (no extra dependencies). Talks to a running
 * server over HTTP and to MongoDB directly only to check password hashing and to
 * clean up the records it created.
 *
 * Env: API_URL (default http://localhost:8080), TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD.
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true });
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const BASE = process.env.API_URL || "http://localhost:8080";
const ADMIN = {
  email: process.env.TEST_ADMIN_EMAIL || "admin@uninest.com",
  password: process.env.TEST_ADMIN_PASSWORD || "Admin@123456",
};
const RUN = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const TEST_DOMAIN = "apitest.uninest.dev";
const email = (tag) => `${tag}.${RUN}@${TEST_DOMAIN}`;
const FAKE_ID = "64b000000000000000000000";

async function call(method, path, { token, body, raw, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body !== undefined || raw !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}

const ctx = {};
let db;

before(async () => {
  const health = await call("GET", "/api/health").catch(() => null);
  if (!health || health.status !== 200) throw new Error(`Server not reachable/healthy at ${BASE}`);
  await mongoose.connect(process.env.MONGO_URI, { dbName: process.env.DB_NAME || "uninest" });
  db = mongoose.connection.db;
});

after(async () => {
  if (!db) return;
  const users = await db.collection("users").find({ email: new RegExp(`@${TEST_DOMAIN.replace(/\./g, "\\.")}$`) }, { projection: { _id: 1 } }).toArray();
  const ids = users.map((u) => u._id);
  for (const col of ["studentprofiles", "preferences", "staffprofiles", "wardenprofiles", "complaints", "feedbacks", "visitorpasses"]) {
    await db.collection(col).deleteMany({ userId: { $in: ids } });
  }
  await db.collection("roommatematches").deleteMany({ students: { $in: ids } });
  if (ctx.menuId) await db.collection("menus").deleteOne({ _id: new mongoose.Types.ObjectId(ctx.menuId) });
  await db.collection("users").deleteMany({ _id: { $in: ids } });
  await db.collection("rooms").deleteMany({ roomNumber: new RegExp(`^T${RUN}`) });
  await db.collection("notifications").deleteMany({ message: new RegExp(RUN) });
  await mongoose.disconnect();
});

// ───────────────────────────────── Auth ─────────────────────────────────
describe("Authentication", () => {
  it("registers a new student (201, token, no password in response)", async () => {
    const r = await call("POST", "/api/auth/register", {
      body: { name: "Api Tester", email: email("Student"), password: "secret123", contactNo: "9000000001" },
    });
    assert.equal(r.status, 201);
    assert.ok(r.data.token);
    assert.equal(r.data.role, "ROLE_STUDENT");
    assert.equal(r.data.password, undefined);
    ctx.student = r.data;
  });

  it("stores the password as a bcrypt hash, not plain text", async () => {
    const u = await db.collection("users").findOne({ email: email("student") });
    assert.ok(u, "user saved");
    assert.notEqual(u.password, "secret123");
    assert.match(u.password, /^\$2[aby]\$\d{2}\$/);
  });

  it("rejects duplicate registration (case-insensitive)", async () => {
    const r = await call("POST", "/api/auth/register", { body: { name: "Dup", email: email("STUDENT"), password: "secret123" } });
    assert.equal(r.status, 400);
    assert.match(r.data.message, /already/i);
  });

  it("rejects registration with missing fields", async () => {
    const r = await call("POST", "/api/auth/register", { body: { email: email("x") } });
    assert.equal(r.status, 400);
  });

  it("rejects registration with an invalid email", async () => {
    const r = await call("POST", "/api/auth/register", { body: { name: "X", email: "not-an-email", password: "secret123" } });
    assert.equal(r.status, 400);
  });

  it("rejects a password shorter than 6 characters", async () => {
    const r = await call("POST", "/api/auth/register", { body: { name: "X", email: email("short"), password: "123" } });
    assert.equal(r.status, 400);
  });

  it("does not let a public sign-up choose a privileged role", async () => {
    const r = await call("POST", "/api/auth/register", { body: { name: "Sneaky", email: email("sneaky"), password: "secret123", role: "ROLE_WARDEN" } });
    assert.equal(r.status, 201);
    assert.equal(r.data.role, "ROLE_STUDENT");
  });

  it("logs in with valid credentials (email case-insensitive)", async () => {
    const r = await call("POST", "/api/auth/login", { body: { email: email("STUDENT").toUpperCase(), password: "secret123" } });
    assert.equal(r.status, 200);
    assert.ok(r.data.token);
    assert.equal(r.data.name, "Api Tester");
  });

  it("rejects a wrong password with a generic message", async () => {
    const r = await call("POST", "/api/auth/login", { body: { email: email("student"), password: "wrong-pass" } });
    assert.equal(r.status, 400);
    assert.match(r.data.message, /invalid/i);
  });

  it("logs in the admin/warden", async () => {
    const r = await call("POST", "/api/auth/login", { body: ADMIN });
    assert.equal(r.status, 200, `admin login: ${JSON.stringify(r.data)}`);
    assert.equal(r.data.role, "ROLE_WARDEN");
    ctx.warden = r.data;
  });

  it("returns 401 without a token", async () => {
    const r = await call("GET", "/api/student/profile");
    assert.equal(r.status, 401);
  });

  it("returns 401 with a forged/invalid token", async () => {
    const r = await call("GET", "/api/student/profile", { token: "abc.def.ghi" });
    assert.equal(r.status, 401);
  });
});

// ───────────────────────────── Authorization ─────────────────────────────
describe("Role-based authorization (student must be blocked from warden actions)", () => {
  const cases = [
    ["GET", "/api/warden/dashboard"],
    ["GET", "/api/warden/all-students"],
    ["GET", "/api/warden/rooms"],
    ["GET", "/api/warden/reports"],
    ["GET", "/api/complaint"],
    ["GET", "/api/feedback"],
    ["GET", "/api/visitor-pass/all"],
    ["GET", "/api/matching/all"],
    ["POST", "/api/matching/run"],
    ["PUT", `/api/complaint/${FAKE_ID}`, { status: "RESOLVED" }],
    ["PUT", `/api/visitor-pass/${FAKE_ID}/status`, { status: "APPROVED" }],
    ["POST", "/api/notification", { message: "hack" }],
    ["POST", "/api/warden/register-staff", { name: "x", email: "x@y.z", generatedPassword: "secret123" }],
    ["DELETE", `/api/warden/student/${FAKE_ID}`],
    ["POST", "/api/menu", { meals: {} }],
  ];
  for (const [method, path, body] of cases) {
    it(`${method} ${path} → 403 for a student`, async () => {
      const r = await call(method, path, { token: ctx.student.token, body });
      assert.equal(r.status, 403, `got ${r.status}: ${JSON.stringify(r.data).slice(0, 120)}`);
    });
  }
});

// ───────────────────────────── Student flows ─────────────────────────────
describe("Student features", () => {
  it("reads own profile", async () => {
    const r = await call("GET", "/api/student/profile", { token: ctx.student.token });
    assert.equal(r.status, 200);
    assert.equal(r.data.email, email("student"));
  });

  it("updates profile incl. name and contact number", async () => {
    const r = await call("PUT", "/api/student/profile", {
      token: ctx.student.token,
      body: { name: "Api Tester Updated", contactNo: "9000000002", branch: "Computer Science", year: 2, gender: "MALE", hostelType: "BOYS_HOSTEL", parentContactNo: "9000000003" },
    });
    assert.equal(r.status, 200);
    const p = await call("GET", "/api/student/profile", { token: ctx.student.token });
    assert.equal(p.data.name, "Api Tester Updated");
    assert.equal(p.data.contactNo, "9000000002");
    assert.equal(p.data.profileComplete, true);
  });

  it("rejects an invalid profile value (year 9)", async () => {
    const r = await call("PUT", "/api/student/profile", { token: ctx.student.token, body: { year: 9 } });
    assert.equal(r.status, 400);
  });

  it("rejects invalid preference values", async () => {
    const r = await call("POST", "/api/preference", { token: ctx.student.token, body: { scheduleType: "SOMETIMES" } });
    assert.equal(r.status, 400);
  });

  it("saves and reads preferences", async () => {
    const body = { scheduleType: "NIGHT_PERSON", cleanlinessLevel: "HIGH", noisePreference: "QUIET", studyPreference: "ALONE", allergy: "NONE", roomTempPreference: "COOL", roomType: "TWO" };
    const r = await call("POST", "/api/preference", { token: ctx.student.token, body });
    assert.equal(r.status, 201);
    const g = await call("GET", "/api/preference", { token: ctx.student.token });
    assert.equal(g.data.scheduleType, "NIGHT_PERSON");
  });

  it("rejects a complaint with missing fields", async () => {
    const r = await call("POST", "/api/complaint", { token: ctx.student.token, body: { title: "" } });
    assert.equal(r.status, 400);
  });

  it("files a complaint and lists it", async () => {
    const r = await call("POST", "/api/complaint", { token: ctx.student.token, body: { title: `Fan broken ${RUN}`, description: "Fan makes noise", roomId: "A101" } });
    assert.equal(r.status, 201);
    ctx.complaintId = r.data._id;
    const my = await call("GET", "/api/complaint/my", { token: ctx.student.token });
    assert.ok(my.data.some((c) => c._id === ctx.complaintId));
  });

  it("rejects feedback with rating out of range", async () => {
    const r = await call("POST", "/api/feedback", { token: ctx.student.token, body: { rating: 6, comment: "x" } });
    assert.equal(r.status, 400);
  });

  it("submits feedback", async () => {
    const r = await call("POST", "/api/feedback", { token: ctx.student.token, body: { rating: 4, comment: "Nice food" } });
    assert.equal(r.status, 201);
  });

  it("requests a visitor pass – it starts PENDING even if the student asks for APPROVED", async () => {
    const r = await call("POST", "/api/visitor-pass", {
      token: ctx.student.token,
      body: { visitorName: "Parent Tester", relation: "Parent", phone: "9000000004", visitDate: "2027-01-10", visitTime: "10:00 AM", reason: "Visit", status: "APPROVED", studentId: FAKE_ID },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.status, "PENDING");
    assert.equal(String(r.data.userId?._id || r.data.userId), String(ctx.student.id));
    ctx.passId = r.data._id;
  });

  it("lists own visitor passes", async () => {
    const r = await call("GET", "/api/visitor-pass/my", { token: ctx.student.token });
    assert.equal(r.status, 200);
    assert.ok(r.data.some((p) => p._id === ctx.passId));
  });

  it("reads the mess menu (single current menu)", async () => {
    const r = await call("GET", "/api/menu", { token: ctx.student.token });
    assert.equal(r.status, 200);
    assert.ok(Array.isArray(r.data) && r.data.length <= 1);
  });

  it("reads own roommate match (null when unmatched)", async () => {
    const r = await call("GET", "/api/matching/my", { token: ctx.student.token });
    assert.equal(r.status, 200);
  });

  it("reads announcements", async () => {
    const r = await call("GET", "/api/notification", { token: ctx.student.token });
    assert.equal(r.status, 200);
    assert.ok(Array.isArray(r.data));
    assert.ok(r.data.every((n) => !["NEW_STUDENT", "NEW_COMPLAINT", "NEW_FEEDBACK"].includes(n.type)), "students only see announcements");
  });

  it("sends an SOS that identifies the student", async () => {
    const r = await call("POST", "/api/notification/sos", { token: ctx.student.token, body: {} });
    assert.equal(r.status, 201);
    assert.match(r.data.message, /Api Tester Updated/);
    await db.collection("notifications").updateOne({ _id: new mongoose.Types.ObjectId(r.data._id) }, { $set: { message: `${r.data.message} ${RUN}` } });
  });
});

// ───────────────────────────── Warden flows ─────────────────────────────
describe("Warden features", () => {
  it("dashboard returns aggregate metrics", async () => {
    const r = await call("GET", "/api/warden/dashboard", { token: ctx.warden.token });
    assert.equal(r.status, 200);
    for (const k of ["totalStudents", "totalRooms", "occupiedBeds", "pendingComplaints", "activityFeed"]) assert.ok(k in r.data, k);
  });

  it("all-students includes the test student with VERIFIED/PENDING status and no passwords", async () => {
    const r = await call("GET", "/api/warden/all-students?search=" + encodeURIComponent(RUN), { token: ctx.warden.token });
    assert.equal(r.status, 200);
    const s = r.data.find((x) => x.email === email("student"));
    assert.ok(s, "test student listed");
    assert.ok(["VERIFIED", "PENDING"].includes(s.status));
    assert.ok(!JSON.stringify(r.data).includes("password"));
  });

  it("student detail endpoint returns user, profile and preference", async () => {
    const r = await call("GET", `/api/warden/student/${ctx.student.id}`, { token: ctx.warden.token });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.email, email("student"));
    assert.ok(r.data.profile);
    assert.ok(r.data.preference);
    assert.equal(r.data.user.password, undefined);
  });

  it("student detail: malformed id → 400, unknown id → 404", async () => {
    assert.equal((await call("GET", "/api/warden/student/not-an-id", { token: ctx.warden.token })).status, 400);
    assert.equal((await call("GET", `/api/warden/student/${FAKE_ID}`, { token: ctx.warden.token })).status, 404);
  });

  it("lists all complaints with student info", async () => {
    const r = await call("GET", "/api/complaint", { token: ctx.warden.token });
    assert.equal(r.status, 200);
    const c = r.data.find((x) => x._id === ctx.complaintId);
    assert.ok(c);
    assert.equal(c.userId.email, email("student"));
  });

  it("updates complaint status and priority", async () => {
    const r = await call("PUT", `/api/complaint/${ctx.complaintId}`, { token: ctx.warden.token, body: { status: "IN_PROGRESS", priority: "HIGH" } });
    assert.equal(r.status, 200);
    assert.equal(r.data.status, "IN_PROGRESS");
    assert.equal(r.data.priority, "HIGH");
  });

  it("complaint update validation: bad status → 400, bad id → 400, unknown id → 404", async () => {
    assert.equal((await call("PUT", `/api/complaint/${ctx.complaintId}`, { token: ctx.warden.token, body: { status: "DONE" } })).status, 400);
    assert.equal((await call("PUT", "/api/complaint/123", { token: ctx.warden.token, body: { status: "RESOLVED" } })).status, 400);
    assert.equal((await call("PUT", `/api/complaint/${FAKE_ID}`, { token: ctx.warden.token, body: { status: "RESOLVED" } })).status, 404);
  });

  it("approves a visitor pass", async () => {
    const r = await call("PUT", `/api/visitor-pass/${ctx.passId}/status`, { token: ctx.warden.token, body: { status: "APPROVED" } });
    assert.equal(r.status, 200);
    assert.equal(r.data.status, "APPROVED");
  });

  it("student cannot delete someone else's visitor pass", async () => {
    const other = await call("POST", "/api/auth/register", { body: { name: "Other Student", email: email("other"), password: "secret123" } });
    const r = await call("DELETE", `/api/visitor-pass/${ctx.passId}`, { token: other.data.token });
    assert.ok([403, 404].includes(r.status), `got ${r.status}`);
  });

  it("broadcasts announcements of every category offered in the UI", async () => {
    for (const type of ["GENERAL", "MAINTENANCE", "ROOMMATE", "ALERT"]) {
      const r = await call("POST", "/api/notification", { token: ctx.warden.token, body: { message: `Test ${type} ${RUN}`, type } });
      assert.equal(r.status, 201, `${type}: ${JSON.stringify(r.data)}`);
    }
  });

  it("rejects an empty or unknown-type notification", async () => {
    assert.equal((await call("POST", "/api/notification", { token: ctx.warden.token, body: { message: "" } })).status, 400);
    assert.equal((await call("POST", "/api/notification", { token: ctx.warden.token, body: { message: `x ${RUN}`, type: "SPAM" } })).status, 400);
  });

  it("creates a room, allocates a student, and the room shows the occupant", async () => {
    const roomNumber = `T${RUN}`;
    const c = await call("POST", "/api/warden/rooms", { token: ctx.warden.token, body: { roomNumber, block: "A", floor: 1, capacity: 2, hostelType: "BOYS_HOSTEL" } });
    assert.equal(c.status, 201);
    ctx.roomId = c.data.room._id;
    const a = await call("POST", "/api/warden/rooms/allocate", { token: ctx.warden.token, body: { studentId: ctx.student.id, roomNumber } });
    assert.equal(a.status, 200);
    assert.equal(a.data.room.occupiedBeds, 1);
    const rooms = await call("GET", "/api/warden/rooms", { token: ctx.warden.token });
    const room = rooms.data.find((r) => r.roomNumber === roomNumber);
    assert.ok(room.occupants.some((o) => String(o.id) === String(ctx.student.id)));
  });

  it("refuses to allocate into a full room", async () => {
    const roomNumber = `T${RUN}F`;
    await call("POST", "/api/warden/rooms", { token: ctx.warden.token, body: { roomNumber, capacity: 1, hostelType: "BOYS_HOSTEL" } });
    const s1 = await call("POST", "/api/auth/register", { body: { name: "Fill One", email: email("fill1"), password: "secret123" } });
    const s2 = await call("POST", "/api/auth/register", { body: { name: "Fill Two", email: email("fill2"), password: "secret123" } });
    assert.equal((await call("POST", "/api/warden/rooms/allocate", { token: ctx.warden.token, body: { studentId: s1.data.id, roomNumber } })).status, 200);
    assert.equal((await call("POST", "/api/warden/rooms/allocate", { token: ctx.warden.token, body: { studentId: s2.data.id, roomNumber } })).status, 400);
  });

  it("room update: unknown id → 404, malformed id → 400", async () => {
    assert.equal((await call("PUT", `/api/warden/rooms/${FAKE_ID}`, { token: ctx.warden.token, body: { roomNumber: "Z1", capacity: 2 } })).status, 404);
    assert.equal((await call("PUT", "/api/warden/rooms/nope", { token: ctx.warden.token, body: { roomNumber: "Z1", capacity: 2 } })).status, 400);
  });

  it("registers and removes a staff member", async () => {
    const r = await call("POST", "/api/warden/register-staff", { token: ctx.warden.token, body: { name: "Staff Tester", email: email("staff"), dept: "SECURITY", shift: "NIGHT", hostelType: "BOYS_HOSTEL", generatedPassword: "Staff@1234" } });
    assert.equal(r.status, 201);
    const d = await call("DELETE", `/api/warden/staff/${r.data.staff.id}`, { token: ctx.warden.token });
    assert.equal(d.status, 200);
    const login = await call("POST", "/api/auth/login", { body: { email: email("staff"), password: "Staff@1234" } });
    assert.equal(login.status, 400, "deleted staff can no longer log in");
  });

  it("registers, updates, verifies and deletes a student", async () => {
    const r = await call("POST", "/api/warden/register-student", { token: ctx.warden.token, body: { name: "Managed Student", email: email("managed"), password: "secret123", branch: "Civil", year: 1, gender: "FEMALE", hostelType: "GIRLS_HOSTEL" } });
    assert.equal(r.status, 201);
    const id = r.data.userId;
    const u = await call("PUT", `/api/warden/student/${id}`, { token: ctx.warden.token, body: { name: "Managed Student 2", email: email("managed"), branch: "Chemical", year: 2, gender: "FEMALE", hostelType: "GIRLS_HOSTEL", roomId: "Not Assigned" } });
    assert.equal(u.status, 200);
    const v = await call("PUT", `/api/warden/student/${id}/verify`, { token: ctx.warden.token, body: { status: "PENDING" } });
    assert.equal(v.status, 200);
    const detail = await call("GET", `/api/warden/student/${id}`, { token: ctx.warden.token });
    assert.equal(detail.data.user.name, "Managed Student 2");
    assert.equal(detail.data.profile.branch, "Chemical");
    assert.equal(detail.data.profile.profileComplete, false);
    const d = await call("DELETE", `/api/warden/student/${id}`, { token: ctx.warden.token });
    assert.equal(d.status, 200);
    assert.equal((await call("GET", `/api/warden/student/${id}`, { token: ctx.warden.token })).status, 404);
  });

  it("warden register-student rejects a duplicate email", async () => {
    const r = await call("POST", "/api/warden/register-student", { token: ctx.warden.token, body: { name: "Dup", email: email("student"), password: "secret123" } });
    assert.equal(r.status, 400);
  });

  it("reports and matches endpoints respond", async () => {
    const rep = await call("GET", "/api/warden/reports", { token: ctx.warden.token });
    assert.equal(rep.status, 200);
    assert.ok(rep.data.studentMetrics.total > 0);
    const m = await call("GET", "/api/matching/all", { token: ctx.warden.token });
    assert.equal(m.status, 200);
    assert.ok(Array.isArray(m.data));
  });

  it("warden profile update rejects an email already in use (400, not 500)", async () => {
    const p = await call("GET", "/api/warden/profile", { token: ctx.warden.token });
    const r = await call("PUT", "/api/warden/update-profile", { token: ctx.warden.token, body: { ...p.data, email: email("student") } });
    assert.equal(r.status, 400);
  });

  it("password change rejects a too-short new password", async () => {
    const r = await call("PUT", "/api/warden/update-profile/update-password", { token: ctx.warden.token, body: { oldPassword: ADMIN.password, newPassword: "1" } });
    assert.equal(r.status, 400);
  });
});

// ─────────────────── Remaining endpoints (menu, matches, rooms…) ───────────────────
describe("Remaining endpoints", () => {
  it("student reads own feedback list", async () => {
    const r = await call("GET", "/api/feedback/my", { token: ctx.student.token });
    assert.equal(r.status, 200);
    assert.ok(r.data.length >= 1);
  });

  it("warden lists staff without password hashes", async () => {
    const r = await call("GET", "/api/warden/all-staff", { token: ctx.warden.token });
    assert.equal(r.status, 200);
    assert.ok(Array.isArray(r.data));
    assert.ok(!JSON.stringify(r.data).includes("password"));
  });

  it("menu: create, update, validation (on a separate test document)", async () => {
    const meals = { MONDAY: { BREAKFAST: ["Poha", "  ", 5], LUNCH: ["Dal"], SNACKS: [], DINNER: [] }, FUNDAY: { LUNCH: ["x"] } };
    const c = await call("POST", "/api/menu", { token: ctx.warden.token, body: { meals } });
    assert.equal(c.status, 201);
    ctx.menuId = c.data._id;
    assert.deepEqual(c.data.meals.MONDAY.BREAKFAST, ["Poha"], "blank and non-string items dropped");
    assert.equal(c.data.meals.FUNDAY, undefined, "unknown day dropped");
    const u = await call("PUT", `/api/menu/${ctx.menuId}`, { token: ctx.warden.token, body: { meals: { TUESDAY: { DINNER: ["Paneer"] } } } });
    assert.equal(u.status, 200);
    assert.deepEqual(u.data.meals.TUESDAY.DINNER, ["Paneer"]);
    assert.equal((await call("PUT", `/api/menu/${ctx.menuId}`, { token: ctx.warden.token, body: { meals: "nope" } })).status, 400);
    assert.equal((await call("PUT", `/api/menu/${FAKE_ID}`, { token: ctx.warden.token, body: { meals: {} } })).status, 404);
    assert.equal((await call("PUT", `/api/menu/${ctx.menuId}`, { token: ctx.student.token, body: { meals: {} } })).status, 403);
  });

  it("notification: warden marks one as read; bad id → 400, unknown → 404", async () => {
    const n = await call("POST", "/api/notification", { token: ctx.warden.token, body: { message: `Mark read ${RUN}` } });
    const r = await call("PUT", `/api/notification/${n.data._id}`, { token: ctx.warden.token });
    assert.equal(r.status, 200);
    assert.equal(r.data.unread, false);
    assert.equal((await call("PUT", "/api/notification/xyz", { token: ctx.warden.token })).status, 400);
    assert.equal((await call("PUT", `/api/notification/${FAKE_ID}`, { token: ctx.warden.token })).status, 404);
  });

  it("room: successful update, rename keeps occupants, delete refuses occupied and removes empty", async () => {
    const renamed = `T${RUN}R`;
    const u = await call("PUT", `/api/warden/rooms/${ctx.roomId}`, { token: ctx.warden.token, body: { roomNumber: renamed, capacity: 3 } });
    assert.equal(u.status, 200);
    assert.equal(u.data.room.capacity, 3);
    const prof = await call("GET", "/api/student/profile", { token: ctx.student.token });
    assert.equal(prof.data.roomId ?? prof.data.profile?.roomId, renamed, "student follows the renamed room");
    assert.equal((await call("PUT", `/api/warden/rooms/${ctx.roomId}`, { token: ctx.warden.token, body: { capacity: 0 } })).status, 400, "capacity below occupants");
    assert.equal((await call("DELETE", `/api/warden/rooms/${ctx.roomId}`, { token: ctx.warden.token })).status, 400, "occupied room");
    const empty = await call("POST", "/api/warden/rooms", { token: ctx.warden.token, body: { roomNumber: `T${RUN}E`, capacity: 2 } });
    assert.equal((await call("DELETE", `/api/warden/rooms/${empty.data.room._id}`, { token: ctx.warden.token })).status, 200);
    assert.equal((await call("DELETE", `/api/warden/rooms/${empty.data.room._id}`, { token: ctx.warden.token })).status, 404);
  });

  it("matches: add a student to an incomplete group, then assign a room", async () => {
    const a = await call("POST", "/api/auth/register", { body: { name: "Match A", email: email("matcha"), password: "secret123" } });
    const b = await call("POST", "/api/auth/register", { body: { name: "Match B", email: email("matchb"), password: "secret123" } });
    const ids = [a.data.id, b.data.id].map((id) => new mongoose.Types.ObjectId(id));
    await db.collection("studentprofiles").updateMany({ userId: { $in: ids } }, { $set: { hostelType: "BOYS_HOSTEL" } });
    const { insertedId } = await db.collection("roommatematches").insertOne({ students: [ids[0]], hostelType: "BOYS_HOSTEL", roomType: "TWO", status: "INCOMPLETE", roomId: null, compatibilityScore: 0, createdAt: new Date(), updatedAt: new Date() });
    ctx.matchId = String(insertedId);

    assert.equal((await call("PUT", `/api/matching/${ctx.matchId}/add-student`, { token: ctx.warden.token, body: { studentId: "bad" } })).status, 400);
    const add = await call("PUT", `/api/matching/${ctx.matchId}/add-student`, { token: ctx.warden.token, body: { studentId: b.data.id } });
    assert.equal(add.status, 200, JSON.stringify(add.data));
    assert.equal(add.data.students.length, 2);
    assert.equal(add.data.status, "COMPLETE");
    assert.equal((await call("PUT", `/api/matching/${ctx.matchId}/add-student`, { token: ctx.warden.token, body: { studentId: ctx.student.id } })).status, 400, "group full");

    const roomNumber = `T${RUN}M`;
    await call("POST", "/api/warden/rooms", { token: ctx.warden.token, body: { roomNumber, capacity: 2, hostelType: "BOYS_HOSTEL" } });
    assert.equal((await call("PUT", `/api/matching/${ctx.matchId}/assign-room`, { token: ctx.warden.token, body: { roomId: "NO-SUCH-ROOM" } })).status, 404);
    const asg = await call("PUT", `/api/matching/${ctx.matchId}/assign-room`, { token: ctx.warden.token, body: { roomId: roomNumber } });
    assert.equal(asg.status, 200, JSON.stringify(asg.data));
    assert.equal(asg.data.status, "CONFIRMED");
    const rooms = await call("GET", "/api/warden/rooms", { token: ctx.warden.token });
    assert.equal(rooms.data.find((r) => r.roomNumber === roomNumber).occupiedBeds, 2);
  });

  it("warden resets a student's password (hashed; old one stops working; short one rejected)", async () => {
    const s = await call("POST", "/api/auth/register", { body: { name: "Reset Me", email: email("reset"), password: "oldpass1" } });
    assert.equal((await call("PUT", `/api/warden/student/${s.data.id}`, { token: ctx.warden.token, body: { password: "123" } })).status, 400);
    const r = await call("PUT", `/api/warden/student/${s.data.id}`, { token: ctx.warden.token, body: { password: "newpass1" } });
    assert.equal(r.status, 200);
    assert.equal((await call("POST", "/api/auth/login", { body: { email: email("reset"), password: "oldpass1" } })).status, 400);
    assert.equal((await call("POST", "/api/auth/login", { body: { email: email("reset"), password: "newpass1" } })).status, 200);
    const stored = await db.collection("users").findOne({ email: email("reset") });
    assert.match(stored.password, /^\$2[aby]\$/);
  });

  it("warden cannot put a student into a room of the other hostel", async () => {
    const roomNumber = `T${RUN}G`;
    await call("POST", "/api/warden/rooms", { token: ctx.warden.token, body: { roomNumber, capacity: 2, hostelType: "GIRLS_HOSTEL" } });
    const r = await call("POST", "/api/warden/register-student", { token: ctx.warden.token, body: { name: "Wrong Hostel", email: email("wronghostel"), password: "secret123", hostelType: "BOYS_HOSTEL", roomId: roomNumber } });
    assert.equal(r.status, 400);
    const ok = await call("POST", "/api/warden/register-student", { token: ctx.warden.token, body: { name: "Right Hostel", email: email("righthostel"), password: "secret123", gender: "FEMALE", hostelType: "GIRLS_HOSTEL", roomId: roomNumber } });
    assert.equal(ok.status, 201);
    const boy = await call("POST", "/api/warden/register-student", { token: ctx.warden.token, body: { name: "Boy", email: email("boy"), password: "secret123", hostelType: "BOYS_HOSTEL" } });
    assert.equal((await call("PUT", `/api/warden/student/${boy.data.userId}`, { token: ctx.warden.token, body: { roomId: roomNumber } })).status, 400);
  });

  it("email stub is warden-only and reports that delivery is not configured", async () => {
    assert.equal((await call("POST", "/api/email/send-staff-credentials", { token: ctx.student.token, body: { to: "x@y.z" } })).status, 403);
    assert.equal((await call("POST", "/api/email/send-staff-credentials", { token: ctx.warden.token, body: {} })).status, 400);
    assert.equal((await call("POST", "/api/email/send-staff-credentials", { token: ctx.warden.token, body: { to: "x@y.z" } })).status, 501);
  });
});

// ───────────────────────────── Robustness ─────────────────────────────
describe("Robustness, errors and middleware", () => {
  it("health check reports the database as connected", async () => {
    const r = await call("GET", "/api/health");
    assert.equal(r.status, 200);
    assert.equal(r.data.connectionState, "Connected");
  });

  it("malformed JSON → 400 without a stack trace", async () => {
    const r = await call("POST", "/api/auth/login", { raw: "{bad json" });
    assert.equal(r.status, 400);
    assert.ok(!JSON.stringify(r.data).includes("at "), "no stack trace");
  });

  it("unknown API route → 404 JSON", async () => {
    const r = await call("GET", "/api/does-not-exist");
    assert.equal(r.status, 404);
    assert.equal(typeof r.data, "object");
  });

  it("CORS allows the frontend origin", async () => {
    const r = await call("GET", "/api/health", { headers: { Origin: "http://localhost:5173" } });
    assert.equal(r.headers.get("access-control-allow-origin"), "http://localhost:5173");
  });

  it("CORS does not allow an arbitrary origin", async () => {
    const r = await call("GET", "/api/health", { headers: { Origin: "https://evil.example" } });
    assert.notEqual(r.headers.get("access-control-allow-origin"), "https://evil.example");
  });

  it("does not advertise Express via X-Powered-By", async () => {
    const r = await call("GET", "/api/health");
    assert.equal(r.headers.get("x-powered-by"), null);
  });

  it("NoSQL-injection style login payload is rejected", async () => {
    const r = await call("POST", "/api/auth/login", { body: { email: { $ne: null }, password: { $ne: null } } });
    assert.equal(r.status, 400);
  });
});
