const express = require("express");

const router = express.Router();

// ---- Stage 2: GET /public/info ----
router.get("/info", (req, res) => {
  res.status(200).json({ message: "Welcome stranger! This info is public." });
});

module.exports = router;