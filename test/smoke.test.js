// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

function boot(saved) {
  const store = new Map(saved ? [["gymtrack-data-v1", saved]] : []);
  const context = vm.createContext({
    document: { addEventListener() {} },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    console,
  });
  for (const file of ["body-map", "store", "app", "workouts", "progress"])
    vm.runInContext(fs.readFileSync(`${__dirname}/../js/${file}.js`, "utf8"), context);
  return { run: (code) => vm.runInContext(code, context), store };
}

const OLD = JSON.stringify({
  extra: "kept",
  habits: [{ id: "h1", name: "Water", category: "Recovery", logs: ["2026-01-01"] }],
  workouts: [{ id: "1", name: "Push", type: "Push", date: "2026-01-02", createdAt: 1, exercises: [{ name: "Bench press", sets: 3, reps: 8, kg: 60 }] }],
  muscleLogs: [{ id: "m", group: "Chest", metric: "Note", note: "x", createdAt: 1 }],
});

test("version 1 data is backed up and migrated without loss", () => {
  const app = boot(OLD);
  assert.equal(app.store.get("gymtrack-data-backup-v1"), OLD);
  const now = JSON.parse(app.store.get("gymtrack-data-v1"));
  assert.equal(now.version, 2);
  assert.equal(now.extra, "kept");
  assert.deepEqual(now.workouts[0].exercises, JSON.parse(OLD).workouts[0].exercises);
  assert.deepEqual(now.habits[0].logs, ["2026-01-01"]);
  assert.equal(app.run("volumeOf(data.workouts[0])"), 1440);
  assert.equal(app.run("oneRepMax({kg:60,reps:8})"), 76);
});

test("unreadable data is never overwritten", () => {
  const app = boot("{broken");
  app.run("save()");
  assert.equal(app.store.get("gymtrack-data-v1"), "{broken");
});

test("rest days and an open today keep a habit streak", () => {
  const app = boot();
  // 2026-06-08 is a Monday; the habit is due Monday, Wednesday, Friday.
  const streak = app.run(`habitStreak({ days: [0, 2, 4], created: "2026-06-01", logs: ["2026-06-01", "2026-06-03", "2026-06-05"] }, "2026-06-08")`);
  assert.equal(streak, 3);
});

test("records, import validation and export round trip", () => {
  const app = boot(OLD);
  app.run(`data.workouts.push({ id: "2", name: "P2", date: "2026-01-09", createdAt: 2, muscles: [], exercises: [{ name: "bench press", sets: [{ kg: 65, reps: 5, done: true }] }] })`);
  assert.equal(app.run("recordsIn(data.workouts[1]).length"), 1);
  assert.equal(app.run("recordsIn(data.workouts[0]).length"), 0);
  assert.ok(app.run(`importData("{}")`));
  assert.ok(app.run(`importData("nope")`));
  assert.equal(app.run("importData(exportText())"), "");
  assert.equal(app.run("data.workouts.length"), 2);
});
