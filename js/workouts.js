// Exercise library, templates, live workout logging and history.
const TYPES = ["Push", "Pull", "Legs", "Upper body", "Lower body", "Full body", "Cardio", "Other"];
const TYPE_MUSCLES = {
  Push: ["Chest", "Shoulders", "Triceps"],
  Pull: ["Back", "Biceps", "Traps"],
  Legs: ["Quadriceps", "Hamstrings", "Glutes", "Calves", "Adductors"],
  "Upper body": ["Chest", "Shoulders", "Back", "Biceps", "Triceps", "Traps"],
  "Lower body": ["Quadriceps", "Hamstrings", "Glutes", "Calves", "Adductors"],
  "Full body": MUSCLES,
};
const LIBRARY = Object.entries({
  Chest: "Bench press,Incline bench press,Incline dumbbell press,Dumbbell bench press,Chest fly,Cable crossover,Push-up,Chest press machine",
  Shoulders: "Overhead press,Dumbbell shoulder press,Lateral raise,Front raise,Rear delt fly,Arnold press",
  Back: "Barbell row,Dumbbell row,Seated cable row,Lat pulldown,Pull-up,Chin-up,Back extension",
  Biceps: "Biceps curl,Barbell curl,Hammer curl,Preacher curl,Cable curl",
  Triceps: "Triceps pushdown,Skull crusher,Overhead triceps extension,Dip,Close-grip bench press",
  Traps: "Shrug,Face pull,Upright row",
  Abs: "Plank,Crunch,Hanging leg raise,Cable crunch,Ab wheel rollout",
  Quadriceps: "Squat,Front squat,Leg press,Leg extension,Bulgarian split squat,Lunge,Hack squat",
  Hamstrings: "Deadlift,Romanian deadlift,Leg curl,Good morning",
  Glutes: "Hip thrust,Glute bridge,Cable kickback",
  Calves: "Calf raise,Seated calf raise",
  Adductors: "Adductor machine,Sumo squat,Copenhagen plank",
}).flatMap(([muscle, names]) => names.split(",").map((name) => ({ name, muscle })));

const norm = (s) => s.trim().toLowerCase();
const allExercises = () => {
  const map = new Map([...LIBRARY, ...data.custom].map((x) => [norm(x.name), x]));
  for (const w of data.workouts) for (const x of w.exercises) if (!map.has(norm(x.name))) map.set(norm(x.name), { name: x.name, muscle: "" });
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
};
const muscleOf = (name) => [...data.custom, ...LIBRARY].find((x) => norm(x.name) === norm(name))?.muscle || "";

// Old records store {sets: 3, reps, kg}; new ones store a list of sets. Both are read here.
function setsOf(x) {
  if (Array.isArray(x.sets)) return x.sets;
  const n = Number(x.sets) || 0;
  const one = { kg: Number(x.kg) || 0, reps: Number(x.reps) || 0, done: true };
  // No set count stored: show the numbers, but do not invent volume from them.
  if (!n) return one.kg || one.reps ? [{ ...one, uncounted: true }] : [];
  return Array.from({ length: n }, () => ({ ...one }));
}
const doneSets = (x) => setsOf(x).filter((s) => s.done !== false);
const setCount = (w) => w.exercises.reduce((n, x) => n + doneSets(x).filter((s) => !s.uncounted).length, 0);
const volumeOf = (w) => w.exercises.reduce((sum, x) => sum + doneSets(x).reduce((v, s) => v + (s.uncounted ? 0 : (Number(s.kg) || 0) * (Number(s.reps) || 0)), 0), 0);
// Epley formula, only meaningful for low rep counts.
const oneRepMax = (s) => (s.reps > 1 && s.reps <= 12 && s.kg ? Math.round(s.kg * (1 + s.reps / 30)) : 0);
const workoutsByDate = () => [...data.workouts].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
const isEarlier = (a, b) => a.date < b.date || (a.date === b.date && (a.createdAt || 0) < (b.createdAt || 0));

function previousSets(name, before) {
  for (const w of workoutsByDate()) {
    if (before && !isEarlier(w, before)) continue;
    const x = w.exercises.find((e) => norm(e.name) === norm(name));
    if (x && doneSets(x).length) return doneSets(x);
  }
  return [];
}
const bestOf = (sets) => ({
  kg: Math.max(0, ...sets.map((s) => Number(s.kg) || 0)),
  max: Math.max(0, ...sets.map(oneRepMax)),
  reps: Math.max(0, ...sets.filter((s) => !Number(s.kg)).map((s) => Number(s.reps) || 0)),
});
// Records set in this workout compared with everything before it. A first attempt is not a record.
function recordsIn(w) {
  const out = [];
  for (const x of w.exercises) {
    const before = data.workouts.filter((o) => isEarlier(o, w)).flatMap((o) => o.exercises.filter((e) => norm(e.name) === norm(x.name)).flatMap(doneSets));
    if (!before.length) continue;
    const old = bestOf(before),
      now = bestOf(doneSets(x));
    if (now.kg > old.kg) out.push(`${x.name}: ${now.kg} kg`);
    else if (now.max > old.max) out.push(`${x.name}: est. 1RM ${now.max} kg`);
    else if (!old.kg && now.reps > old.reps) out.push(`${x.name}: ${now.reps} reps`);
  }
  return out;
}
const setText = (s) => `${s.kg ? s.kg + " kg × " : ""}${s.reps || "-"}${s.kg ? "" : " reps"}`;

function nextPlanned() {
  const today = todayKey();
  for (let i = 0; i < 7; i++) {
    const date = addDays(today, i);
    const template = data.templates.find((t) => t.days.includes(weekday(date)) && !(i === 0 && data.workouts.some((w) => w.date === today && w.templateId === t.id)));
    if (template) return { template, date };
  }
  return null;
}

// ---- page ----
const workoutRow = (w) =>
  `<button class="line tap" data-act="viewWorkout" data-id="${esc(w.id)}"><span class="row-main"><b>${esc(w.name)}</b><small>${[shortDate(w.date), w.type, w.duration ? w.duration + " min" : "", volumeOf(w) ? volumeOf(w).toLocaleString("en") + " kg" : ""].filter(Boolean).map(esc).join(", ")}</small></span>${icon("chevron-right")}</button>`;
renderers.workouts = () => {
  const all = workoutsByDate();
  $("workoutsPage").innerHTML = `
    <div class="page-head"><h1>Workouts</h1></div>
    <button class="start" data-act="${session ? "resume" : "startMenu"}">${icon("play")}<span>${session ? "Resume workout" : "Start workout"}</span>${icon("chevron-right")}</button>
    <section class="card"><div class="card-head"><h2>Templates</h2><button class="btn" data-act="editTemplate">${icon("plus")}New</button></div>
      ${
        data.templates
          .map(
            (t) =>
              `<div class="line"><span class="row-main"><b>${esc(t.name)}</b><small>${esc(t.type)}, ${plural(t.exercises.length, "exercise")}${t.days.length ? ", " + t.days.map((d) => DAY_NAMES[d]).join(" ") : ""}</small></span><button class="icon-btn" data-act="editTemplate" data-id="${esc(t.id)}" aria-label="Edit ${esc(t.name)}">${icon("pencil")}</button><button class="icon-btn accent" data-act="startTemplate" data-id="${esc(t.id)}" aria-label="Start ${esc(t.name)}">${icon("play")}</button></div>`,
          )
          .join("") || empty("No templates", "Create one, or save a finished workout as a template.")
      }</section>
    <section class="card"><h2>History</h2>${all.map(workoutRow).join("") || empty("No workouts logged yet", "Your sessions will show up here.")}</section>`;
};

// ---- starting ----
let session = readJSON(SESSION_KEY, null);
if (session && !Array.isArray(session.exercises)) session = null;
const saveSession = () => writeStore(SESSION_KEY, session ? JSON.stringify(session) : null);

actions.startMenu = () =>
  openSheet(
    "Start workout",
    `${data.templates.map((t) => `<button class="btn" data-act="startTemplate" data-id="${esc(t.id)}">${icon("play")}${esc(t.name)}</button>`).join("")}
    ${data.workouts.length ? `<button class="btn" data-act="repeatWorkout" data-id="${esc(workoutsByDate()[0].id)}">${icon("repeat")}Repeat last: ${esc(workoutsByDate()[0].name)}</button>` : ""}
    <p class="hint">Or start empty:</p><div class="pair wrap">${TYPES.map((t) => `<button class="btn" data-act="startType" data-type="${t}">${t}</button>`).join("")}</div>`,
  );
const blankSet = () => ({ kg: "", reps: "", done: false });
// Copies what you did last time; nothing is increased or suggested.
const freshExercise = (name, count) => {
  const prev = previousSets(name);
  const n = count || prev.length || 3;
  return { name, sets: Array.from({ length: n }, (_, i) => (prev.length ? { kg: prev[Math.min(i, prev.length - 1)].kg || "", reps: prev[Math.min(i, prev.length - 1)].reps || "", done: false } : blankSet())) };
};
function startSession(values) {
  if (session && !confirm("A workout is already in progress. Discard it and start a new one?")) return;
  session = { date: todayKey(), startedAt: Date.now(), note: "", muscles: [], exercises: [], ...values };
  saveSession();
  closeSheet();
  openSession();
}
actions.startType = (el) => startSession({ name: el.dataset.type + " day", type: el.dataset.type });
actions.startTemplate = (el) => {
  const t = data.templates.find((x) => x.id === el.dataset.id);
  startSession({ name: t.name, type: t.type, templateId: t.id, exercises: t.exercises.map((x) => freshExercise(x.name, x.sets)) });
};
actions.repeatWorkout = (el) => {
  const w = data.workouts.find((x) => x.id === el.dataset.id);
  startSession({
    name: w.name,
    type: w.type,
    muscles: w.muscles,
    exercises: w.exercises.map((x) => ({ name: x.name, sets: (setsOf(x).length ? setsOf(x) : [blankSet()]).map((s) => ({ kg: s.kg || "", reps: s.reps || "", done: false })) })),
  });
};

// ---- live session ----
let restTimer = null;
function openSession() {
  writeStore("gymtrack-session-open", "1");
  $("session").hidden = false;
  document.body.classList.add("logging");
  renderSession();
  clearInterval(restTimer);
  restTimer = setInterval(tickRest, 250);
}
function closeSession() {
  writeStore("gymtrack-session-open", null);
  $("session").hidden = true;
  document.body.classList.remove("logging");
  clearInterval(restTimer);
  render();
}
actions.resume = openSession;
actions.minimize = closeSession;

function tickRest() {
  const el = $("restText");
  if (!el) return; // editing an old workout has no timer
  if (!session?.restEnd) return (el.textContent = "Rest");
  const left = Math.ceil((session.restEnd - Date.now()) / 1000);
  if (left > 0) return (el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`);
  el.textContent = "Go!";
  session.restEnd = 0;
  saveSession();
  navigator.vibrate?.(300);
}
const startRest = (seconds) => {
  session.restEnd = seconds ? Date.now() + seconds * 1000 : 0;
  saveSession();
  tickRest();
};
actions.rest = (el) => startRest(Number(el.dataset.s));

function renderSession() {
  const s = session;
  const exercise = (x, i) => {
    const prev = previousSets(x.name, s.editingId ? s : null);
    return `<section class="card exercise"><div class="card-head"><h2>${esc(x.name)}</h2><button class="icon-btn" data-act="removeExercise" data-i="${i}" aria-label="Remove ${esc(x.name)}">${icon("x")}</button></div>
      <p class="hint">${prev.length ? "Last: " + esc(prev.map(setText).join(", ")) : "No earlier result."} <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.name + " proper form")}" target="_blank" rel="noopener">Form videos</a></p>
      <div class="set-row head"><span>Set</span><span>kg</span><span>Reps</span><span>Done</span></div>
      ${x.sets
        .map(
          (set, j) =>
            `<div class="set-row ${set.done ? "done" : ""}"><span>${j + 1}</span><input inputmode="decimal" value="${esc(set.kg)}" placeholder="${esc(prev[j]?.kg || "")}" data-input="setValue" data-i="${i}" data-j="${j}" data-k="kg" aria-label="${esc(x.name)} set ${j + 1} kg"><input inputmode="numeric" value="${esc(set.reps)}" placeholder="${esc(prev[j]?.reps || "")}" data-input="setValue" data-i="${i}" data-j="${j}" data-k="reps" aria-label="${esc(x.name)} set ${j + 1} reps"><button class="tick" data-act="doneSet" data-i="${i}" data-j="${j}" aria-pressed="${set.done}" aria-label="Set ${j + 1} complete">${icon("check")}</button></div>`,
        )
        .join("")}
      <div class="pair"><button class="btn" data-act="addSet" data-i="${i}">${icon("plus")}Add set</button><button class="btn" data-act="removeSet" data-i="${i}" ${x.sets.length ? "" : "disabled"}>Remove set</button></div></section>`;
  };
  $("session").innerHTML = `<div class="session-inner">
    <div class="session-head"><button class="icon-btn" data-act="${s.editingId ? "discard" : "minimize"}" aria-label="${s.editingId ? "Cancel editing" : "Minimize"}">${icon("chevron-left")}</button><input class="title" value="${esc(s.name)}" maxlength="48" data-input="sessionField" data-k="name" aria-label="Workout name"><button class="btn primary" data-act="finish">${s.editingId ? "Save" : "Finish"}</button></div>
    ${s.editingId ? `<label>Date<input type="date" value="${esc(s.date)}" max="${todayKey()}" data-change="sessionField" data-k="date"></label><label>Minutes<input inputmode="numeric" value="${esc(s.duration || "")}" data-input="sessionField" data-k="duration"></label>` : `<div class="rest">${icon("timer")}<b id="restText">Rest</b>${[60, 90, 180].map((n) => `<button class="btn" data-act="rest" data-s="${n}">${n / 60 === 1.5 ? "1:30" : n / 60 + ":00"}</button>`).join("")}</div>`}
    ${s.exercises.map(exercise).join("") || empty("No exercises yet", "Add your first one below.")}
    <button class="btn primary" data-act="addExercise">${icon("plus")}Add exercise</button>
    <label>Notes<textarea rows="3" maxlength="240" data-input="sessionField" data-k="note">${esc(s.note)}</textarea></label>
    ${s.editingId ? "" : `<button class="btn danger" data-act="discard">Discard workout</button>`}</div>`;
  tickRest();
}
const toNumber = (v) => {
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
changes.setValue = (el) => {
  session.exercises[el.dataset.i].sets[el.dataset.j][el.dataset.k] = el.value;
  saveSession();
};
changes.sessionField = (el) => {
  session[el.dataset.k] = el.value;
  saveSession();
};
actions.doneSet = (el) => {
  const x = session.exercises[el.dataset.i],
    set = x.sets[el.dataset.j];
  if (!set.done) {
    // One tap: empty fields take the greyed-in values from last time.
    const prev = previousSets(x.name, session.editingId ? session : null)[el.dataset.j];
    set.kg ||= prev?.kg || "";
    set.reps ||= prev?.reps || "";
    if (!toNumber(set.reps)) return toast("Enter the reps first.");
    if (!session.editingId) startRest(restSeconds());
  }
  set.done = !set.done;
  saveSession();
  renderSession();
};
actions.addSet = (el) => {
  const sets = session.exercises[el.dataset.i].sets;
  sets.push(sets.length ? { ...sets.at(-1), done: false } : blankSet());
  saveSession();
  renderSession();
};
actions.removeSet = (el) => {
  const sets = session.exercises[el.dataset.i].sets;
  if (sets.at(-1)?.done && !confirm("Remove a completed set?")) return;
  sets.pop();
  saveSession();
  renderSession();
};
actions.removeExercise = (el) => {
  const x = session.exercises[el.dataset.i];
  if (x.sets.some((s) => s.done) && !confirm(`Remove ${x.name} and its sets?`)) return;
  session.exercises.splice(el.dataset.i, 1);
  saveSession();
  renderSession();
};
actions.discard = () => {
  if (!confirm(session.editingId ? "Leave without saving your changes?" : "Discard this workout? It cannot be recovered.")) return;
  session = null;
  saveSession();
  closeSession();
};

// ---- exercise picker (used by the session and the template editor) ----
let onPick = null;
const pickerList = (query = "") => {
  const q = norm(query);
  const hits = allExercises().filter((x) => norm(x.name).includes(q) || norm(x.muscle).includes(q));
  return (
    (q && !hits.some((x) => norm(x.name) === q) ? `<button class="line tap" data-act="customExercise">${icon("plus")}<span class="row-main"><b>Add "${esc(query.trim())}"</b><small>Custom exercise</small></span></button>` : "") +
    hits.map((x) => `<button class="line tap" data-act="pickExercise" data-name="${esc(x.name)}"><span class="row-main"><b>${esc(x.name)}</b><small>${esc(x.muscle || "Custom")}</small></span></button>`).join("")
  );
};
function openPicker(done) {
  onPick = done;
  openSheet(
    "Add exercise",
    `<label>Search by name or muscle<input id="exerciseSearch" type="search" data-input="searchExercise" autocomplete="off" maxlength="40"></label>
    <label>Muscle for a new custom exercise<select id="customMuscle"><option value="">Not set</option>${MUSCLES.map((m) => `<option>${m}</option>`).join("")}</select></label>
    <div id="pickerList">${pickerList()}</div>`,
  );
}
changes.searchExercise = (el) => ($("pickerList").innerHTML = pickerList(el.value));
actions.pickExercise = (el) => onPick(el.dataset.name);
actions.customExercise = () => {
  const name = $("exerciseSearch").value.trim().slice(0, 40);
  data.custom.push({ name, muscle: $("customMuscle").value });
  save();
  onPick(name);
};
actions.addExercise = () =>
  openPicker((name) => {
    session.exercises.push(freshExercise(name));
    saveSession();
    closeSheet();
    renderSession();
  });

// ---- finish and review ----
function builtWorkout() {
  const exercises = session.exercises
    .map((x) => ({ ...x, sets: x.sets.filter((s) => s.done).map((s) => ({ kg: toNumber(s.kg), reps: Math.round(toNumber(s.reps)), done: true })) }))
    .filter((x) => x.sets.length);
  const known = exercises.map((x) => muscleOf(x.name)).filter(Boolean);
  const old = data.workouts.find((w) => w.id === session.editingId);
  return {
    ...old,
    id: session.editingId || uid(),
    templateId: session.templateId,
    name: session.name.trim() || "Workout",
    type: session.type,
    muscles: [...new Set(known.length ? known : session.muscles.length ? session.muscles : TYPE_MUSCLES[session.type] || [])],
    exercises,
    duration: session.editingId ? Math.round(toNumber(session.duration)) : Math.max(1, Math.round((Date.now() - session.startedAt) / 60000)),
    note: session.note.trim(),
    date: session.date || todayKey(),
    createdAt: old?.createdAt || Date.now(),
  };
}
actions.finish = () => {
  const w = builtWorkout();
  if (!w.exercises.length && !["Cardio", "Other"].includes(w.type) && !w.note) return toast("Mark at least one set complete, or add a note.");
  const records = recordsIn(w);
  const open = session.exercises.reduce((n, x) => n + x.sets.filter((s) => !s.done).length, 0);
  openSheet(
    session.editingId ? "Save changes" : "Finish workout",
    `<div class="stats"><div><strong>${w.duration || "–"}</strong><small>minutes</small></div><div><strong>${setCount(w)}</strong><small>sets</small></div><div><strong>${volumeOf(w).toLocaleString("en")}</strong><small>kg volume</small></div></div>
    ${w.exercises.map((x) => `<div class="line"><span class="row-main"><b>${esc(x.name)}</b><small>${esc(x.sets.map(setText).join(", "))}</small></span></div>`).join("")}
    ${records.length ? `<div class="record">${icon("trophy")}<div><b>New record</b>${records.map((r) => `<small>${esc(r)}</small>`).join("")}</div></div>` : ""}
    ${open ? `<p class="hint">${plural(open, "unchecked set")} will not be saved.</p>` : ""}
    <button class="btn primary" data-act="saveWorkout">Save workout</button>`,
  );
};
actions.saveWorkout = () => {
  const w = builtWorkout();
  const before = data.workouts;
  data.workouts = [...before.filter((x) => x.id !== w.id), w];
  if (!save()) {
    // Keep the session so nothing is lost.
    data.workouts = before;
    closeSheet();
    return toast("Not saved. Your workout is still here.");
  }
  session = null;
  saveSession();
  closeSheet();
  closeSession();
  toast("Workout saved.");
};

// ---- history detail ----
actions.viewWorkout = (el) => {
  const w = data.workouts.find((x) => x.id === el.dataset.id);
  const records = recordsIn(w);
  const id = esc(w.id);
  openSheet(
    w.name,
    `<p class="hint">${[longDate(w.date), w.type, w.duration ? w.duration + " min" : "", volumeOf(w) ? volumeOf(w).toLocaleString("en") + " kg volume" : ""].filter(Boolean).map(esc).join(", ")}</p>
    ${w.exercises.map((x) => `<div class="line"><span class="row-main"><b>${esc(x.name)}</b><small>${esc(setsOf(x).map(setText).join(", "))}</small></span></div>`).join("")}
    ${w.note ? `<p>${esc(w.note)}</p>` : ""}
    ${records.length ? `<div class="record">${icon("trophy")}<div>${records.map((r) => `<small>${esc(r)}</small>`).join("")}</div></div>` : ""}
    <button class="btn primary" data-act="repeatWorkout" data-id="${id}">${icon("repeat")}Do it again</button>
    <div class="pair"><button class="btn" data-act="editWorkout" data-id="${id}">${icon("pencil")}Edit</button><button class="btn" data-act="templateFrom" data-id="${id}">Save as template</button></div>
    <button class="btn danger" data-act="deleteWorkout" data-id="${id}">${icon("trash-2")}Delete</button>`,
  );
};
actions.editWorkout = (el) => {
  const w = data.workouts.find((x) => x.id === el.dataset.id);
  startSession({
    editingId: w.id,
    templateId: w.templateId,
    createdAt: w.createdAt,
    name: w.name,
    type: w.type,
    date: w.date,
    duration: w.duration || "",
    note: w.note || "",
    muscles: w.muscles,
    exercises: w.exercises.map((x) => ({ ...x, sets: setsOf(x).map((s) => ({ kg: s.kg || "", reps: s.reps || "", done: s.done !== false })) })),
  });
};
actions.deleteWorkout = (el) => {
  if (!confirm("Delete this workout? It cannot be recovered.")) return;
  data.workouts = data.workouts.filter((w) => w.id !== el.dataset.id);
  save();
  closeSheet();
  render();
};

// ---- templates ----
let draft = null;
function templateSheet() {
  openSheet(
    draft.id ? "Edit template" : "New template",
    `<form data-form="template">
    <label>Name<input name="name" maxlength="48" required value="${esc(draft.name)}" data-input="draftName" placeholder="e.g. Push A"></label>
    <label>Type<select name="type" data-change="draftType">${TYPES.map((t) => `<option ${draft.type === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    ${dayPicker(draft.days)}
    ${draft.exercises.map((x, i) => `<div class="line"><span class="row-main"><b>${esc(x.name)}</b></span><input class="small" inputmode="numeric" value="${esc(x.sets)}" data-input="draftSets" data-i="${i}" aria-label="Sets of ${esc(x.name)}"><span>sets</span><button type="button" class="icon-btn" data-act="draftRemove" data-i="${i}" aria-label="Remove ${esc(x.name)}">${icon("x")}</button></div>`).join("")}
    <button type="button" class="btn" data-act="draftAdd">${icon("plus")}Add exercise</button>
    <button class="btn primary" type="submit">Save template</button>
    ${draft.id ? `<button type="button" class="btn danger" data-act="deleteTemplate">Delete template</button>` : ""}</form>`,
  );
}
const keepDraftDays = () => (draft.days = pickedDays($("sheetBody")));
actions.editTemplate = (el) => {
  const t = data.templates.find((x) => x.id === el.dataset.id);
  draft = t ? structuredClone(t) : { name: "", type: "Push", days: [], exercises: [] };
  templateSheet();
};
actions.templateFrom = (el) => {
  const w = data.workouts.find((x) => x.id === el.dataset.id);
  draft = { name: w.name, type: w.type, days: [], exercises: w.exercises.map((x) => ({ name: x.name, sets: setsOf(x).length || 3 })) };
  templateSheet();
};
changes.draftName = (el) => (draft.name = el.value);
changes.draftType = (el) => (draft.type = el.value);
changes.draftSets = (el) => (draft.exercises[el.dataset.i].sets = el.value);
actions.draftRemove = (el) => {
  keepDraftDays();
  draft.exercises.splice(el.dataset.i, 1);
  templateSheet();
};
actions.draftAdd = () => {
  keepDraftDays();
  openPicker((name) => {
    draft.exercises.push({ name, sets: 3 });
    templateSheet();
  });
};
forms.template = () => {
  keepDraftDays();
  if (!draft.name.trim()) return toast("Give the template a name.");
  const t = { ...draft, id: draft.id || uid(), name: draft.name.trim(), exercises: draft.exercises.map((x) => ({ name: x.name, sets: Math.min(20, Math.max(1, Math.round(toNumber(x.sets)) || 1)) })) };
  const i = data.templates.findIndex((x) => x.id === t.id);
  if (i < 0) data.templates.push(t);
  else data.templates[i] = t;
  save();
  closeSheet();
  render();
  toast("Template saved.");
};
actions.deleteTemplate = () => {
  if (!confirm("Delete this template? Logged workouts stay.")) return;
  data.templates = data.templates.filter((t) => t.id !== draft.id);
  save();
  closeSheet();
  render();
};
