const STORAGE_KEY = "gymtrack-data-v1";
const todayKey = () => new Date().toLocaleDateString("en-CA");
const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
};
const defaultData = () => ({
  habits: [
    {
      id: "h1",
      name: "Complete today's workout",
      category: "Training",
      target: "Follow your training plan",
      logs: [],
    },
    {
      id: "h2",
      name: "Hit my protein goal",
      category: "Nutrition",
      target: "Include protein in every main meal",
      logs: [],
    },
    {
      id: "h3",
      name: "Drink enough water",
      category: "Recovery",
      target: "Stay hydrated throughout the day",
      logs: [],
    },
    {
      id: "h4",
      name: "Get quality sleep",
      category: "Recovery",
      target: "Keep a consistent sleep routine",
      logs: [],
    },
    { id: "h5", name: "Stretch & mobility", category: "Recovery", target: "10 minutes", logs: [] },
  ],
  workouts: [],
  muscleLogs: [],
});
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw);
    return {
      habits: Array.isArray(parsed.habits) ? parsed.habits : defaultData().habits,
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      muscleLogs: Array.isArray(parsed.muscleLogs) ? parsed.muscleLogs : [],
    };
  } catch {
    return defaultData();
  }
}
let data = loadData();
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    toast("Storage is full — export your data soon.");
  }
}
const CHECK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const $ = (id) => document.getElementById(id);
const escapeHTML = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2100);
}
function isDone(h, day = todayKey()) {
  return h.logs.includes(day);
}
function doneToday() {
  return data.habits.filter((h) => isDone(h)).length;
}
function streak() {
  let n = 0;
  for (let i = 0; i < 366; i++) {
    const day = dateOffset(-i);
    if (data.habits.some((h) => h.logs.includes(day))) n++;
    else if (i > 0) break;
  }
  return n;
}
function weekDays() {
  const now = new Date();
  const day = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - day);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toLocaleDateString("en-CA");
  });
}
function workoutsThisWeek() {
  const days = weekDays();
  return data.workouts.filter((w) => days.includes(w.date));
}
function renderHabits() {
  const row = (h) =>
    `<div class="habit-row ${isDone(h) ? "done" : ""}"><button class="check-button" data-toggle="${h.id}" aria-label="${isDone(h) ? "Mark incomplete" : "Mark complete"}">${isDone(h) ? CHECK : ""}</button><div class="habit-info"><div class="habit-name">${escapeHTML(h.name)}</div><div class="habit-meta">${escapeHTML(h.target || h.category)}</div></div></div>`;
  $("homeHabits").innerHTML = data.habits.length
    ? data.habits.slice(0, 4).map(row).join("")
    : `<div class="empty-state"><strong>No habits yet</strong>Add a habit to start building your routine.</div>`;
  $("allHabits").innerHTML = data.habits.length
    ? data.habits
        .map(
          (h) =>
            `<div class="habit-row ${isDone(h) ? "done" : ""}"><button class="check-button" data-toggle="${h.id}" aria-label="Toggle habit">${isDone(h) ? CHECK : ""}</button><div class="habit-info"><div class="habit-name">${escapeHTML(h.name)}</div><div class="habit-meta">${escapeHTML(h.target || h.category)} · done ${h.logs.length}×</div></div><button class="delete-habit" data-delete="${h.id}" aria-label="Delete habit"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 11v6" /> <path d="M14 11v6" /> <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /> <path d="M3 6h18" /> <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg></button></div>`,
        )
        .join("")
    : `<div class="empty-state"><strong>Your routine starts here</strong>Add your first habit above.</div>`;
  const total = data.habits.length,
    done = doneToday(),
    pct = total ? Math.round((done / total) * 100) : 0;
  $("dailyBar").style.width = pct + "%";
  $("completedCount").textContent = `${done} of ${total} habits completed`;
  $("habitDone").textContent = `${done}/${total}`;
  $("streakCount").textContent = streak();
  $("habitStreak").textContent = streak();
}
function renderWorkouts() {
  const ws = workoutsThisWeek();
  $("workoutWeekCount").textContent = ws.length;
  $("workoutTotal").textContent = data.workouts.length;
  $("progressWorkouts").textContent = ws.length;
  $("workoutList").innerHTML = data.workouts.length
    ? [...data.workouts]
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(
          (w) =>
            `<div class="workout-row"><div class="workout-main"><div class="workout-title">${escapeHTML(w.name)}</div><div class="workout-sub">${escapeHTML(w.type)} · ${w.duration ? w.duration + " min · " : ""}${escapeHTML(w.note || "Workout logged")}</div></div><div class="workout-date">${new Date(w.date + "T12:00:00").toLocaleDateString("en", { month: "short", day: "numeric" })}</div></div>`,
        )
        .join("")
    : `<div class="empty-state"><strong>No workouts logged yet</strong>Your sessions will show up here. Start with your next workout.</div>`;
  const days = weekDays(),
    labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  $("weekSummary").innerHTML = `<div class="week-mini">${days
    .map((d, i) => {
      const hit = data.workouts.some((w) => w.date === d);
      return `<div class="week-mini-day ${d === todayKey() ? "today" : ""}"><span>${labels[i]}</span><span class="week-dot ${hit ? "hit" : ""}">${hit ? CHECK : Number(d.slice(8))}</span></div>`;
    })
    .join("")}</div>`;
}
const TYPE_MUSCLES = {
  Push: ["Chest", "Shoulders", "Triceps"],
  Pull: ["Back", "Biceps", "Traps"],
  Legs: ["Quadriceps", "Hamstrings", "Glutes", "Calves", "Adductors"],
  "Upper body": ["Chest", "Shoulders", "Back", "Biceps", "Triceps", "Traps"],
  "Lower body": ["Quadriceps", "Hamstrings", "Glutes", "Calves", "Adductors"],
  "Full body": MUSCLES,
};
let picked = new Set();
function muscleCounts() {
  const from = dateOffset(-6),
    counts = {};
  data.workouts
    .filter((w) => w.date >= from && w.date <= todayKey())
    .forEach((w) => (w.muscles || []).forEach((m) => (counts[m] = (counts[m] || 0) + 1)));
  return counts;
}
function renderBodyMap() {
  const c = muscleCounts();
  $("bodyMap").innerHTML = bodySVG((m) => Math.min(3, c[m] || 0));
}
function renderPicker() {
  $("muscleChips").innerHTML = MUSCLES.map(
    (m) =>
      `<button type="button" class="chip" data-chip="${m}" aria-pressed="${picked.has(m)}">${m}</button>`,
  ).join("");
  $("bodyPreview").innerHTML = bodySVG((m) => (picked.has(m) ? 2 : 0));
}
function resetPicker() {
  picked = new Set(TYPE_MUSCLES[$("workoutType").value] || []);
  renderPicker();
}
$("workoutType").addEventListener("change", resetPicker);
$("muscleChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-chip]");
  if (!b) return;
  const m = b.dataset.chip;
  picked.has(m) ? picked.delete(m) : picked.add(m);
  renderPicker();
  $("muscleChips").querySelector(`[data-chip="${m}"]`).focus();
});
function renderMuscleProgress() {
  const groups = MUSCLES;
  const grid = $("muscleGroupGrid"),
    history = $("muscleHistory");
  if (!grid || !history) return;
  grid.innerHTML = groups
    .map((g) => {
      const entries = data.muscleLogs.filter((x) => x.group === g).sort((a, b) => b.createdAt - a.createdAt),
        last = entries[0];
      return `<button class="muscle-group-card" data-muscle-prefill="${g}"><strong>${g}</strong><small>${last ? (last.value ? last.value + (last.metric === "Measurement" ? " cm" : " kg") : "Note saved") : "Add"}</small></button>`;
    })
    .join("");
  history.innerHTML = data.muscleLogs.length
    ? [...data.muscleLogs]
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 12)
        .map(
          (x) =>
            `<div class="activity-row"><div><strong>${escapeHTML(x.group)} · ${escapeHTML(x.metric)}</strong><div class="workout-sub">${escapeHTML(x.note || "Progress entry")}</div></div><span>${x.value ? escapeHTML(x.value) + (x.metric === "Measurement" ? " cm" : " kg") + " · " : ""}${new Date(x.date + "T12:00:00").toLocaleDateString("en", { month: "short", day: "numeric" })}</span></div>`,
        )
        .join("")
    : `<div class="empty-state"><strong>Your muscle journal starts here</strong>Add a measurement, strength milestone or progress note.</div>`;
}
function renderProgress() {
  const days = weekDays(),
    counts = days.map((d) => data.habits.reduce((sum, h) => sum + (h.logs.includes(d) ? 1 : 0), 0)),
    max = Math.max(1, ...counts);
  $("weeklyHabitCount").textContent = counts.reduce((a, b) => a + b, 0);
  $("weekBars").innerHTML = counts
    .map((n) => `<div class="bar-column"><i style="height:${Math.max(4, (n / max) * 100)}%"></i></div>`)
    .join("");
  const possible = data.habits.length * 7,
    rate = possible ? Math.round((counts.reduce((a, b) => a + b, 0) / possible) * 100) : 0;
  $("habitRate").textContent = rate + "%";
  $("activityList").innerHTML = days
    .map(
      (d, i) =>
        `<div class="activity-row"><strong>${new Date(d + "T12:00:00").toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric" })}</strong><span>${counts[i]} habit checks · ${data.workouts.filter((w) => w.date === d).length} workouts</span></div>`,
    )
    .reverse()
    .join("");
}
function render() {
  const date = new Date();
  $("todayLabel").textContent = date.toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  renderHabits();
  renderWorkouts();
  renderProgress();
  renderMuscleProgress();
  renderBodyMap();
}
function showPage(name) {
  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === name + "Page"));
  document
    .querySelectorAll(".nav-item")
    .forEach((b) => b.classList.toggle("active", b.dataset.page === name));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document
  .querySelectorAll(".nav-item")
  .forEach((b) => b.addEventListener("click", () => showPage(b.dataset.page)));
document
  .querySelectorAll("[data-go]")
  .forEach((b) => b.addEventListener("click", () => showPage(b.dataset.go)));
document.addEventListener("click", (e) => {
  const toggle = e.target.closest("[data-toggle]");
  if (toggle) {
    const h = data.habits.find((x) => x.id === toggle.dataset.toggle);
    if (!h) return;
    const day = todayKey();
    h.logs = h.logs.includes(day) ? h.logs.filter((x) => x !== day) : [...h.logs, day];
    save();
    render();
    return;
  }
  const del = e.target.closest("[data-delete]");
  if (del) {
    data.habits = data.habits.filter((h) => h.id !== del.dataset.delete);
    save();
    render();
    toast("Habit deleted.");
  }
});
$("openHabitModal").addEventListener("click", () => $("habitModal").showModal());
$("openWorkoutModal").addEventListener("click", () => {
  resetPicker();
  $("exerciseRows").innerHTML = "";
  $("workoutModal").showModal();
});
document.querySelector("[data-open-workout]").addEventListener("click", () => $("openWorkoutModal").click());
document
  .querySelectorAll("[data-close]")
  .forEach((b) => b.addEventListener("click", () => $(b.dataset.close).close()));
$("habitForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("habitName").value.trim();
  if (!name) return;
  data.habits.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name,
    category: $("habitCategory").value,
    target: $("habitTarget").value.trim(),
    logs: [],
  });
  save();
  render();
  e.target.reset();
  $("habitModal").close();
  toast("Habit added. Let's build consistency.");
});
$("workoutForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("workoutName").value.trim();
  if (!name) return;
  data.workouts.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name,
    type: $("workoutType").value,
    muscles: [...picked],
    exercises: readExercises(),
    duration: Number($("workoutDuration").value) || 0,
    note: $("workoutNote").value.trim(),
    date: todayKey(),
    createdAt: Date.now(),
  });
  save();
  render();
  e.target.reset();
  $("workoutModal").close();
  toast("Workout saved. Great work!");
});

$("openMuscleModal").addEventListener("click", () => $("muscleModal").showModal());
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-muscle-prefill]");
  if (b) {
    $("muscleGroup").value = b.dataset.musclePrefill;
    $("muscleModal").showModal();
  }
});
$("muscleForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const metric = $("muscleMetric").value,
    value = $("muscleValue").value.trim(),
    note = $("muscleNote").value.trim();
  if (!value && !note) {
    toast("Add a value or a note first.");
    return;
  }
  data.muscleLogs.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    group: $("muscleGroup").value,
    metric,
    value,
    note,
    date: todayKey(),
    createdAt: Date.now(),
  });
  save();
  renderMuscleProgress();
  e.target.reset();
  $("muscleModal").close();
  toast("Muscle progress saved.");
});

let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  $("installBtn").hidden = false;
});
$("installBtn").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("installBtn").hidden = true;
});
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  // Reload once when a new version takes over, but never while a form is open.
  let reloading = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading || document.querySelector("dialog[open]")) return;
    reloading = true;
    location.reload();
  });
  window.addEventListener("load", () =>
    navigator.serviceWorker
      .register("./service-worker.js", { updateViaCache: "none" })
      .then((registration) =>
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) registration.update().catch(() => {});
        }),
      )
      .catch(() => {}),
  );
}
render();
