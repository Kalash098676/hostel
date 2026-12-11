const express = require("express");
const router = express.Router();
const { auth, requireStaff, validateId } = require("../middleware/auth");
const Menu = require("../models/Menu");

router.use(auth);

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const MEALS = ["BREAKFAST", "LUNCH", "SNACKS", "DINNER"];

/** Keep only known days/meals and non-empty item strings. */
function cleanMeals(meals) {
  if (!meals || typeof meals !== "object" || Array.isArray(meals)) return null;
  const out = {};
  for (const day of DAYS) {
    if (!meals[day]) continue;
    out[day] = {};
    for (const meal of MEALS) {
      const items = Array.isArray(meals[day][meal]) ? meals[day][meal] : [];
      out[day][meal] = items.filter((i) => typeof i === "string" && i.trim()).map((i) => i.trim().slice(0, 80)).slice(0, 20);
    }
  }
  return out;
}

// GET /api/menu — the current menu. The app uses the first (oldest) menu
// document, so only that one is returned instead of the whole history.
router.get("/", async (req, res) => {
  res.json(await Menu.find().sort({ _id: 1 }).limit(1));
});

// POST /api/menu — create the menu
router.post("/", requireStaff, async (req, res) => {
  const meals = cleanMeals(req.body?.meals);
  if (!meals) return res.status(400).json({ message: "meals must be an object keyed by day" });
  res.status(201).json(await Menu.create({ meals }));
});

// PUT /api/menu/:id — replace the menu's meals
router.put("/:id", requireStaff, validateId(), async (req, res) => {
  const meals = cleanMeals(req.body?.meals);
  if (!meals) return res.status(400).json({ message: "meals must be an object keyed by day" });
  const menu = await Menu.findByIdAndUpdate(req.params.id, { meals }, { returnDocument: "after", runValidators: true });
  if (!menu) return res.status(404).json({ message: "Menu not found" });
  res.json(menu);
});

module.exports = router;
