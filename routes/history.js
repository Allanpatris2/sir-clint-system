const express = require("express");
const router = express.Router();
const { getHistoryForUser, setHistoryForUser } = require("../utils/storage");

function ensureAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ error: "not authenticated" });
  }
  next();
}

router.use(ensureAuth);

router.get("/", (req, res) => {
  const username = req.session.user.username;
  const history = getHistoryForUser(username);
  return res.json({ history });
});

router.post("/", (req, res) => {
  const username = req.session.user.username;
  const { year, month, kwh, cost } = req.body || {};

  if (!year || !month || kwh == null || cost == null) {
    return res.status(400).json({ error: "year, month, kwh, and cost are required" });
  }

  const normalized = {
    year: Number(year),
    month: Number(month),
    kwh: Number(kwh),
    cost: Number(cost),
  };

  const current = getHistoryForUser(username);
  const index = current.findIndex((entry) => entry.year === normalized.year && entry.month === normalized.month);
  if (index >= 0) {
    current[index] = normalized;
  } else {
    current.push(normalized);
  }

  setHistoryForUser(username, current);
  return res.json({ history: current });
});

router.delete("/", (req, res) => {
  const username = req.session.user.username;
  const { year, month } = req.query || {};
  const y = Number(year);
  const m = Number(month);

  if (!y || !m) {
    return res.status(400).json({ error: "year and month query params are required" });
  }

  const current = getHistoryForUser(username);
  const updated = current.filter((entry) => !(entry.year === y && entry.month === m));
  setHistoryForUser(username, updated);

  return res.json({ history: updated });
});

module.exports = router;
