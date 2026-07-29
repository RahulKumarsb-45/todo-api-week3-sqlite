# Task API — BE-02 (Connecting your CRUD to the database)

A CRUD API for managing a to-do list, built with Node.js + Express. It
started as an in-memory array (Assignment 1) and has now been upgraded to
persist tasks in a **SQLite** database — the API endpoints behave exactly
the same, but the data now survives a server restart.

> This repository is a continuation of the Week 1/2 in-memory version. Only
> the storage layer changed; the API surface did not.

## How to run

```bash
npm install
npm start
```

The server starts at **http://localhost:3000**, and Swagger UI is available
at **http://localhost:3000/docs**.

The **first time** the app runs, it automatically creates `tasks.db` in the
project root and seeds it with 3 example tasks. On every run after that, it
detects the table already has data and skips seeding — your tasks are exactly
as you left them.

## Why SQLite

SQLite was chosen because it requires **no separate database server** —
the entire database lives in a single file (`tasks.db`) right next to the
code. That makes it perfect for a small project like this: no install step,
no connection string, no Docker container to keep running. It's also the
natural next step after an in-memory array, since the API code barely
changes — only the repository that talks to storage does.

## Where the database file lives

`tasks.db` sits in the **project root** (next to `index.js`), created
automatically on first run by `db/sqlite.js`. It's excluded from git via
`.gitignore` — every clone of this repo creates its own local `tasks.db` the
first time it's run.

## Project structure

```
index.js                          # Express app and routes (calls the repository)
repositories/
  sqliteTaskRepository.js         # active storage implementation (SQLite)
  inMemoryTaskRepository.js       # original Assignment 1 implementation, kept for comparison only
db/
  sqlite.js                       # better-sqlite3 connection, schema creation, one-time seeding
openapi.json
package.json
```

`index.js` imports `repositories/sqliteTaskRepository.js` and calls it
instead of touching an array or a different database. The interface
(`list`, `getById`, `create`, `update`, `remove`, `reset`, `stats`) is
identical to the in-memory version — swapping the storage layer required
**zero changes** to any route handler's logic beyond `await`-ing the calls.

## Endpoints

| Method | Path         | Description                                                              | Success | Errors   |
|--------|--------------|---------------------------------------------------------------------------|---------|----------|
| GET    | `/`          | API info                                                                   | 200     | —        |
| GET    | `/health`    | Health check                                                               | 200     | —        |
| GET    | `/tasks`     | List all tasks (supports `?done=`, `?search=`, `?limit=`, `?offset=` — all carried over from A1) | 200 | — |
| GET    | `/tasks/:id` | Get one task                                                               | 200     | 404      |
| POST   | `/tasks`     | Create a task (body: `{ "title": "..." }`)                                | 201     | 400 (missing/empty title) |
| PUT    | `/tasks/:id` | Update a task's `title` and/or `done`                                      | 200     | 400, 404 |
| DELETE | `/tasks/:id` | Delete a task                                                              | 204     | 404      |
| GET    | `/stats`     | `{ total, done, open }` counts (existed in A1 as an array count, now via SQL `COUNT()`) | 200 | — |
| POST   | `/reset`     | Delete everything and reseed the 3 example tasks (existed in A1)          | 200     | —        |

**Note:** `done`/`search`/`limit`/`offset` filters, `/stats`, and `/reset` are
not new — they already existed in the Assignment 1 in-memory API. They're
listed here because they're part of "the same endpoints," not because they
were added in this assignment. The only thing that changed for them is
*where* the filtering/counting happens (SQL `WHERE`/`LIKE`/`COUNT()` instead
of a JS `.filter()`/`.length`) — same rule as everything else in this repo:
storage changed, behavior didn't.

Routes, URL paths, request/response shapes, and status codes are all
**unchanged** from the original in-memory version.

## What actually changed

Before this assignment, `index.js` manipulated a plain JavaScript array
directly inside each route handler. That made it impossible to restart the
server without losing all the data.

To make SQLite a clean swap-in, the storage logic lives in a **repository
layer** with one shared interface:

```
repositories/
  inMemoryTaskRepository.js   # original logic, kept only for comparison — unused now
  sqliteTaskRepository.js     # what index.js actually uses
db/
  sqlite.js                   # better-sqlite3 connection, table creation, one-time seeding
```

The only changes inside the route handlers themselves:
1. They call `repo.xxx(...)` instead of mutating an array directly.
2. They're `async` and `await` the repository call (a habit that also makes
   it trivial to swap in a different database later without touching a
   single route).

No route paths, response shapes, status codes, or validation rules changed.

## Proving persistence

```bash
npm start

# 1. Create a task and mark it done
curl -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d '{"title":"Test sqlite task"}'
curl -X PUT  http://localhost:3000/tasks/4 -H "Content-Type: application/json" -d '{"done":true}'

# 2. Confirm it's there
curl http://localhost:3000/tasks
# -> includes {"id":4,"title":"Test sqlite task","done":true}

# 3. Stop the server (Ctrl+C) and start it again
npm start

# 4. Confirm the task survived the restart
curl http://localhost:3000/tasks
# -> task 4 is still there, unchanged. No "Seeded 3 example tasks" log this time,
#    because the table was no longer empty.
```

This was tested repeatedly by restarting the server several times — the
example tasks only ever appear once, and any tasks created afterward persist
across every restart.

## Stage 4 — exploring the database directly

Opened `tasks.db` with **DB Browser for SQLite** and ran the queries below
directly against the file, confirming the API immediately reflects any
change made outside of it:

```sql
-- List every task
SELECT * FROM tasks;

-- Show only completed tasks
SELECT * FROM tasks WHERE done = 1;

-- Count all tasks
SELECT COUNT(*) FROM tasks;

-- Mark every task as completed
UPDATE tasks SET done = 1;

-- Delete all completed tasks
DELETE FROM tasks WHERE done = 1;
```

Example query used for this README: `SELECT * FROM tasks WHERE done = 1;`

**Screenshot of the database viewer:**

_(Add your own screenshot here — open `tasks.db` in DB Browser for SQLite,
run a query, and paste the screenshot: `![DB Browser screenshot](docs/db-screenshot.png)`)_

## Full CRUD cycle (tested via curl)

```
GET    /tasks                    -> 200 [3 seed tasks]
GET    /tasks/1                  -> 200 {"id":1,"title":"Buy milk","done":false}
POST   /tasks                    -> 201 {"id":4,"title":"Test sqlite task","done":false}
POST   /tasks (empty title)      -> 400 {"error":"title is required and must be a non-empty string"}
PUT    /tasks/4                  -> 200 {"id":4,"title":"Test sqlite task","done":true}
GET    /stats                    -> 200 {"total":4,"done":2,"open":2}
DELETE /tasks/2                  -> 204 (empty body)
GET    /tasks/2 (after delete)   -> 404 {"error":"Task not found"}
GET    /tasks/999                -> 404 {"error":"Task not found"}
GET    /tasks?done=true          -> 200 [matching tasks]
GET    /tasks?search=sqlite      -> 200 [matching tasks]
POST   /reset                    -> 200 {"status":"reset","tasks":[3 seed tasks]}
```

## Features carried over from Assignment 1 (not new)

These already existed in the in-memory API and are preserved here, just
running on SQL instead of JS array methods — kept for "same endpoints,
same behavior," not added for this assignment:

- **Search** — `GET /tasks?search=milk`, now via SQL `LIKE`.
- **Filter completed** — `GET /tasks?done=true`, now via SQL `WHERE`.
- **Pagination** — `GET /tasks?limit=&offset=`, now via SQL `LIMIT`/`OFFSET`.
- **Stats** — `GET /stats`, now computed with SQL `COUNT()`.
- **Reset** — `POST /reset`, now deletes + reseeds the SQLite rows.

No new query params or endpoints were added on top of Assignment 1.

## Stretch goals implemented

- **Index** — `title` and `done` both have a SQL index (`CREATE INDEX IF NOT
  EXISTS ...`), since those are exactly the columns the `?search=` and
  `?done=` bonus filters query. An index lets SQLite look these up directly
  instead of scanning every row — the bigger the `tasks` table gets, the
  more this matters.
- **Transaction** — seeding the 3 example tasks on first run is wrapped in
  a single `db.transaction(...)` in `db/sqlite.js`. That makes the seed
  all-or-nothing: if the process died halfway through inserting the seed
  rows, SQLite would roll back to zero rows instead of leaving a partially
  seeded table that then never re-seeds correctly.

## Bonus stage — AI rematch

Not attempted in this submission (it's optional). To do it: write your own
prompt (without copying this README) asking an AI to migrate an in-memory
CRUD API to SQLite, generate its version into an `ai-version/` folder, run
your Stage 2/3 checkpoints against it, `git diff` it against
`sqliteTaskRepository.js`, and add an "AI vs me" section here with at least
three concrete differences you found.

## Swagger UI

`/docs` lists all endpoints from `openapi.json` and lets you run the full
CRUD cycle with "Try it out".

## Requirements checklist

- [x] The API still exposes the same CRUD endpoints as Assignment 1.
- [x] Tasks are stored in SQLite instead of memory.
- [x] Data survives server restarts.
- [x] The database is automatically created if missing.
- [x] The tasks table is automatically created if missing.
- [x] Three example tasks are inserted only on the first run.
- [x] CRUD operations use SQL queries with parameterized (`?`) placeholders — no user input glued into SQL strings.
- [x] Unknown ids return 404.
- [x] Invalid requests return 400.
- [ ] Public GitHub repository updated with README and database screenshot
      _(add your DB Browser screenshot before submitting)_.

## Project structure (full)

```
index.js                          # Express app, routes, calls the repository
repositories/
  sqliteTaskRepository.js         # active storage implementation
  inMemoryTaskRepository.js       # original implementation, kept for reference only
db/
  sqlite.js                       # better-sqlite3 connection, schema, one-time seeding
openapi.json
package.json
```
