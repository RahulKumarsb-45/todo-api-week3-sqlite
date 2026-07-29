// ---- SQLite task repository ----
// Same interface as repositories/inMemoryTaskRepository.js and the old
// repositories/postgresTaskRepository.js (list, getById, create, update,
// remove, reset, stats). index.js and the routes did not change shape at
// all — they just call these functions instead.
//
// better-sqlite3 is synchronous under the hood, but every function here
// still returns a value that can be `await`-ed (awaiting a non-promise
// just resolves immediately), so index.js's async route handlers work
// unchanged regardless of which repository is plugged in.

const db = require("../db/sqlite");

function rowToTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    done: !!row.done,
  };
}

async function list({ done, search, limit, offset } = {}) {
  const clauses = [];
  const params = [];

  if (done !== undefined) {
    clauses.push("done = ?");
    params.push(done ? 1 : 0);
  }
  if (search) {
    clauses.push("LOWER(title) LIKE ?");
    params.push(`%${search.toLowerCase()}%`);
  }

  let query = "SELECT * FROM tasks";
  if (clauses.length) {
    query += ` WHERE ${clauses.join(" AND ")}`;
  }
  query += " ORDER BY id";

  if (limit !== undefined) {
    query += " LIMIT ?";
    params.push(limit);
    if (offset !== undefined) {
      query += " OFFSET ?";
      params.push(offset);
    }
  } else if (offset !== undefined) {
    // SQLite requires a LIMIT before OFFSET; -1 means "no limit".
    query += " LIMIT -1 OFFSET ?";
    params.push(offset);
  }

  const rows = db.prepare(query).all(...params);
  return rows.map(rowToTask);
}

async function getById(id) {
  const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
  return rowToTask(row);
}

async function create(title) {
  const { lastInsertRowid } = db
    .prepare("INSERT INTO tasks (title, done) VALUES (?, 0)")
    .run(title.trim());
  return getById(lastInsertRowid);
}

async function update(id, { title, done }) {
  const existing = await getById(id);
  if (!existing) return null;

  const newTitle = title !== undefined ? title.trim() : existing.title;
  const newDone = done !== undefined ? (done ? 1 : 0) : existing.done ? 1 : 0;

  db.prepare("UPDATE tasks SET title = ?, done = ? WHERE id = ?").run(
    newTitle,
    newDone,
    id
  );

  return getById(id);
}

async function remove(id) {
  const { changes } = db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
  return changes > 0;
}

async function reset() {
  const seedMany = db.transaction(() => {
    db.exec("DELETE FROM tasks;");
    db.exec("DELETE FROM sqlite_sequence WHERE name = 'tasks';");
    const insert = db.prepare("INSERT INTO tasks (title, done) VALUES (?, ?)");
    insert.run("Buy milk", 0);
    insert.run("Write README", 0);
    insert.run("Ship the API", 1);
  });
  seedMany();

  const rows = db.prepare("SELECT * FROM tasks ORDER BY id").all();
  return rows.map(rowToTask);
}

async function stats() {
  const { total, done } = db
    .prepare(
      "SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE done = 1) AS done FROM tasks"
    )
    .get();
  return { total, done, open: total - done };
}

module.exports = { list, getById, create, update, remove, reset, stats };
