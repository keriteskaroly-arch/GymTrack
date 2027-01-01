// Shell, Today, Habits and Settings.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const shortDate = (key) => parseDay(key).toLocaleDateString("en", { month: "short", day: "numeric" });
const longDate = (key) => parseDay(key).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PAGES = ["today", "workouts", "habits", "progress", "coach"];
const actions = {}; // data-act="name" on any element runs actions[name](element)
const renderers = {};

let tab = localStorage.getItem("gymtrack-tab");
if (!PAGES.includes(tab)) tab = "today";
let selectedDay = todayKey();
let calendarMonth = todayKey().slice(0, 7);

function toast(message) {
  const el = $("toast");
  // A modal dialog covers the page, so the message has to live inside it.
  ($("sheet").open ? $("sheet") : document.body).append(el);
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2400);
}
function showBanner() {
  $("banner").hidden = !storageProblem;
  $("banner").textContent = storageProblem;
}
function openSheet(title, body) {
  const sheet = $("sheet");
  $("sheetTitle").textContent = title;
  $("sheetBody").innerHTML = body;
  if (!sheet.open) sheet.showModal();
}
const closeSheet = () => $("sheet").open && $("sheet").close();
const empty = (title, text) => `<div class="empty"><strong>${title}</strong><span>${text}</span></div>`;

function render() {
  renderers[tab]();
  showBanner();
}
function showPage(name) {
  tab = name;
  writeStore("gymtrack-tab", name);
  for (const p of PAGES) {
    $(p + "Page").classList.toggle("active", p === name);
    const button = $("nav-" + p);
    button.classList.toggle("active", p === name);
    button.setAttribute("aria-current", p === name ? "page" : "false");
  }
  render();
  window.scrollTo(0, 0);
}

// ---- habit maths ----
const isScheduled = (h, key) => !h.days?.length || h.days.includes(weekday(key));
const isDone = (h, key = todayKey()) => h.logs.includes(key);
const activeHabits = () => data.habits.filter((h) => !h.archived);
const dueOn = (key) => activeHabits().filter((h) => (isScheduled(h, key) && h.created <= key) || isDone(h, key));

// Scheduled days done in a row. Rest days and a still-open today do not break it.
function habitStreak(h, today = todayKey()) {
  const first = [h.created, ...h.logs].sort()[0];
  let n = 0;
  for (let key = today; key >= first; key = addDays(key, -1)) {
    if (isDone(h, key)) n++;
    else if (isScheduled(h, key) && key !== today) break;
  }
  return n;
}
// Days in a row with at least one habit done; days with nothing scheduled are skipped.
function currentStreak(today = todayKey()) {
  const all = data.habits.flatMap((h) => h.logs).sort();
  if (!all.length) return 0;
  let n = 0;
  for (let key = today; key >= all[0]; key = addDays(key, -1)) {
    if (data.habits.some((h) => isDone(h, key))) n++;
    else if (key !== today && activeHabits().some((h) => isScheduled(h, key))) break;
  }
  return n;
}
function completion(from, to) {
  let due = 0,
    done = 0;
  for (const h of activeHabits()) {
    const start = [h.created, ...h.logs].sort()[0];
    for (let key = start > from ? start : from; key <= to; key = addDays(key, 1)) {
      if (!isScheduled(h, key)) continue;
      due++;
      if (isDone(h, key)) done++;
    }
  }
  return { due, done, rate: due ? Math.round((done / due) * 100) : null };
}
const weekStart = (key = todayKey()) => addDays(key, -weekday(key));
const workoutsBetween = (from, to) => data.workouts.filter((w) => w.date >= from && w.date <= to);

// ---- habit rows ----
const habitIcon = (h) =>
  /water|víz/i.test(h.name) ? "droplet" : /sleep|alv/i.test(h.name) ? "bed" : { Training: "dumbbell", Recovery: "heart-pulse", Nutrition: "apple", Mindset: "brain" }[h.category] || "target";
function habitRow(h, key) {
  const done = isDone(h, key);
  return `<button class="habit-row ${done ? "done" : ""}" data-act="toggleHabit" data-id="${esc(h.id)}" data-day="${key}" aria-pressed="${done}">
    <span class="row-icon">${icon(habitIcon(h))}</span><span class="row-main"><b>${esc(h.name)}</b><small>${esc(h.target || h.category)}</small></span><span class="tick">${icon("check")}</span></button>`;
}
actions.toggleHabit = (el) => {
  const h = data.habits.find((x) => x.id === el.dataset.id);
  const key = el.dataset.day;
  if (!h || key > todayKey()) return toast("You can't complete a habit in the future.");
  const done = !isDone(h, key);
  h.logs = done ? [...h.logs, key] : h.logs.filter((d) => d !== key);
  if (!save()) return render();
  render();
  if (done) {
    const due = dueOn(key);
    toast(due.every((x) => isDone(x, key)) ? "All habits done. Nice work." : `Done: ${h.name}`);
    navigator.vibrate?.(30);
  }
};

// ---- Today ----
const ring = (done, total) => {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${done} of ${total} habits done"><circle cx="60" cy="60" r="50"/><circle class="value" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${pct} 100" ${pct ? "" : "opacity='0'"}/><text x="60" y="60">${total ? pct + "%" : "–"}</text><text class="small" x="60" y="82">Habits</text></svg>`;
};
renderers.today = () => {
  const today = todayKey(),
    hour = new Date().getHours(),
    greeting = hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const strip = [0, 1, 2, 3, 4, 5, 6]
    .map((i) => {
      const key = addDays(weekStart(), i);
      const trained = data.workouts.some((w) => w.date === key);
      return `<button class="day ${key === selectedDay ? "selected" : ""}" data-act="pickDay" data-day="${key}" aria-pressed="${key === selectedDay}" aria-label="${longDate(key)}${trained ? ", workout logged" : ""}"><span>${DAY_NAMES[i]}</span><b>${Number(key.slice(8))}</b><i class="${trained ? "hit" : ""}"></i></button>`;
    })
    .join("");
  const due = dueOn(selectedDay),
    done = due.filter((h) => isDone(h, selectedDay)).length;
  const next = nextPlanned(),
    last = workoutsByDate()[0],
    streak = currentStreak(),
    week = workoutsBetween(weekStart(), addDays(weekStart(), 6)).length;
  const onDay = data.workouts.filter((w) => w.date === selectedDay);
  $("todayPage").innerHTML = `
    <div class="greeting"><div><h1>${greeting}</h1><p>${due.length && done === due.length ? "Habits complete. Well done." : "Here is your day."}</p></div><span class="pill">${icon("calendar")}${shortDate(today)}</span></div>
    <div class="strip">${strip}</div>
    <button class="start" data-act="${session ? "resume" : "startMenu"}">${icon("play")}<span>${session ? "Resume workout" : "Start workout"}</span>${icon("chevron-right")}</button>
    <div class="grid">
      ${
        next
          ? `<button class="card next" data-act="startTemplate" data-id="${esc(next.template.id)}"><span class="label">${icon("dumbbell")}Next workout</span><strong>${esc(next.template.name)}</strong><small>${next.date === today ? "Today" : longDate(next.date).split(",")[0]}, ${plural(next.template.exercises.length, "exercise")}</small></button>`
          : `<button class="card next" data-act="goWorkouts"><span class="label">${icon("dumbbell")}Next workout</span><strong>Nothing planned</strong><small>Give a template a weekday to plan it.</small></button>`
      }
      <div class="card center">${ring(done, due.length)}</div>
    </div>
    <section class="card"><div class="card-head"><h2>${selectedDay === today ? "Today's habits" : "Habits, " + shortDate(selectedDay)}</h2><span>${done} / ${due.length}</span></div>
      ${due.map((h) => habitRow(h, selectedDay)).join("") || empty("No habits on this day", "Rest day, or add one in Habits.")}</section>
    ${onDay.length && selectedDay !== today ? `<section class="card"><h2>Workouts that day</h2>${onDay.map(workoutRow).join("")}</section>` : ""}
    <div class="grid even">
      <div class="card stat">${icon("calendar-check")}<div><strong>${week}</strong><small>Workouts this week</small></div></div>
      <div class="card stat flame">${icon("flame")}<div><strong>${plural(streak, "day")}</strong><small>Habit streak</small></div></div>
    </div>
    ${
      last
        ? `<button class="card last" data-act="viewWorkout" data-id="${esc(last.id)}">${icon("chart-column")}<span class="row-main"><small>Last workout, ${shortDate(last.date)}</small><b>${esc(last.name)}</b><small>${[last.duration ? last.duration + " min" : "", plural(setCount(last), "set"), recordsIn(last).length ? plural(recordsIn(last).length, "record") : ""].filter(Boolean).join(", ")}</small></span>${icon("chevron-right")}</button>`
        : `<div class="card">${empty("No workouts yet", "Your last session will show up here.")}</div>`
    }`;
};
actions.pickDay = (el) => {
  selectedDay = el.dataset.day;
  render();
};
actions.goWorkouts = () => showPage("workouts");

// ---- Habits ----
renderers.habits = () => {
  const today = todayKey(),
    [y, m] = calendarMonth.split("-").map(Number);
  let cells = DAY_NAMES.map((d) => `<b>${d[0]}</b>`).join("") + "<span></span>".repeat(weekday(calendarMonth + "-01"));
  for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
    const key = `${calendarMonth}-${String(d).padStart(2, "0")}`;
    const due = key <= today ? dueOn(key) : [],
      done = due.filter((h) => isDone(h, key)).length;
    const level = !done ? "" : done === due.length ? "full" : "part";
    cells += `<button class="${level} ${key === today ? "now" : ""}" data-act="calendarDay" data-day="${key}" ${key > today ? "disabled" : ""} aria-label="${longDate(key)}: ${done} of ${due.length} done">${d}</button>`;
  }
  const row = (h) => {
    const days = !h.days?.length ? "Every day" : h.days.map((i) => DAY_NAMES[i]).join(", ");
    return `<div class="habit-item">${habitRow(h, today)}<div class="habit-extra"><span>${icon("flame")}${plural(habitStreak(h), "day")}</span><span>${days}${isScheduled(h, today) ? "" : " (rest today)"}</span><button class="icon-btn" data-act="editHabit" data-id="${esc(h.id)}" aria-label="Edit ${esc(h.name)}">${icon("pencil")}</button></div></div>`;
  };
  const archived = data.habits.filter((h) => h.archived);
  $("habitsPage").innerHTML = `
    <div class="page-head"><h1>Habits</h1><button class="btn" data-act="editHabit">${icon("plus")}New habit</button></div>
    ${activeHabits().map(row).join("") || empty("No habits yet", "Add one to start your routine.")}
    <section class="card"><div class="card-head"><button class="icon-btn" data-act="month" data-step="-1" aria-label="Previous month">${icon("chevron-left")}</button><h2>${parseDay(calendarMonth + "-01").toLocaleDateString("en", { month: "long", year: "numeric" })}</h2><button class="icon-btn" data-act="month" data-step="1" aria-label="Next month" ${calendarMonth >= today.slice(0, 7) ? "disabled" : ""}>${icon("chevron-right")}</button></div><div class="calendar">${cells}</div><p class="hint">Lime: every scheduled habit done. Outline: some done. Tap a day to edit it.</p></section>
    ${archived.length ? `<section class="card"><h2>Archived</h2>${archived.map((h) => `<div class="line"><span>${esc(h.name)}</span><button class="btn" data-act="archiveHabit" data-id="${esc(h.id)}">Restore</button><button class="icon-btn danger" data-act="deleteHabit" data-id="${esc(h.id)}" aria-label="Delete ${esc(h.name)}">${icon("trash-2")}</button></div>`).join("")}</section>` : ""}`;
};
actions.month = (el) => {
  const d = parseDay(calendarMonth + "-15");
  d.setMonth(d.getMonth() + Number(el.dataset.step));
  calendarMonth = dayKey(d).slice(0, 7);
  render();
};
function calendarSheet(key) {
  openSheet(longDate(key), activeHabits().map((h) => habitRow(h, key)).join("") || empty("No habits", "Add a habit first."));
}
actions.calendarDay = (el) => calendarSheet(el.dataset.day);

const dayPicker = (days) =>
  `<fieldset><legend>Days</legend><div class="chips">${DAY_NAMES.map((d, i) => `<label class="chip"><input type="checkbox" name="day" value="${i}" ${days.includes(i) ? "checked" : ""}><span>${d}</span></label>`).join("")}</div></fieldset>`;
const pickedDays = (form) => [...form.querySelectorAll('[name="day"]:checked')].map((x) => Number(x.value));

actions.editHabit = (el) => {
  const h = data.habits.find((x) => x.id === el.dataset.id);
  openSheet(
    h ? "Edit habit" : "New habit",
    `<form data-form="habit" data-id="${esc(h?.id || "")}">
    <label>Name<input name="name" maxlength="42" required value="${esc(h?.name)}" placeholder="e.g. 10 min stretching"></label>
    <label>Category<select name="category">${CATEGORIES.map((c) => `<option ${h?.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
    <label>Target (optional)<input name="target" maxlength="50" value="${esc(h?.target)}" placeholder="e.g. 2 litres of water"></label>
    ${dayPicker(h?.days || [])}<p class="hint">No day selected means every day. Other days are rest days and keep the streak.</p>
    <button class="btn primary" type="submit">Save habit</button>
    ${h ? `<div class="pair"><button type="button" class="btn" data-act="archiveHabit" data-id="${esc(h.id)}">${icon("archive")}Archive</button><button type="button" class="btn danger" data-act="deleteHabit" data-id="${esc(h.id)}">${icon("trash-2")}Delete</button></div>` : ""}
    </form>`,
  );
};
const forms = {};
forms.habit = (form) => {
  const name = form.elements.name.value.trim();
  if (!name) return toast("Give the habit a name.");
  const values = { name, category: form.elements.category.value, target: form.elements.target.value.trim(), days: pickedDays(form) };
  const h = data.habits.find((x) => x.id === form.dataset.id);
  if (h) Object.assign(h, values);
  else data.habits.push({ id: uid(), logs: [], created: todayKey(), ...values });
  save();
  closeSheet();
  render();
  toast(h ? "Habit updated." : "Habit added.");
};
actions.archiveHabit = (el) => {
  const h = data.habits.find((x) => x.id === el.dataset.id);
  h.archived = !h.archived;
  save();
  closeSheet();
  render();
  toast(h.archived ? "Habit archived. Its history is kept." : "Habit restored.");
};
actions.deleteHabit = (el) => {
  const h = data.habits.find((x) => x.id === el.dataset.id);
  if (!confirm(`Delete "${h.name}" and its whole history? Archive keeps the history.`)) return;
  data.habits = data.habits.filter((x) => x !== h);
  save();
  closeSheet();
  render();
};

// ---- Settings ----
let installPrompt = null;
function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
actions.settings = () =>
  openSheet(
    "Settings",
    `<p class="hint">Everything is stored on this device only. Export regularly: clearing Safari data or deleting the app removes it.</p>
    <button class="btn primary" data-act="exportData">${icon("download")}Export data (JSON)</button>
    <label class="btn">${icon("upload")}Import data<input type="file" accept="application/json,.json" data-change="importFile" hidden></label>
    ${localStorage.getItem(BACKUP_KEY) ? `<button class="btn" data-act="exportBackup">Download the copy from before version 2</button>` : ""}
    ${locked ? `<button class="btn" data-act="exportRaw">Download the unreadable data</button>` : ""}
    <label>Rest timer after a set<select data-change="restSetting">${[0, 60, 90, 120, 180].map((s) => `<option value="${s}" ${restSeconds() === s ? "selected" : ""}>${s ? s + " seconds" : "Off"}</option>`).join("")}</select></label>
    ${installPrompt ? `<button class="btn" data-act="install">Install app</button>` : `<p class="hint">iPhone: open in Safari, tap Share, then Add to Home Screen.</p>`}`,
  );
actions.exportData = () => download(`gymtrack-${todayKey()}.json`, exportText());
actions.exportBackup = () => download("gymtrack-before-v2.json", localStorage.getItem(BACKUP_KEY));
actions.exportRaw = () => download("gymtrack-raw.txt", localStorage.getItem(STORAGE_KEY));
actions.install = async () => {
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  closeSheet();
};
const changes = {};
changes.importFile = async (input) => {
  const file = input.files[0];
  if (!file) return;
  if (!confirm("Replace everything in the app with this backup? Your current data is kept aside once, but export it first if unsure.")) return (input.value = "");
  const error = importData(await file.text());
  input.value = "";
  if (error) return toast(error);
  closeSheet();
  render();
  toast("Data imported.");
};
changes.restSetting = (el) => writeStore("gymtrack-rest", el.value);
const restSeconds = () => Number(localStorage.getItem("gymtrack-rest") ?? 90);

actions.tab = (el) => showPage(el.dataset.page);
actions.closeSheet = closeSheet;

function start() {
  for (const p of PAGES) $("nav-" + p).insertAdjacentHTML("afterbegin", icon($("nav-" + p).dataset?.icon));
  $("settingsBtn").innerHTML = icon("settings");
  $("sheetClose").innerHTML = icon("x");
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (el && !el.disabled) {
      actions[el.dataset.act](el);
      // A toggle inside the calendar sheet has to refresh the sheet too.
      if (el.dataset.act === "toggleHabit" && $("sheet").open) calendarSheet(el.dataset.day);
    }
  });
  document.addEventListener("submit", (e) => {
    const name = e.target.dataset.form;
    if (!name) return;
    e.preventDefault();
    forms[name](e.target);
  });
  document.addEventListener("change", (e) => changes[e.target.dataset.change]?.(e.target));
  document.addEventListener("input", (e) => changes[e.target.dataset.input]?.(e.target));
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installPrompt = e;
  });
  // Midnight can pass while the app sits in the background.
  let shownDay = todayKey();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || shownDay === todayKey()) return;
    shownDay = selectedDay = todayKey();
    calendarMonth = shownDay.slice(0, 7);
    render();
  });
  // Another open tab saved: reload its data instead of overwriting it later.
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      data = migrate(JSON.parse(e.newValue));
      render();
    }
  });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    // Reload once when a new version takes over, but never while a form is open.
    let reloading = !navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading || $("sheet").open) return;
      reloading = true;
      location.reload();
    });
    window.addEventListener("load", () =>
      navigator.serviceWorker
        .register("./service-worker.js", { updateViaCache: "none" })
        .then((r) => document.addEventListener("visibilitychange", () => !document.hidden && r.update().catch(() => {})))
        .catch(() => {}),
    );
  }
  showPage(tab);
  if (session && localStorage.getItem("gymtrack-session-open") === "1") openSession();
}
