// Analytics for a chosen period, muscle map, records and the muscle journal.
const RANGES = { 7: "7 days", 30: "30 days", 90: "90 days", 365: "1 year" };
let range = 30,
  chartExercise = "",
  pickedMuscle = "";

// Splits the period into at most 13 bars.
function buckets(days) {
  const size = days === 7 ? 1 : days === 30 ? 5 : days === 90 ? 7 : 30;
  const out = [];
  for (let end = todayKey(), left = days; left > 0; left -= size) {
    const from = addDays(end, 1 - Math.min(size, left));
    out.unshift({ from, to: end });
    end = addDays(from, -1);
  }
  return out;
}
function barChart(items, unit) {
  const max = Math.max(1, ...items.map((i) => i.value || 0));
  return `<div class="bars" role="img" aria-label="${esc(items.map((i) => `${i.label}: ${i.value ?? "no data"} ${unit}`).join("; "))}">${items.map((i) => `<div><i style="height:${i.value ? Math.max(3, (i.value / max) * 100) : 0}%"></i></div>`).join("")}</div>
    <div class="axis"><span>${esc(items[0].label)}</span><span>max ${max.toLocaleString("en")} ${unit}</span><span>${esc(items.at(-1).label)}</span></div>`;
}
const section = (title, help, body) => `<section class="card"><h2>${title}</h2><p class="hint">${help}</p>${body}</section>`;

// Which muscles a workout hit: from its exercises, else the muscles saved with it.
function musclesOf(w) {
  const known = w.exercises.filter((x) => doneSets(x).length).map((x) => muscleOf(x.name)).filter(Boolean);
  return [...new Set(known.length ? known : w.muscles)];
}

renderers.progress = () => {
  const from = addDays(todayKey(), 1 - range),
    workouts = workoutsBetween(from, todayKey()),
    parts = buckets(range),
    habits = completion(from, todayKey()),
    volume = workouts.reduce((n, w) => n + volumeOf(w), 0);
  const series = (fn) => parts.map((p) => ({ label: shortDate(p.from), value: fn(p) }));

  const names = [...new Map(workoutsByDate().flatMap((w) => w.exercises.map((x) => [norm(x.name), x.name]))).values()].sort((a, b) => a.localeCompare(b));
  if (!names.includes(chartExercise)) chartExercise = names[0] || "";
  const sessions = workouts
    .map((w) => ({ w, sets: w.exercises.filter((x) => norm(x.name) === norm(chartExercise)).flatMap(doneSets) }))
    .filter((s) => s.sets.length)
    .sort((a, b) => a.w.date.localeCompare(b.w.date));
  const weighted = sessions.some((s) => bestOf(s.sets).kg);

  const records = names
    .map((name) => {
      const all = workoutsByDate().flatMap((w) => w.exercises.filter((x) => norm(x.name) === norm(name)).flatMap((x) => doneSets(x).map((s) => ({ ...s, date: w.date }))));
      if (!all.length) return "";
      const top = all.reduce((a, b) => ((b.kg || 0) > (a.kg || 0) || ((b.kg || 0) === (a.kg || 0) && (b.reps || 0) > (a.reps || 0)) ? b : a));
      const max = Math.max(0, ...all.map(oneRepMax));
      return `<div class="line"><span class="row-main"><b>${esc(name)}</b><small>${shortDate(top.date)}</small></span><span class="right">${esc(setText(top))}${max ? `<small>est. 1RM ${max} kg</small>` : ""}</span></div>`;
    })
    .join("");

  const hits = {};
  workouts.forEach((w) => musclesOf(w).forEach((m) => (hits[m] = (hits[m] || 0) + 1)));
  const top = Math.max(1, ...Object.values(hits));
  const muscleRows = workouts
    .filter((w) => musclesOf(w).includes(pickedMuscle))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8)
    .map((w) => `<div class="line"><span class="row-main"><b>${esc(w.name)}, ${shortDate(w.date)}</b><small>${esc(w.exercises.filter((x) => muscleOf(x.name) === pickedMuscle).map((x) => `${x.name} (${plural(doneSets(x).length, "set")})`).join(", ") || "Marked on the workout")}</small></span></div>`)
    .join("");

  $("progressPage").innerHTML = `
    <div class="page-head"><h1>Progress</h1></div>
    <div class="segments" role="group" aria-label="Period">${Object.entries(RANGES).map(([d, label]) => `<button data-act="range" data-d="${d}" aria-pressed="${range === Number(d)}">${label}</button>`).join("")}</div>
    <div class="stats card"><div><strong>${workouts.length}</strong><small>workouts</small></div><div><strong>${habits.rate === null ? "–" : habits.rate + "%"}</strong><small>habit rate</small></div><div><strong>${volume.toLocaleString("en")}</strong><small>kg volume</small></div></div>
    ${section("Workout frequency", "Workouts saved in each part of the period.", workouts.length ? barChart(series((p) => workoutsBetween(p.from, p.to).length), "workouts") : empty("No workouts in this period", "Finish a workout to see it here."))}
    ${section("Habit completion", "Done as a share of scheduled habit days. Rest days and archived habits are left out.", habits.due ? barChart(series((p) => completion(p.from, p.to).rate), "%") : empty("No scheduled habits", "Add a habit to track completion."))}
    ${section("Training volume", "Weight × reps, added over completed sets. Bodyweight sets count as 0.", volume ? barChart(series((p) => workoutsBetween(p.from, p.to).reduce((n, w) => n + volumeOf(w), 0)), "kg") : empty("No weighted sets", "Log sets with a weight to see volume."))}
    ${section(
      "Exercise history",
      weighted ? "Heaviest weight in each session." : "Most reps in each session.",
      names.length
        ? `<select data-change="chartExercise" aria-label="Exercise">${names.map((n) => `<option ${n === chartExercise ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` +
            (sessions.length
              ? barChart(sessions.slice(-13).map((s) => ({ label: shortDate(s.w.date), value: weighted ? bestOf(s.sets).kg : bestOf(s.sets).reps })), weighted ? "kg" : "reps") +
                sessions.slice(-8).reverse().map((s) => `<div class="line"><span>${shortDate(s.w.date)}</span><span class="right">${esc(s.sets.map(setText).join(", "))}</span></div>`).join("")
              : empty("Nothing in this period", "Pick a longer period."))
        : empty("No exercises yet", "Logged exercises appear here."),
    )}
    ${section(
      "Muscle map",
      "Workouts that hit each muscle in this period. Brighter means more. Tap a muscle.",
      `<div id="bodyMap">${bodySVG((m) => (hits[m] ? Math.ceil((hits[m] / top) * 3) : 0))}</div>
       <div class="chips">${MUSCLES.map((m) => `<button class="chip" data-act="muscle" data-m="${m}" aria-pressed="${m === pickedMuscle}">${m}${hits[m] ? " " + hits[m] : ""}</button>`).join("")}</div>
       ${pickedMuscle ? `<h3>${pickedMuscle}</h3>${muscleRows || empty("Not trained in this period", "No logged exercise for this muscle.")}` : ""}`,
    )}
    ${section("Personal records", "All time: heaviest set per exercise. Est. 1RM uses the Epley formula for 2 to 12 reps.", records || empty("No records yet", "Log completed sets to get records."))}
    <section class="card"><div class="card-head"><h2>Muscle journal</h2><button class="btn" data-act="newNote">${icon("plus")}Add</button></div>
      ${
        [...data.muscleLogs]
          .sort((a, b) => b.createdAt - a.createdAt)
          .map((x) => `<div class="line"><span class="row-main"><b>${esc(x.group)}, ${esc(x.metric)}${x.value ? ": " + esc(x.value) + (x.metric === "Measurement" ? " cm" : " kg") : ""}</b><small>${esc(x.date ? shortDate(x.date) : "")} ${esc(x.note)}</small></span><button class="icon-btn" data-act="deleteNote" data-id="${esc(x.id)}" aria-label="Delete entry">${icon("trash-2")}</button></div>`)
          .join("") || empty("No entries", "Keep measurements, strength notes or progress notes here.")
      }</section>`;
};
actions.range = (el) => {
  range = Number(el.dataset.d);
  render();
};
changes.chartExercise = (el) => {
  chartExercise = el.value;
  render();
};
const pickMuscle = (m) => {
  pickedMuscle = m;
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
};
actions.muscle = (el) => pickMuscle(el.dataset.m);
actions.newNote = () =>
  openSheet(
    "Muscle journal",
    `<form data-form="note"><label>Muscle<select name="group">${MUSCLES.map((m) => `<option>${m}</option>`).join("")}</select></label>
    <label>Tracking<select name="metric"><option value="Strength">Strength (kg)</option><option value="Measurement">Measurement (cm)</option><option value="Note">Note</option></select></label>
    <label>Value<input name="value" inputmode="decimal"></label><label>Notes<textarea name="note" rows="3" maxlength="240"></textarea></label>
    <button class="btn primary" type="submit">Save</button></form>`,
  );
forms.note = (form) => {
  const value = toNumber(form.elements.value.value),
    note = form.elements.note.value.trim();
  if (!value && !note) return toast("Add a value or a note first.");
  data.muscleLogs.push({ id: uid(), group: form.elements.group.value, metric: form.elements.metric.value, value: value ? String(value) : "", note, date: todayKey(), createdAt: Date.now() });
  save();
  closeSheet();
  render();
};
actions.deleteNote = (el) => {
  if (!confirm("Delete this journal entry?")) return;
  data.muscleLogs = data.muscleLogs.filter((x) => x.id !== el.dataset.id);
  save();
  render();
};
document.addEventListener("click", (e) => {
  const title = e.target.closest?.("#bodyMap .muscle")?.querySelector("title");
  if (title) pickMuscle(title.textContent);
});
