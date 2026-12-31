// Exercises, rest timer, habit history, coach tips and records. Loaded after app.js.
const workoutsByDate = () => [...data.workouts].sort((a, b) => b.createdAt - a.createdAt);
const shortDate = d => new Date(d + "T12:00:00").toLocaleDateString("en", { month: "short", day: "numeric" });

// Exercises in the workout form
function addExerciseRow(x = {}) {
  const row = document.createElement("div");
  row.className = "exercise-row";
  row.innerHTML = `<input class="ex-name" placeholder="Exercise" aria-label="Exercise name" maxlength="40" value="${escapeHTML(x.name || "")}"><button type="button" class="delete-habit" data-remove-ex aria-label="Remove exercise">×</button>` +
    [["sets", "Sets"], ["reps", "Reps"], ["kg", "kg"]].map(([k, label]) => `<label>${label}<input class="ex-${k}" type="number" inputmode="decimal" min="0" step="${k === "kg" ? "0.5" : "1"}" value="${x[k] || ""}"></label>`).join("");
  $("exerciseRows").append(row);
}
function readExercises() {
  return [...document.querySelectorAll(".exercise-row")].map(r => ({
    name: r.querySelector(".ex-name").value.trim(),
    sets: Number(r.querySelector(".ex-sets").value) || 0,
    reps: Number(r.querySelector(".ex-reps").value) || 0,
    kg: Number(r.querySelector(".ex-kg").value) || 0
  })).filter(x => x.name);
}

function openWorkout(type, last) {
  $("workoutType").value = type;
  $("openWorkoutModal").click();
  $("workoutType").value = type;
  resetPicker();
  if (last) {
    $("workoutName").value = last.name;
    picked = new Set(last.muscles || []);
    renderPicker();
    (last.exercises || []).forEach(addExerciseRow);
  } else $("workoutName").value = type + " day";
}

// Rest timer
let timerId = null;
function startRest(seconds) {
  clearInterval(timerId);
  const end = Date.now() + seconds * 1000;
  const tick = () => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    $("timerText").textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "Go!";
    if (!left) { clearInterval(timerId); if (navigator.vibrate) navigator.vibrate(300); }
  };
  tick();
  timerId = setInterval(tick, 250);
}

// Habits
function habitStreakOf(h) {
  let n = 0;
  for (let i = isDone(h) ? 0 : 1; h.logs.includes(dateOffset(-i)); i++) n++;
  return n;
}
function renderHabitHistory() {
  if (data.habits.length) $("allHabits").innerHTML = data.habits.map(h => {
    const week = [6, 5, 4, 3, 2, 1, 0].map(i => {
      const day = dateOffset(-i), on = h.logs.includes(day);
      return `<button class="day ${on ? "on" : ""}" data-habit="${h.id}" data-day="${day}" aria-pressed="${on}" aria-label="${escapeHTML(h.name)}, ${shortDate(day)}">${Number(day.slice(8))}</button>`;
    }).join("");
    return `<div class="habit-card"><div class="habit-top"><div class="habit-info"><div class="habit-name">${escapeHTML(h.name)}</div><div class="habit-meta">${habitStreakOf(h)} day streak, done ${h.logs.length}×</div></div><button class="delete-habit" data-delete="${h.id}" aria-label="Delete habit">×</button></div><div class="days">${week}</div></div>`;
  }).join("");
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const blank = (new Date(y, m, 1).getDay() + 6) % 7;
  let cells = ["M", "T", "W", "T", "F", "S", "S"].map(d => `<b>${d}</b>`).join("") + "<span></span>".repeat(blank);
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const key = new Date(y, m, d, 12).toLocaleDateString("en-CA");
    const done = data.habits.filter(h => h.logs.includes(key)).length;
    const level = !done ? "" : done === data.habits.length ? "full" : "part";
    cells += `<span class="${level} ${key === todayKey() ? "now" : ""}" title="${done} habits done">${d}</span>`;
  }
  $("monthName").textContent = now.toLocaleDateString("en", { month: "long", year: "numeric" });
  $("calendar").innerHTML = cells;
}

// Coach: simple rules over the logs
function renderCoach() {
  const all = workoutsByDate(), counts = muscleCounts();
  const splits = ["Push", "Pull", "Legs"];
  const lastTrained = type => all.find(w => TYPE_MUSCLES[type].some(m => (w.muscles || []).includes(m)))?.createdAt || 0;
  const next = [...splits].sort((a, b) => lastTrained(a) - lastTrained(b))[0];
  const missed = MUSCLES.filter(m => !counts[m]);
  const week = all.filter(w => w.date >= dateOffset(-6)).length;
  const weakest = [...data.habits].sort((a, b) => a.logs.filter(d => d >= dateOffset(-6)).length - b.logs.filter(d => d >= dateOffset(-6)).length)[0];
  const tip = (title, text, extra = "") => `<div class="tip"><h2>${title}</h2><p>${text}</p>${extra}</div>`;
  $("coachTips").innerHTML =
    tip(`Train next: ${next}`, lastTrained(next) ? `It's the one you've left longest, last done ${shortDate(all.find(w => w.createdAt === lastTrained(next)).date)}.` : "You haven't logged it yet.", `<button class="primary-button full-button" data-start="${next}">Start ${next} workout</button>`) +
    tip(`${week} workout${week === 1 ? "" : "s"} in 7 days`, week >= 5 ? "That's a lot. Plan a rest day if you feel worn down." : week >= 3 ? "A steady week. Keep the same rhythm." : "Try to fit in another session.") +
    tip("Not trained this week", missed.length ? missed.join(", ") : "Every muscle group got some work.") +
    (weakest ? tip("Habit to focus on", `${escapeHTML(weakest.name)}: ${weakest.logs.filter(d => d >= dateOffset(-6)).length} of the last 7 days.`) : "");
}

// Progress
function renderRecords() {
  const best = {};
  data.workouts.forEach(w => (w.exercises || []).forEach(x => {
    const key = x.name.toLowerCase();
    if (x.kg && (!best[key] || x.kg > best[key].kg)) best[key] = { ...x, date: w.date };
  }));
  const rows = Object.values(best).sort((a, b) => a.name.localeCompare(b.name));
  $("records").innerHTML = rows.length ? rows.map(x => `<div class="activity-row"><div><strong>${escapeHTML(x.name)}</strong><div class="workout-sub">${shortDate(x.date)}</div></div><span>${x.kg} kg${x.reps ? " × " + x.reps : ""}</span></div>`).join("") : `<div class="empty-state"><strong>No records yet</strong>Add exercises with a weight when you log a workout.</div>`;
  const monday = weekDays()[0];
  const totals = [5, 4, 3, 2, 1, 0].map(i => {
    const start = new Date(monday + "T12:00:00"); start.setDate(start.getDate() - i * 7);
    const end = new Date(start); end.setDate(end.getDate() + 6);
    const from = start.toLocaleDateString("en-CA"), to = end.toLocaleDateString("en-CA");
    return { from, n: data.workouts.filter(w => w.date >= from && w.date <= to).length };
  });
  const max = Math.max(1, ...totals.map(t => t.n));
  $("weekChart").innerHTML = totals.map(t => `<div><strong>${t.n}</strong><i style="height:${Math.max(4, t.n / max * 70)}px"></i><span>${shortDate(t.from)}</span></div>`).join("");
}

// Workout history with exercises and delete
function renderHistory() {
  const all = workoutsByDate();
  if (all.length) $("workoutList").innerHTML = all.map(w => `<div class="workout-row"><div class="workout-main"><div class="workout-title">${escapeHTML(w.name)}</div><div class="workout-sub">${shortDate(w.date)}, ${escapeHTML(w.type)}${w.duration ? ", " + w.duration + " min" : ""}</div>${(w.exercises || []).map(x => `<div class="workout-sub">${escapeHTML(x.name)} ${x.sets || "-"}×${x.reps || "-"}${x.kg ? ", " + x.kg + " kg" : ""}</div>`).join("")}${w.note ? `<div class="workout-sub">${escapeHTML(w.note)}</div>` : ""}</div><button class="delete-habit" data-delete-workout="${w.id}" aria-label="Delete workout">×</button></div>`).join("");
  $("repeatLast").hidden = !all.length;
  if (all.length) $("repeatLast").textContent = `Repeat last: ${all[0].name}`;
}

const baseRender = render;
render = function () { baseRender(); renderHabitHistory(); renderCoach(); renderRecords(); renderHistory(); };

document.addEventListener("click", e => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.id === "addExercise") addExerciseRow();
  else if (t.hasAttribute("data-remove-ex")) t.parentElement.remove();
  else if (t.dataset.rest) startRest(Number(t.dataset.rest));
  else if (t.dataset.start) openWorkout(t.dataset.start);
  else if (t.id === "repeatLast") { const last = workoutsByDate()[0]; openWorkout(last.type, last); }
  else if (t.dataset.day) {
    const h = data.habits.find(x => x.id === t.dataset.habit);
    if (!h) return;
    h.logs = h.logs.includes(t.dataset.day) ? h.logs.filter(d => d !== t.dataset.day) : [...h.logs, t.dataset.day];
    save(); render();
  } else if (t.dataset.deleteWorkout && confirm("Delete this workout?")) {
    data.workouts = data.workouts.filter(w => w.id !== t.dataset.deleteWorkout);
    save(); render();
  }
});
render();
