// ---- In-memory task repository (original BE-01 implementation) ----
// Kept as reference so you can diff it against postgresTaskRepository.js
// and see that only the storage mechanism changed — the interface is identical.
//
// NOTE: index.js no longer imports this file. It now uses
// postgresTaskRepository.js instead. This file is here purely for comparison.

const SEED_TASKS = [
  { id: 1, title: "Buy milk", done: false },
  { id: 2, title: "Write README", done: false },
  { id: 3, title: "Ship the API", done: true },
];

let tasks = SEED_TASKS.map((t) => ({ ...t }));
let nextId = tasks.length + 1;

async function list({ done, search, limit, offset } = {}) {
  let result = tasks;

  if (done !== undefined) {
    result = result.filter((t) => t.done === done);
  }
  if (search) {
    const term = search.toLowerCase();
    result = result.filter((t) => t.title.toLowerCase().includes(term));
  }
  if (limit !== undefined || offset !== undefined) {
    const off = offset || 0;
    const lim = limit !== undefined ? limit : result.length;
    result = result.slice(off, off + lim);
  }
  return result;
}

async function getById(id) {
  return tasks.find((t) => t.id === id) || null;
}

async function create(title) {
  const newTask = { id: nextId++, title: title.trim(), done: false };
  tasks.push(newTask);
  return newTask;
}

async function update(id, { title, done }) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return null;
  if (title !== undefined) task.title = title.trim();
  if (done !== undefined) task.done = done;
  return task;
}

async function remove(id) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return false;
  tasks.splice(index, 1);
  return true;
}

async function reset() {
  tasks = SEED_TASKS.map((t) => ({ ...t }));
  nextId = tasks.length + 1;
  return tasks;
}

async function stats() {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  return { total, done, open: total - done };
}

module.exports = { list, getById, create, update, remove, reset, stats };
