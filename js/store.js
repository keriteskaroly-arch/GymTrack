// Data layer: loading, non-destructive migration, saving, import and export.
const STORAGE_KEY = "gymtrack-data-v1";
const BACKUP_KEY = "gymtrack-data-backup-v1"; // the data as it was before version 2
const REPLACED_KEY = "gymtrack-data-before-import";
const SESSION_KEY = "gymtrack-session-v1";
const DATA_VERSION = 2;
const CATEGORIES = ["Training", "Recovery", "Nutrition", "Mindset"];

const dayKey = (d) => d.toLocaleDateString("en-CA");
const todayKey = () => dayKey(new Date());
const parseDay = (key) => new Date(key + "T12:00:00");
const addDays = (key, n) => {
  const d = parseDay(key);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
const weekday = (key) => (parseDay(key).getDay() + 6) % 7; // Monday = 0
const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

const defaultData = () => ({
  version: DATA_VERSION,
  habits: [
    ["h1", "Complete today's workout", "Training", "Follow your training plan"],
    ["h2", "Hit my protein goal", "Nutrition", "Include protein in every main meal"],
    ["h3", "Drink enough water", "Recovery", "Stay hydrated throughout the day"],
    ["h4", "Get quality sleep", "Recovery", "Keep a consistent sleep routine"],
    ["h5", "Stretch & mobility", "Recovery", "10 minutes"],
  ].map(([id, name, category, target]) => ({ id, name, category, target, logs: [], created: todayKey() })),
  workouts: [],
  muscleLogs: [],
  templates: [],
  custom: [],
});

const isObject = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const list = (x) => (Array.isArray(x) ? x.filter(isObject) : []);

// Adds what version 2 needs and removes nothing, unknown fields included.
function migrate(old) {
  const habits = list(old.habits).map((h) => {
    const logs = Array.isArray(h.logs) ? h.logs.filter((d) => typeof d === "string") : [];
    return { ...h, id: String(h.id || uid()), name: String(h.name || "Habit"), logs, created: h.created || [...logs].sort()[0] || todayKey() };
  });
  const workouts = list(old.workouts).map((w) => ({
    ...w,
    id: String(w.id || uid()),
    name: String(w.name || "Workout"),
    date: w.date || todayKey(),
    muscles: Array.isArray(w.muscles) ? w.muscles : [],
    exercises: list(w.exercises).map((x) => ({ ...x, name: String(x.name || "Exercise") })),
  }));
  return {
    ...old,
    version: DATA_VERSION,
    habits: Array.isArray(old.habits) ? habits : defaultData().habits,
    workouts,
    muscleLogs: list(old.muscleLogs),
    templates: list(old.templates).map((t) => ({ ...t, exercises: list(t.exercises), days: Array.isArray(t.days) ? t.days : [] })),
    custom: list(old.custom),
  };
}

// Returns an error message, or "" when the data can be imported.
function validateData(x) {
  if (!isObject(x)) return "This is not a GymTrack backup.";
  if (!Array.isArray(x.habits) || !Array.isArray(x.workouts)) return "The file has no habits or workouts list.";
  if (x.version > DATA_VERSION) return "This backup comes from a newer version of GymTrack.";
  const day = /^\d{4}-\d{2}-\d{2}$/;
  if (x.habits.some((h) => !isObject(h) || typeof h.name !== "string" || !Array.isArray(h.logs))) return "A habit in the file is damaged.";
  if (x.workouts.some((w) => !isObject(w) || typeof w.name !== "string" || !day.test(w.date))) return "A workout in the file is damaged.";
  return "";
}

let data;
let storageProblem = ""; // shown as a banner; "locked" data is never overwritten
let locked = false;

function loadData() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    locked = true;
    storageProblem = "This browser blocks storage, so nothing you log will be kept.";
    return defaultData();
  }
  if (!raw) return defaultData();
  try {
    const parsed = JSON.parse(raw);
    if (!isObject(parsed)) throw new Error("not an object");
    if (parsed.version > DATA_VERSION) {
      locked = true;
      storageProblem = "Your data was saved by a newer GymTrack. Update the app before changing anything.";
      return migrate(parsed);
    }
    if (parsed.version === DATA_VERSION) return migrate(parsed);
    // First run of version 2: keep an untouched copy before writing anything.
    localStorage.setItem(BACKUP_KEY, raw);
    const next = migrate(parsed);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    locked = true;
    storageProblem = "Your saved data could not be read or backed up. It has not been touched. Download it from Settings.";
    return defaultData();
  }
}

function save() {
  if (locked) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (storageProblem) storageProblem = "";
    return true;
  } catch {
    storageProblem = "Saving failed: storage is full or blocked. Export your data from Settings now.";
    if (typeof showBanner === "function") showBanner();
    return false;
  }
}

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeStore(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    storageProblem = "Saving failed: storage is full or blocked. Export your data from Settings now.";
    if (typeof showBanner === "function") showBanner();
    return false;
  }
}

// Replaces all data with a validated backup. Returns an error message or "".
function importData(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return "The file is not valid JSON.";
  }
  const incoming = parsed?.app === "gymtrack" ? parsed.data : parsed;
  const error = validateData(incoming);
  if (error) return error;
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    if (current) localStorage.setItem(REPLACED_KEY, current);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(migrate(incoming)));
  } catch {
    return "Storage is full or blocked. Nothing was changed.";
  }
  data = migrate(incoming);
  locked = false;
  storageProblem = "";
  return "";
}
const exportText = () => JSON.stringify({ app: "gymtrack", exported: new Date().toISOString(), data }, null, 2);

data = loadData();
