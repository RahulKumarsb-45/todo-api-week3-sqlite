const express = require("express");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

// ---- Stage 3: GET /protected/profile ----
router.get("/profile", requireAuth, (req, res) => {
  res.status(200).json({
    id: req.user.id,
    email: req.user.email,
    created_at: req.user.created_at,
  });
});

// ---- Stage 4 checkpoint: a second protected route using the SAME middleware ----
router.get("/dashboard", requireAuth, (req, res) => {
  res.status(200).json({
    message: `Welcome back, ${req.user.email}`,
    id: req.user.id,
  });
});

module.exports = router;