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
const MUSCLES=[["chest","Chest"],["shoulders","Shoulders"],["biceps","Biceps"],["triceps","Triceps"],["back","Back"],["abs","Abs"],["glutes","Glutes"],["quads","Quads"],["hamstrings","Hamstrings"],["calves","Calves"]];
const LEGS=["quads","hamstrings","glutes","calves"],UPPER=["chest","back","shoulders","biceps","triceps"];
const TYPE_MUSCLES={"Push":["chest","shoulders","triceps"],"Pull":["back","biceps"],"Legs":LEGS,"Upper body":UPPER,"Lower body":LEGS,"Full body":[...UPPER,"abs",...LEGS],"Cardio":[],"Other":[]};
const LEVEL_NAMES=["Rested","Waking up","Building","Strong","Peak"];
const muscleName=(id)=>MUSCLES.find(m=>m[0]===id)[1];
const musclesOf=(w)=>Array.isArray(w.muscles)?w.muscles:(TYPE_MUSCLES[w.type]||[]);
const levelOf=(n)=>n>=7?4:n>=4?3:n>=2?2:n>=1?1:0;
function muscleStats(){const cutoff=dateOffset(-29),stats={};MUSCLES.forEach(([id])=>{stats[id]={count:0,last:null};});data.workouts.filter(w=>w.date>=cutoff).forEach(w=>musclesOf(w).forEach(id=>{const s=stats[id];if(!s)return;s.count++;if(!s.last||w.date>s.last)s.last=w.date;}));return stats;}
const BODY_BASE='<g class="body-base"><circle cx="100" cy="30" r="17"/><rect x="92" y="45" width="16" height="14" rx="5"/><path d="M64 66 Q100 56 136 66 L130 190 Q100 198 70 190 Z"/><ellipse cx="50" cy="118" rx="11" ry="30"/><ellipse cx="150" cy="118" rx="11" ry="30"/><ellipse cx="44" cy="178" rx="9" ry="30"/><ellipse cx="156" cy="178" rx="9" ry="30"/><ellipse cx="80" cy="247" rx="19" ry="58"/><ellipse cx="120" cy="247" rx="19" ry="58"/><ellipse cx="80" cy="340" rx="12" ry="36"/><ellipse cx="120" cy="340" rx="12" ry="36"/></g>';
const BODY_VIEWS={
  front:[["shoulders","ellipse",'cx="62" cy="76" rx="13" ry="12"'],["shoulders","ellipse",'cx="138" cy="76" rx="13" ry="12"'],["chest","path",'d="M72 80 Q98 74 99 90 Q98 108 76 106 Q68 94 72 80Z"'],["chest","path",'d="M128 80 Q102 74 101 90 Q102 108 124 106 Q132 94 128 80Z"'],["biceps","ellipse",'cx="51" cy="116" rx="7" ry="20"'],["biceps","ellipse",'cx="149" cy="116" rx="7" ry="20"'],["abs","rect",'x="88" y="112" width="24" height="54" rx="8"'],["quads","ellipse",'cx="80" cy="240" rx="14" ry="42"'],["quads","ellipse",'cx="120" cy="240" rx="14" ry="42"'],["calves","ellipse",'cx="80" cy="338" rx="8" ry="26"'],["calves","ellipse",'cx="120" cy="338" rx="8" ry="26"']],
  back:[["back","path",'d="M70 74 Q100 64 130 74 L126 150 Q100 158 74 150 Z"'],["shoulders","ellipse",'cx="62" cy="76" rx="13" ry="12"'],["shoulders","ellipse",'cx="138" cy="76" rx="13" ry="12"'],["triceps","ellipse",'cx="51" cy="116" rx="7" ry="20"'],["triceps","ellipse",'cx="149" cy="116" rx="7" ry="20"'],["glutes","ellipse",'cx="86" cy="176" rx="14" ry="15"'],["glutes","ellipse",'cx="114" cy="176" rx="14" ry="15"'],["hamstrings","ellipse",'cx="80" cy="245" rx="14" ry="38"'],["hamstrings","ellipse",'cx="120" cy="245" rx="14" ry="38"'],["calves","ellipse",'cx="80" cy="338" rx="8" ry="26"'],["calves","ellipse",'cx="120" cy="338" rx="8" ry="26"']]
};
function bodySVG(view,stats,fresh){const shapes=BODY_VIEWS[view].map(([id,tag,attrs])=>`<${tag} class="m lv${levelOf(stats[id].count)}${fresh.has(id)?" fresh":""}" data-m="${id}" ${attrs}/>`).join("");return `<figure><svg viewBox="0 0 200 384" role="img" aria-label="${view==="front"?"Front":"Back"} view of the body with trained muscles highlighted">${BODY_BASE}${shapes}</svg><figcaption>${view.toUpperCase()}</figcaption></figure>`;}
function lastText(day){if(!day)return "";const n=Math.round((new Date(todayKey()+"T12:00:00")-new Date(day+"T12:00:00"))/864e5);return n<=0?"today":n===1?"yesterday":n+" days ago";}
function mapHTML(stats,fresh=new Set(),compact=false){
  const ids=MUSCLES.map(m=>m[0]);
  const rows=(compact?ids.filter(id=>fresh.has(id)):[...ids].sort((a,b)=>stats[b].count-stats[a].count)).map(id=>{const s=stats[id],lv=levelOf(s.count);return `<div class="muscle-row"><b>${muscleName(id)}</b><div class="muscle-bar" role="img" aria-label="Level ${lv} of 4"><i style="width:${lv*25}%"></i></div><small>${LEVEL_NAMES[lv]}${!compact&&s.last?" · "+lastText(s.last):""}</small></div>`;}).join("");
  const legend=`<div class="legend"><span>Rested</span>${[0,1,2,3,4].map(l=>`<i class="lv${l}"></i>`).join("")}<span>Peak</span></div>`;
  return `<div class="body-views">${bodySVG("front",stats,fresh)}${bodySVG("back",stats,fresh)}</div>${legend}<div class="muscle-list">${rows}</div>`;
}
function renderMuscles(){$("muscleMap").innerHTML=mapHTML(muscleStats());}
function showMuscleResult(muscles,before,after){
  const ups=muscles.filter(id=>levelOf(after[id].count)>levelOf(before[id].count));
  const names=(list)=>list.map(muscleName).join(", ");
  const msg=ups.length?`⬆ Level up: <strong>${names(ups)}</strong>`:`<strong>${names(muscles)}</strong> trained. Stay consistent to level up.`;
  $("muscleResult").innerHTML=`<div class="levelup">${msg}</div>`+mapHTML(after,new Set(muscles),true);
  $("muscleModal").showModal();
}
let chipSel=new Set();
function setChips(ids){chipSel=new Set(ids);$("muscleChips").innerHTML=MUSCLES.map(([id,name])=>`<button type="button" class="chip" data-muscle="${id}" aria-pressed="${chipSel.has(id)}">${name}</button>`).join("");}
$("muscleChips").addEventListener("click",e=>{const b=e.target.closest("[data-muscle]");if(!b)return;const id=b.dataset.muscle;if(chipSel.has(id))chipSel.delete(id);else chipSel.add(id);b.setAttribute("aria-pressed",chipSel.has(id));});
$("workoutType").addEventListener("change",e=>setChips(TYPE_MUSCLES[e.target.value]||[]));
$("openWorkoutModal").addEventListener("click",()=>setChips(TYPE_MUSCLES[$("workoutType").value]||[]));
setChips(TYPE_MUSCLES[$("workoutType").value]||[]);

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