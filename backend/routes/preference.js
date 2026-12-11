const express = require("express");
const router = express.Router();
const { auth, requireStudent } = require("../middleware/auth");
const Preference = require("../models/Preference");

router.use(auth, requireStudent);

const FIELDS = ["scheduleType", "cleanlinessLevel", "noisePreference", "studyPreference", "allergy", "roomTempPreference", "roomType"];

// POST /api/preference — create or replace the student's matching preferences
router.post("/", async (req, res) => {
  const body = req.body || {};
  const missing = FIELDS.filter((f) => !body[f]);
  if (missing.length) {
    return res.status(400).json({ message: `Missing preference fields: ${missing.join(", ")}` });
  }

  let preference = await Preference.findOne({ userId: req.user.id });
  if (!preference) preference = new Preference({ userId: req.user.id });
  FIELDS.forEach((f) => { preference[f] = body[f]; });
  await preference.save(); // enum validation → 400 on bad values

  res.status(201).json({ message: "Preferences saved successfully", preference });
});

// GET /api/preference — null when not filled in yet
router.get("/", async (req, res) => {
  res.json(await Preference.findOne({ userId: req.user.id }));
});

module.exports = router;
