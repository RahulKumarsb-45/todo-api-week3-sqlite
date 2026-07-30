require("dotenv").config();
const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapiDocument = require("./openapi.json");
const repo = require("./repositories/sqliteTaskRepository");
const authRoutes = require("./routes/auth");
const protectedRoutes = require("./routes/protected");
const publicRoutes = require("./routes/public");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ---- W4: Auth routes ----
app.use("/auth", authRoutes);
app.use("/protected", protectedRoutes);
app.use("/public", publicRoutes);

// ---- Stage 1: root & health ----
app.get("/", (req, res) => {
  res.json({
    name: "Task API",
    version: "1.0",
    endpoints: [
      "/tasks",
      "/tasks/:id",
      "/health",
      "/stats",
      "/reset",
      "/auth/signup",
      "/auth/login",
      "/auth/logout",
      "/protected/profile",
      "/protected/dashboard",
      "/public/info",
    ],
  });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// ---- Stage 2: Read ----
app.get("/tasks", async (req, res, next) => {
  try {
    const filters = {};

    // Bonus: filter by done
    if (req.query.done !== undefined) {
      filters.done = req.query.done === "true";
    }

    // Bonus: search by title
    if (req.query.search) {
      filters.search = req.query.search;
    }

    // Bonus: pagination
    if (req.query.limit !== undefined) {
      filters.limit = parseInt(req.query.limit, 10);
    }
    if (req.query.offset !== undefined) {
      filters.offset = parseInt(req.query.offset, 10) || 0;
    }

    const result = await repo.list(filters);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get("/tasks/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const task = await repo.getById(id);
    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

// ---- Bonus: stats ----
app.get("/stats", async (req, res, next) => {
  try {
    const result = await repo.stats();
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ---- Stage 3: Create ----
app.post("/tasks", async (req, res, next) => {
  try {
    const { title } = req.body || {};

    if (!title || typeof title !== "string" || title.trim() === "") {
      return res.status(400).json({ error: "title is required and must be a non-empty string" });
    }

    const newTask = await repo.create(title);
    res.status(201).json(newTask);
  } catch (err) {
    next(err);
  }
});

// ---- Stage 4: Update & Delete ----
app.put("/tasks/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { title, done } = req.body || {};

    if (title === undefined && done === undefined) {
      return res.status(400).json({ error: "Provide at least one of: title, done" });
    }
    if (title !== undefined && (typeof title !== "string" || title.trim() === "")) {
      return res.status(400).json({ error: "title must be a non-empty string" });
    }
    if (done !== undefined && typeof done !== "boolean") {
      return res.status(400).json({ error: "done must be a boolean" });
    }

    const updated = await repo.update(id, { title, done });
    if (!updated) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

app.delete("/tasks/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const removed = await repo.remove(id);
    if (!removed) {
      return res.status(404).json({ error: "Task not found" });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// ---- Bonus: reset ----
app.post("/reset", async (req, res, next) => {
  try {
    const tasks = await repo.reset();
    res.json({ status: "reset", tasks });
  } catch (err) {
    next(err);
  }
});

// ---- Stage 5: Swagger UI ----
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiDocument));

// ---- Error handler (needed now that repo calls can fail, e.g. DB down) ----
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, async () => {
  try {
    const supabase = require("./supabaseClient");
    await supabase.auth.getSession();
    console.log("Server running and connected to Supabase");
  } catch (err) {
    console.error("Server started but failed to reach Supabase:", err.message);
  }
  console.log(`Task API running at http://localhost:${PORT}`);
  console.log(`Swagger UI at http://localhost:${PORT}/docs`);
});