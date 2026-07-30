const express = require("express");
const supabase = require("../supabaseClient");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

// ---- Stage 1: POST /auth/signup ----
router.post("/signup", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(201).json({ user: data.user });
  } catch (err) {
    next(err);
  }
});

// ---- Stage 1: POST /auth/login ----
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      return res.status(401).json({ error: "Invalid login credentials" });
    }

    res.status(200).json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: data.user,
    });
  } catch (err) {
    next(err);
  }
});

// ---- Stage 4: POST /auth/logout (protected — uses the reusable middleware) ----
router.post("/logout", requireAuth, async (req, res, next) => {
  try {
    // Note: with the anon-key client, signOut() invalidates the session Supabase
    // is tracking for this client, but a JWT itself stays technically valid until
    // it expires — that's the "stateless JWTs make instant logout hard" point from
    // the optional extras. Good enough for this assignment's scope.
    const { error } = await supabase.auth.signOut();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;