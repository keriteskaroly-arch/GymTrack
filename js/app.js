const STORAGE_KEY = "gymtrack-data-v1";
const todayKey = () => new Date().toLocaleDateString("en-CA");
const dateOffset = (days) => { const d = new Date(); d.setDate(d.getDate()+days); return d.toLocaleDateString("en-CA"); };
const defaultData = () => ({
  habits:[
    {id:"h1",name:"Complete today's workout",category:"Training",target:"Follow your training plan",logs:[]},
    {id:"h2",name:"Hit my protein goal",category:"Nutrition",target:"Include protein in every main meal",logs:[]},
    {id:"h3",name:"Drink enough water",category:"Recovery",target:"Stay hydrated throughout the day",logs:[]},
    {id:"h4",name:"Get quality sleep",category:"Recovery",target:"Keep a consistent sleep routine",logs:[]},
    {id:"h5",name:"Stretch & mobility",category:"Recovery",target:"10 minutes",logs:[]}
  ],workouts:[]
});
function loadData(){try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return defaultData();const parsed=JSON.parse(raw);return {habits:Array.isArray(parsed.habits)?parsed.habits:defaultData().habits,workouts:Array.isArray(parsed.workouts)?parsed.workouts:[]};}catch{return defaultData();}}
let data=loadData();
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));}catch{toast("Storage is full — export your data soon.");}}
const $=(id)=>document.getElementById(id);
const escapeHTML=(s)=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2100);}
function isDone(h,day=todayKey()){return h.logs.includes(day);}
function doneToday(){return data.habits.filter(h=>isDone(h)).length;}
function streak(){let n=0;for(let i=0;i<366;i++){const day=dateOffset(-i);if(data.habits.some(h=>h.logs.includes(day)))n++;else if(i>0)break;}return n;}
function weekDays(){const now=new Date();const day=(now.getDay()+6)%7;const monday=new Date(now);monday.setDate(now.getDate()-day);return Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return d.toLocaleDateString("en-CA");});}
function workoutsThisWeek(){const days=weekDays();return data.workouts.filter(w=>days.includes(w.date));}
function renderHabits(){const row=(h)=>`<div class="habit-row ${isDone(h)?"done":""}"><button class="check-button" data-toggle="${h.id}" aria-label="${isDone(h)?"Mark incomplete":"Mark complete"}">${isDone(h)?"✓":""}</button><div class="habit-info"><div class="habit-name">${escapeHTML(h.name)}</div><div class="habit-meta">${escapeHTML(h.target||h.category)}</div></div><span class="habit-tag">${escapeHTML(h.category.toUpperCase())}</span></div>`;
$("homeHabits").innerHTML=data.habits.length?data.habits.slice(0,4).map(row).join(""):`<div class="empty-state"><strong>No habits yet</strong>Add a habit to start building your routine.</div>`;
$("allHabits").innerHTML=data.habits.length?data.habits.map(h=>`<div class="habit-row ${isDone(h)?"done":""}"><button class="check-button" data-toggle="${h.id}" aria-label="Toggle habit">${isDone(h)?"✓":""}</button><div class="habit-info"><div class="habit-name">${escapeHTML(h.name)}</div><div class="habit-meta">${escapeHTML(h.target||h.category)} · ${h.logs.length} completions</div></div><span class="habit-tag">${escapeHTML(h.category.toUpperCase())}</span><button class="delete-habit" data-delete="${h.id}" aria-label="Delete habit">×</button></div>`).join(""):`<div class="empty-state"><strong>Your routine starts here</strong>Add your first habit above.</div>`;
const total=data.habits.length,done=doneToday(),pct=total?Math.round(done/total*100):0;
$("dailyPercent").innerHTML=pct+'% <span class="muted">complete</span>';$("ringPercent").textContent=pct+"%";$("dailyBar").style.width=pct+"%";$("progressRing").style.background=`conic-gradient(var(--lime) ${pct*3.6}deg,#3a4033 0deg)`;$("completedCount").textContent=`${done} of ${total} habits completed`;$("habitDone").textContent=`${done}/${total}`;$("streakCount").textContent=streak();$("habitStreak").textContent=streak()+" 🔥";
}
function renderWorkouts(){const ws=workoutsThisWeek();$("workoutWeekCount").textContent=ws.length;$("workoutTotal").textContent=data.workouts.length;$("progressWorkouts").textContent=ws.length;
$("workoutList").innerHTML=data.workouts.length?[...data.workouts].sort((a,b)=>b.createdAt-a.createdAt).map(w=>`<div class="workout-row"><div class="workout-symbol">✳</div><div class="workout-main"><div class="workout-title">${escapeHTML(w.name)}</div><div class="workout-sub">${escapeHTML(w.type)} · ${w.duration? w.duration+" min · ":""}${escapeHTML(w.note||"Workout logged")}</div></div><div class="workout-date">${new Date(w.date+"T12:00:00").toLocaleDateString("en",{month:"short",day:"numeric"})}</div></div>`).join(""):`<div class="empty-state"><strong>No workouts logged yet</strong>Your sessions will show up here. Start with your next workout.</div>`;
const days=weekDays(),labels=["M","T","W","T","F","S","S"];$("weekSummary").innerHTML=`<div class="week-mini">${days.map((d,i)=>{const hit=data.workouts.some(w=>w.date===d);return `<div class="week-mini-day"><span>${labels[i]}</span><span class="week-dot ${hit?"hit":""}">${hit?"✓":"·"}</span></div>`;}).join("")}</div>`;
}
function renderProgress(){const days=weekDays(),counts=days.map(d=>data.habits.reduce((sum,h)=>sum+(h.logs.includes(d)?1:0),0)),max=Math.max(1,...counts);$("weeklyHabitCount").textContent=counts.reduce((a,b)=>a+b,0);$("weekBars").innerHTML=counts.map(n=>`<div class="bar-column"><i style="height:${Math.max(4,n/max*100)}%"></i></div>`).join("");const possible=data.habits.length*7,rate=possible?Math.round(counts.reduce((a,b)=>a+b,0)/possible*100):0;$("habitRate").textContent=rate+"%";
$("activityList").innerHTML=days.map((d,i)=>`<div class="activity-row"><strong>${new Date(d+"T12:00:00").toLocaleDateString("en",{weekday:"long",month:"short",day:"numeric"})}</strong><span>${counts[i]} habit checks · ${data.workouts.filter(w=>w.date===d).length} workouts</span></div>`).reverse().join("");
}
/* ---------- Muscle map ---------- */
const MUSCLES = [
  ["chest", "Chest"], ["shoulders", "Shoulders"], ["biceps", "Biceps"], ["triceps", "Triceps"],
  ["forearms", "Forearms"], ["abs", "Abs"], ["obliques", "Obliques"], ["traps", "Traps"],
  ["lats", "Lats"], ["lowerback", "Lower back"], ["glutes", "Glutes"], ["quads", "Quads"],
  ["adductors", "Adductors"], ["hamstrings", "Hamstrings"], ["calves", "Calves"]
];
const LEGS = ["quads", "hamstrings", "glutes", "adductors", "calves"];
const UPPER = ["chest", "shoulders", "biceps", "triceps", "traps", "lats"];
const TYPE_MUSCLES = {
  "Push": ["chest", "shoulders", "triceps"],
  "Pull": ["lats", "traps", "biceps", "forearms", "lowerback"],
  "Legs": LEGS,
  "Upper body": [...UPPER, "forearms"],
  "Lower body": [...LEGS, "lowerback"],
  "Full body": MUSCLES.map(m => m[0]),
  "Cardio": [],
  "Other": []
};
const LEGACY_MUSCLES = { back: ["traps", "lats", "lowerback"] };
const LEVEL_NAMES = ["Rested", "Waking up", "Building", "Strong", "Peak"];
const LEVEL_STEPS = [1, 2, 4, 7]; // sessions in 30 days needed for level 1..4
const muscleName = (id) => (MUSCLES.find(m => m[0] === id) || [id, id])[1];
const musclesOf = (w) => {
  const raw = Array.isArray(w.muscles) ? w.muscles : (TYPE_MUSCLES[w.type] || []);
  return [...new Set(raw.flatMap(id => LEGACY_MUSCLES[id] || [id]))];
};
const levelOf = (n) => LEVEL_STEPS.filter(step => n >= step).length;
function muscleStats() {
  const cutoff = dateOffset(-29), stats = {};
  MUSCLES.forEach(([id]) => { stats[id] = { count: 0, last: null }; });
  data.workouts.filter(w => w.date >= cutoff).forEach(w => musclesOf(w).forEach(id => {
    const s = stats[id]; if (!s) return;
    s.count++; if (!s.last || w.date > s.last) s.last = w.date;
  }));
  return stats;
}
function lastText(day) {
  if (!day) return "";
  const n = Math.round((new Date(todayKey() + "T12:00:00") - new Date(day + "T12:00:00")) / 864e5);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : n + " days ago";
}

/* Anatomy artwork (own drawing). Left half only, x = 0..130, mirrored for the right half. */
const MIRROR = "matrix(-1 0 0 1 260 0)";
const BODY_PARTS = [
  ["path", "M130 16 C143 16 150 27 149 41 C148 54 141 64 130 67Z"],                                  // head
  ["ellipse", 'cx="150" cy="42" rx="3.5" ry="6"'],                                                    // ear
  ["path", "M120 62 L119 82 C121 86 126 88 130 88 L130 62Z"],                                         // neck
  ["path", "M119 82 C110 85 102 87 96 90 C88 94 88 104 90 116 C92 132 94 148 96 164 C99 184 102 202 101 216 C99 232 90 242 89 258 C89 266 92 272 98 276 L130 284Z"], // torso
  ["path", "M92 100 C80 98 70 104 66 116 C62 134 60 164 57 192 L79 194 C82 176 88 150 93 132Z"],      // upper arm
  ["path", "M57 190 C53 212 46 244 42 272 L58 276 C62 254 72 222 80 192Z"],                           // forearm
  ["path", "M42 270 C38 284 34 298 35 312 C37 320 46 320 50 312 C54 302 58 288 59 275Z"],             // hand
  ["path", "M89 254 C84 276 84 306 88 336 C91 360 95 380 98 398 L122 398 C122 376 121 350 124 322 C126 304 128 292 130 284 L130 250Z"], // thigh
  ["path", "M98 396 C94 412 92 432 94 450 C96 468 102 486 104 512 L118 512 C119 490 121 472 122 452 C123 430 123 412 122 396Z"]          // shin
];
const FOOT = {
  front: ["path", "M104 510 L118 510 C119 524 120 534 120 542 C116 550 100 552 94 546 C92 540 98 526 104 510Z"],
  back: ["path", "M104 510 L118 510 C119 524 120 536 118 544 C114 550 106 550 102 544 C100 534 102 520 104 510Z"]
};
const DETAILS = {
  front: ["M121 91 C112 88 104 89 98 93", "M120 63 C122 70 123 76 124 82"],
  back: ["M130 90 L130 282", "M124 100 C118 98 110 100 104 104"]
};
const JOINTS = {
  front: [["ellipse", 'cx="110" cy="402" rx="11" ry="9"'], ["ellipse", 'cx="67" cy="192" rx="10" ry="6"']],
  back: [["ellipse", 'cx="108" cy="402" rx="11" ry="8"'], ["ellipse", 'cx="67" cy="193" rx="10" ry="6"']]
};
const DELTOID = "M98 90 C86 88 74 92 70 104 C66 116 68 128 74 138 C80 130 86 122 92 112 C96 104 98 96 98 90Z";
const FOREARM_M = "M70 194 C62 204 54 224 50 250 C49 260 48 268 48 272 C54 270 58 262 60 252 C64 236 70 214 76 196Z";
const MUSCLE_SHAPES = {
  front: [
    ["adductors", "path", 'd="M128 286 C122 298 118 322 115 350 C113 364 113 376 115 388 C120 382 124 368 126 350 C128 332 129 306 128 286Z"'],
    ["quads", "path", 'd="M108 262 C96 272 89 296 89 326 C89 352 93 374 99 392 C107 398 116 396 120 392 C120 374 118 352 118 326 C118 298 116 276 108 262Z"'],
    ["calves", "path", 'd="M100 410 C95 424 94 444 97 462 C99 474 103 484 106 492 C110 482 112 468 112 452 C112 436 110 420 106 408Z"'],
    ["obliques", "path", 'd="M118 156 C112 154 104 150 98 148 C98 166 100 188 103 206 C105 220 109 230 114 232 C117 214 119 186 118 156Z"'],
    ["abs", "rect", 'x="119.5" y="154" width="10" height="15" rx="4"'],
    ["abs", "rect", 'x="119.5" y="172" width="10" height="15" rx="4"'],
    ["abs", "rect", 'x="119.5" y="190" width="10" height="15" rx="4"'],
    ["abs", "rect", 'x="121" y="208" width="8.5" height="15" rx="4"'],
    ["forearms", "path", `d="${FOREARM_M}"`],
    ["biceps", "path", 'd="M83 128 C75 128 67 142 66 158 C65 172 67 184 71 190 C76 184 80 172 82 158 C84 146 87 136 83 128Z"'],
    ["chest", "path", 'd="M130 99 C120 94 108 94 99 99 C93 108 92 122 95 132 C102 146 116 152 130 150Z"'],
    ["shoulders", "path", `d="${DELTOID}"`]
  ],
  back: [
    ["hamstrings", "path", 'd="M124 290 C114 288 100 292 93 300 C88 318 88 346 94 374 C98 388 104 394 110 394 C116 394 120 392 121 388 C120 360 123 326 124 290Z"'],
    ["calves", "path", 'd="M108 404 C100 412 95 430 95 450 C95 466 100 480 108 492 C114 480 120 468 121 452 C121 432 117 412 108 404Z"'],
    ["glutes", "path", 'd="M130 228 C118 226 104 230 96 242 C90 254 92 270 100 280 C108 288 122 288 130 284Z"'],
    ["forearms", "path", `d="${FOREARM_M}"`],
    ["triceps", "path", 'd="M88 130 C80 126 71 136 67 154 C64 170 65 184 68 192 C74 194 79 192 82 189 C85 176 87 160 89 144Z"'],
    ["lats", "path", 'd="M99 108 C94 124 94 148 98 168 C101 186 106 204 114 218 L122 226 C119 206 119 188 120 172 C122 164 124 158 124 146 C118 140 114 130 110 122 C106 114 102 110 99 108Z"'],
    ["lowerback", "path", 'd="M130 166 L121 170 C119 190 119 210 123 228 L130 232Z"'],
    ["traps", "path", 'd="M121 76 C114 84 106 88 98 90 C100 102 108 118 118 134 C123 144 127 152 130 158 L130 84 C126 84 123 80 121 76Z"'],
    ["shoulders", "path", `d="${DELTOID}"`]
  ]
};
// [muscle, side, label y, target x, target y] (target in left-half artwork coordinates)
const MUSCLE_LABELS = {
  front: [["chest", "L", 116, 104, 118], ["abs", "L", 176, 124, 180], ["obliques", "L", 232, 106, 196], ["adductors", "L", 322, 122, 330],
          ["shoulders", "R", 100, 80, 108], ["biceps", "R", 156, 74, 158], ["forearms", "R", 236, 52, 244], ["quads", "R", 332, 98, 330], ["calves", "R", 452, 101, 450]],
  back: [["traps", "L", 100, 114, 112], ["lats", "L", 164, 102, 150], ["lowerback", "L", 226, 124, 200], ["glutes", "L", 284, 106, 258], ["calves", "L", 452, 104, 450],
         ["shoulders", "R", 100, 80, 108], ["triceps", "R", 160, 72, 160], ["forearms", "R", 236, 52, 244], ["hamstrings", "R", 336, 100, 340]]
};
const FRONT_ONLY = ["chest", "biceps", "abs", "obliques", "quads", "adductors"];
const pair = (tag, attrs, extra = "") => `<${tag} ${attrs} ${extra}/><${tag} ${attrs} ${extra} transform="${MIRROR}"/>`;

function bodySVG(view, stats, fresh, sel) {
  const parts = [...BODY_PARTS, FOOT[view]];
  const shapes = parts.map(([t, a]) => pair(t, t === "path" ? `d="${a}"` : a)).join("");
  const joints = JOINTS[view].map(([t, a]) => pair(t, a)).join("");
  const details = DETAILS[view].map(d => pair("path", `d="${d}"`)).join("");
  const muscles = MUSCLE_SHAPES[view].map(([id, t, a]) => {
    const lv = levelOf(stats[id].count);
    return pair(t, a, `class="m lv${lv}${fresh.has(id) ? " fresh" : ""}${sel === id ? " sel" : ""}" data-m="${id}"`);
  }).join("");
  const labels = MUSCLE_LABELS[view].map(([id, side, ly, tx, ty]) => {
    const lv = levelOf(stats[id].count), left = side === "L";
    const px = (left ? tx : 260 - tx) + 60, x0 = left ? 84 : 296, x1 = left ? 4 : 376, anchor = left ? "start" : "end";
    return `<g class="lb${lv ? " on" : ""}${sel === id ? " sel" : ""}" data-m="${id}"><path class="ld" d="M${x0} ${ly - 4} L${px} ${ty}"/><circle class="ldot" cx="${px}" cy="${ty}" r="2.6"/><text x="${x1}" y="${ly}" text-anchor="${anchor}">${muscleName(id)}</text><text class="lvl" x="${x1}" y="${ly + 13}" text-anchor="${anchor}">Lv ${lv}</text></g>`;
  }).join("");
  return `<svg class="view-${view}" viewBox="0 0 380 560" role="img" aria-label="${view === "front" ? "Front" : "Back"} view of the body, trained muscles highlighted"><g transform="translate(60 0)"><g class="bs">${shapes}</g><g class="bf">${shapes}</g><g class="jt">${joints}</g><g class="dt">${details}</g><g class="mg">${muscles}</g></g>${labels}</svg>`;
}
function infoHTML(stats, id) {
  if (!id) return "Tap a muscle for details";
  const s = stats[id], lv = levelOf(s.count);
  const need = lv >= 4 ? 0 : LEVEL_STEPS[lv] - s.count;
  const nextTxt = lv >= 4 ? "Peak level reached" : need + " more session" + (need > 1 ? "s" : "") + " to " + LEVEL_NAMES[lv + 1];
  return `<strong>${muscleName(id)}</strong> · ${LEVEL_NAMES[lv]}<span>${s.count} session${s.count === 1 ? "" : "s"} in 30 days${s.last ? " · last " + lastText(s.last) : ""}<br>${nextTxt}</span>`;
}
function mapHTML(stats, fresh = new Set(), compact = false, view, sel = "") {
  const ids = MUSCLES.map(m => m[0]);
  if (!view) view = [...fresh].filter(id => !FRONT_ONLY.includes(id) && !["forearms", "shoulders", "calves"].includes(id)).length > [...fresh].filter(id => FRONT_ONLY.includes(id)).length ? "back" : "front";
  const rows = (compact ? ids.filter(id => fresh.has(id)) : [...ids].sort((a, b) => stats[b].count - stats[a].count)).map(id => {
    const s = stats[id], lv = levelOf(s.count);
    return `<div class="muscle-row"><b>${muscleName(id)}</b><div class="muscle-bar" role="img" aria-label="Level ${lv} of 4"><i style="width:${lv * 25}%"></i></div><small>${LEVEL_NAMES[lv]}${!compact && s.last ? " · " + lastText(s.last) : ""}</small></div>`;
  }).join("");
  const legend = `<div class="legend"><span>Rested</span>${[0, 1, 2, 3, 4].map(l => `<i class="lv${l}"></i>`).join("")}<span>Peak</span></div>`;
  const seg = ["front", "back"].map(v => `<button type="button" data-view="${v}" aria-pressed="${v === view}">${v.toUpperCase()}</button>`).join("");
  return `<div class="mm${compact ? " compact" : ""}" data-view="${view}" data-sel="${sel}"><div class="seg" role="group" aria-label="Body view">${seg}</div>${bodySVG("front", stats, fresh, sel)}${bodySVG("back", stats, fresh, sel)}${legend}<div class="muscle-info" aria-live="polite">${infoHTML(stats, sel)}</div><div class="muscle-list">${rows}</div></div>`;
}
function renderMuscles() {
  const old = $("muscleMap").querySelector(".mm");
  $("muscleMap").innerHTML = mapHTML(muscleStats(), new Set(), false, old && old.dataset.view, old ? old.dataset.sel : "");
}
function showMuscleResult(muscles, before, after) {
  const ups = muscles.filter(id => levelOf(after[id].count) > levelOf(before[id].count));
  const names = (list) => list.map(muscleName).join(", ");
  const msg = ups.length ? `⬆ Level up: <strong>${names(ups)}</strong>` : `<strong>${names(muscles)}</strong> trained. Stay consistent to level up.`;
  $("muscleResult").innerHTML = `<div class="levelup">${msg}</div>` + mapHTML(after, new Set(muscles), true);
  $("muscleModal").showModal();
}
document.addEventListener("click", e => {
  const seg = e.target.closest(".mm .seg [data-view]");
  if (seg) {
    const mm = seg.closest(".mm");
    mm.dataset.view = seg.dataset.view;
    mm.querySelectorAll(".seg button").forEach(b => b.setAttribute("aria-pressed", b === seg));
    return;
  }
  const el = e.target.closest(".mm [data-m]");
  if (el) {
    const mm = el.closest(".mm"), id = el.dataset.m;
    mm.dataset.sel = id;
    mm.querySelector(".muscle-info").innerHTML = infoHTML(muscleStats(), id);
    mm.querySelectorAll("[data-m]").forEach(n => n.classList.toggle("sel", n.dataset.m === id));
  }
});
let chipSel = new Set();
function setChips(ids) {
  chipSel = new Set(ids);
  $("muscleChips").innerHTML = MUSCLES.map(([id, name]) => `<button type="button" class="chip" data-muscle="${id}" aria-pressed="${chipSel.has(id)}">${name}</button>`).join("");
}
$("muscleChips").addEventListener("click", e => {
  const b = e.target.closest("[data-muscle]"); if (!b) return;
  const id = b.dataset.muscle;
  if (chipSel.has(id)) chipSel.delete(id); else chipSel.add(id);
  b.setAttribute("aria-pressed", chipSel.has(id));
});
$("workoutType").addEventListener("change", e => setChips(TYPE_MUSCLES[e.target.value] || []));
$("openWorkoutModal").addEventListener("click", () => setChips(TYPE_MUSCLES[$("workoutType").value] || []));
setChips(TYPE_MUSCLES[$("workoutType").value] || []);

function render(){const date=new Date();$("todayLabel").textContent=date.toLocaleDateString("en",{weekday:"long",month:"long",day:"numeric"}).toUpperCase();$("greeting").innerHTML=(date.getHours()<12?"Good morning.":date.getHours()<18?"Good afternoon.":"Good evening.")+'<br><span class="muted">Get stronger.</span>';renderHabits();renderWorkouts();renderProgress();renderMuscles();}
function showPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===name+"Page"));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===name));window.scrollTo({top:0,behavior:"smooth"});}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
document.addEventListener("click",e=>{const toggle=e.target.closest("[data-toggle]");if(toggle){const h=data.habits.find(x=>x.id===toggle.dataset.toggle);if(!h)return;const day=todayKey();h.logs=h.logs.includes(day)?h.logs.filter(x=>x!==day):[...h.logs,day];save();render();return;}const del=e.target.closest("[data-delete]");if(del){data.habits=data.habits.filter(h=>h.id!==del.dataset.delete);save();render();toast("Habit deleted.");}});
$("openHabitModal").addEventListener("click",()=>$("habitModal").showModal());$("openWorkoutModal").addEventListener("click",()=>$("workoutModal").showModal());
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
$("habitForm").addEventListener("submit",e=>{e.preventDefault();const name=$("habitName").value.trim();if(!name)return;data.habits.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,category:$("habitCategory").value,target:$("habitTarget").value.trim(),logs:[]});save();render();e.target.reset();$("habitModal").close();toast("Habit added. Let's build consistency.");});
$("workoutForm").addEventListener("submit",e=>{e.preventDefault();const name=$("workoutName").value.trim();if(!name)return;const muscles=MUSCLES.map(m=>m[0]).filter(id=>chipSel.has(id));const before=muscleStats();data.workouts.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,type:$("workoutType").value,duration:Number($("workoutDuration").value)||0,note:$("workoutNote").value.trim(),muscles,date:todayKey(),createdAt:Date.now()});const after=muscleStats();save();render();e.target.reset();$("workoutModal").close();if(muscles.length)showMuscleResult(muscles,before,after);else toast("Workout saved. Great work!");});
$("profileBtn").addEventListener("click",()=>toast("Your data is saved on this device."));
let installPrompt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").hidden=false;});$("installBtn").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").hidden=true;});
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));}
render();