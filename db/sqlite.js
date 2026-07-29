// ---- SQLite connection, schema, and seeding ----
// Runs once when the app starts. Creates tasks.db (and the tasks table)
// if they don't already exist, and inserts the 3 example tasks only the
// very first time — i.e. only if the table is empty.

const path = require("path");
const Database = require("better-sqlite3");

const DB_PATH = path.join(__dirname, "..", "tasks.db");

const db = new Database(DB_PATH);

// Recommended pragmas for a small single-file app like this one.
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create the table if it doesn't exist yet.
// Columns match Assignment 1's task shape exactly: id, title, done.
// (No extra columns — the response shape must stay identical to A1.)
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    done BOOLEAN NOT NULL DEFAULT 0
  );
`);

// Stretch goal: index the columns the search/filter bonus queries
// (?search= does LOWER(title) LIKE ..., ?done= does done = ...), so those
// lookups don't require a full table scan as the table grows.
db.exec(`CREATE INDEX IF NOT EXISTS idx_tasks_title ON tasks (title);`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_tasks_done ON tasks (done);`);

// Seed 3 example tasks only if the table is currently empty.
const { count } = db.prepare("SELECT COUNT(*) AS count FROM tasks").get();

if (count === 0) {
  const insert = db.prepare(
    "INSERT INTO tasks (title, done) VALUES (?, ?)"
  );
  const seedMany = db.transaction((seedTasks) => {
    for (const t of seedTasks) insert.run(t.title, t.done ? 1 : 0);
  });

  seedMany([
    { title: "Buy milk", done: false },
    { title: "Write README", done: false },
    { title: "Ship the API", done: true },
  ]);

  console.log(`Seeded 3 example tasks into ${DB_PATH}`);
}

module.exports = db;
