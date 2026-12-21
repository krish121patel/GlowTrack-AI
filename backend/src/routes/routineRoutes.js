const express = require("express");
const auth = require("../middleware/auth");
const DailyChecklist = require("../models/DailyChecklist");
const Routine = require("../models/Routine");

const router = express.Router();
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => new Date().toISOString().slice(0, 10);

async function streakOf(userId) {
  const routine = await Routine.findOne({ user: userId }).sort({ createdAt: -1 });
  return routine?.streak || 0;
}
function shape(doc, date, streak) {
  return {
    date,
    checked: doc?.checked || [],
    waterGlasses: doc?.waterGlasses || 0,
    completed: !!doc?.completed,
    seq: doc?.seq || 0,
    streak,
  };
}

// GET /api/routine/checklist?date=YYYY-MM-DD (protected)
router.get("/checklist", auth, async (req, res) => {
  try {
    const date = DATE_RE.test(req.query.date || "") ? req.query.date : today();
    const doc = await DailyChecklist.findOne({ user: req.user.id, date });
    res.json(shape(doc, date, await streakOf(req.user.id)));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/routine/checklist (protected) { date, checked:[ids], waterGlasses, totalSteps }
router.put("/checklist", auth, async (req, res) => {
  try {
    const date = DATE_RE.test(req.body.date || "") ? req.body.date : today();
    const checked = Array.isArray(req.body.checked)
      ? [...new Set(req.body.checked.filter((x) => typeof x === "string"))].slice(0, 30)
      : [];
    const waterGlasses = Math.max(0, Math.min(12, Number(req.body.waterGlasses) || 0));
    const totalSteps = Math.max(0, Math.min(30, Number(req.body.totalSteps) || 0));

    const seq = Math.max(0, Number(req.body.seq) || 0);
    const completed = totalSteps > 0 && checked.length >= totalSteps;
    const prev = await DailyChecklist.findOne({ user: req.user.id, date }).lean();
    const wasCompleted = !!prev?.completed;
    // Atomic latest-wins upsert: a write whose seq is older than the stored
    // one (slow/out-of-order request) must never roll back newer ticks.
    let doc = await DailyChecklist.findOneAndUpdate(
      { user: req.user.id, date, $or: [{ seq: { $lte: seq } }, { seq: { $exists: false } }] },
      { $set: { checked, waterGlasses, completed, seq } },
      { new: true }
    );
    if (!doc) {
      // Either no doc yet (create it) or a newer seq is already stored
      // (return it unchanged — this stale write is ignored).
      try {
        doc = await DailyChecklist.findOneAndUpdate(
          { user: req.user.id, date },
          { $setOnInsert: { checked, waterGlasses, completed, seq } },
          { new: true, upsert: true }
        );
      } catch (e) {
        doc = await DailyChecklist.findOne({ user: req.user.id, date });
      }
      if (doc && doc.seq > seq) {
        return res.json(shape(doc, date, await streakOf(req.user.id)));
      }
    }

    // Completing all of today's steps protects/extends the streak (demo behaviour);
    // unticking a step afterwards gives the day back.
    let routine = await Routine.findOne({ user: req.user.id }).sort({ createdAt: -1 });
    if (doc.completed && !wasCompleted) {
      if (!routine) routine = await Routine.create({ user: req.user.id, morning: [], night: [], totalCost: 0 });
      const last = routine.lastCompleted ? routine.lastCompleted.toISOString().slice(0, 10) : null;
      if (last !== date) {
        const yesterday = new Date(date + "T12:00:00Z");
        yesterday.setUTCDate(yesterday.getUTCDate() - 1);
        routine.streak = last === yesterday.toISOString().slice(0, 10) ? (routine.streak || 0) + 1 : Math.max(1, (routine.streak || 0) + 1);
        routine.lastCompleted = new Date(date + "T12:00:00Z");
        await routine.save();
      }
    } else if (!doc.completed && wasCompleted && routine) {
      const last = routine.lastCompleted ? routine.lastCompleted.toISOString().slice(0, 10) : null;
      if (last === date) {
        routine.streak = Math.max(0, (routine.streak || 0) - 1);
        routine.lastCompleted = null;
        await routine.save();
      }
    }
    res.json(shape(doc, date, routine?.streak || 0));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
