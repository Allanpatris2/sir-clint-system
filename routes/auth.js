const express = require("express");
const router = express.Router();
const { getUser, setUser } = require("../utils/storage");

// Demo login: any non-empty username/password is accepted.
router.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: "username and password are required" });
  }

  // For demo, we store the user in the session and persist a minimal user profile.
  const normalized = username.trim().toLowerCase();
  const userProfile = { username: normalized, createdAt: new Date().toISOString() };

  setUser(normalized, userProfile);
  req.session.user = userProfile;

  return res.json({ user: userProfile });
});

router.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Failed to destroy session", err);
      return res.status(500).json({ error: "Unable to log out" });
    }
    res.clearCookie("sid");
    return res.json({ ok: true });
  });
});

router.get("/me", (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ error: "not authenticated" });
  }
  return res.json({ user: req.session.user });
});

module.exports = router;
