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
  ],workouts:[],muscleLogs:[]
});
function loadData(){try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return defaultData();const parsed=JSON.parse(raw);return {habits:Array.isArray(parsed.habits)?parsed.habits:defaultData().habits,workouts:Array.isArray(parsed.workouts)?parsed.workouts:[],muscleLogs:Array.isArray(parsed.muscleLogs)?parsed.muscleLogs:[]};}catch{return defaultData();}}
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
function renderMuscleProgress(){
const groups=["Chest","Shoulders","Back","Biceps","Triceps","Abs","Quadriceps","Hamstrings","Glutes","Calves","Traps","Adductors"];
const grid=$("muscleGroupGrid"),history=$("muscleHistory");if(!grid||!history)return;
grid.innerHTML=groups.map(g=>{const entries=data.muscleLogs.filter(x=>x.group===g).sort((a,b)=>b.createdAt-a.createdAt),last=entries[0];return `<button class="muscle-group-card" data-muscle-prefill="${g}"><span class="muscle-card-icon">✳</span><strong>${g}</strong><small>${last?(last.value?last.value+(last.metric==="Measurement"?" cm":" kg"):"Note saved"):"No entries yet"}</small><em>${entries.length} entries · ＋</em></button>`;}).join("");
history.innerHTML=data.muscleLogs.length?[...data.muscleLogs].sort((a,b)=>b.createdAt-a.createdAt).slice(0,12).map(x=>`<div class="activity-row"><div><strong>${escapeHTML(x.group)} · ${escapeHTML(x.metric)}</strong><div class="workout-sub">${escapeHTML(x.note||"Progress entry")}</div></div><span>${x.value?escapeHTML(x.value)+(x.metric==="Measurement"?" cm":" kg")+" · ":""}${new Date(x.date+"T12:00:00").toLocaleDateString("en",{month:"short",day:"numeric"})}</span></div>`).join(""):`<div class="empty-state"><strong>Your muscle journal starts here</strong>Add a measurement, strength milestone or progress note.</div>`;
}
function renderProgress(){const days=weekDays(),counts=days.map(d=>data.habits.reduce((sum,h)=>sum+(h.logs.includes(d)?1:0),0)),max=Math.max(1,...counts);$("weeklyHabitCount").textContent=counts.reduce((a,b)=>a+b,0);$("weekBars").innerHTML=counts.map(n=>`<div class="bar-column"><i style="height:${Math.max(4,n/max*100)}%"></i></div>`).join("");const possible=data.habits.length*7,rate=possible?Math.round(counts.reduce((a,b)=>a+b,0)/possible*100):0;$("habitRate").textContent=rate+"%";
$("activityList").innerHTML=days.map((d,i)=>`<div class="activity-row"><strong>${new Date(d+"T12:00:00").toLocaleDateString("en",{weekday:"long",month:"short",day:"numeric"})}</strong><span>${counts[i]} habit checks · ${data.workouts.filter(w=>w.date===d).length} workouts</span></div>`).reverse().join("");
}
function render(){const date=new Date();$("todayLabel").textContent=date.toLocaleDateString("en",{weekday:"long",month:"long",day:"numeric"}).toUpperCase();$("greeting").innerHTML=(date.getHours()<12?"Good morning.":date.getHours()<18?"Good afternoon.":"Good evening.")+'<br><span class="muted">Get stronger.</span>';renderHabits();renderWorkouts();renderProgress();renderMuscleProgress();}
function showPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===name+"Page"));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===name));window.scrollTo({top:0,behavior:"smooth"});}
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.go)));
document.addEventListener("click",e=>{const toggle=e.target.closest("[data-toggle]");if(toggle){const h=data.habits.find(x=>x.id===toggle.dataset.toggle);if(!h)return;const day=todayKey();h.logs=h.logs.includes(day)?h.logs.filter(x=>x!==day):[...h.logs,day];save();render();return;}const del=e.target.closest("[data-delete]");if(del){data.habits=data.habits.filter(h=>h.id!==del.dataset.delete);save();render();toast("Habit deleted.");}});
$("openHabitModal").addEventListener("click",()=>$("habitModal").showModal());$("openWorkoutModal").addEventListener("click",()=>$("workoutModal").showModal());
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
$("habitForm").addEventListener("submit",e=>{e.preventDefault();const name=$("habitName").value.trim();if(!name)return;data.habits.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,category:$("habitCategory").value,target:$("habitTarget").value.trim(),logs:[]});save();render();e.target.reset();$("habitModal").close();toast("Habit added. Let's build consistency.");});
$("workoutForm").addEventListener("submit",e=>{e.preventDefault();const name=$("workoutName").value.trim();if(!name)return;data.workouts.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,type:$("workoutType").value,duration:Number($("workoutDuration").value)||0,note:$("workoutNote").value.trim(),date:todayKey(),createdAt:Date.now()});save();render();e.target.reset();$("workoutModal").close();toast("Workout saved. Great work!");});

$("openMuscleModal").addEventListener("click",()=> $("muscleModal").showModal());
document.addEventListener("click",e=>{const b=e.target.closest("[data-muscle-prefill]");if(b){$("muscleGroup").value=b.dataset.musclePrefill;$("muscleModal").showModal();}});
$("muscleForm").addEventListener("submit",e=>{e.preventDefault();const metric=$("muscleMetric").value,value=$("muscleValue").value.trim(),note=$("muscleNote").value.trim();if(!value&&!note){toast("Add a value or a note first.");return;}data.muscleLogs.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),group:$("muscleGroup").value,metric,value,note,date:todayKey(),createdAt:Date.now()});save();renderMuscleProgress();e.target.reset();$("muscleModal").close();toast("Muscle progress saved.");});
$("profileBtn").addEventListener("click",()=>toast("Your data is saved on this device."));
let installPrompt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").hidden=false;});$("installBtn").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").hidden=true;});
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));}
render();