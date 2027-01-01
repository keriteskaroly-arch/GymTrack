// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");

// A stand-in element: any property or call returns another stand-in.
function stub() {
  const store = { value: "", innerHTML: "", textContent: "" };
  return new Proxy(function () {}, {
    get: (_, key) =>
      key === Symbol.toPrimitive ? () => "" : key in store ? store[key] : (store[key] = stub()),
    set: (_, key, value) => ((store[key] = value), true),
    apply: () => stub(),
  });
}

test("app boots, counts trained muscles and escapes names", () => {
  const elements = {};
  const document = stub();
  document.getElementById = (id) => (elements[id] ||= stub());
  document.querySelectorAll = () => [];
  document.querySelector = () => stub();
  const context = vm.createContext({
    document,
    window: stub(),
    navigator: {},
    localStorage: { getItem: () => null, setItem() {} },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    console,
  });
  for (const file of ["body-map", "app", "features", "coach"])
    vm.runInContext(fs.readFileSync(`${__dirname}/../js/${file}.js`, "utf8"), context);

  const result = vm.runInContext(
    `data.workouts = [{ id: "1", name: "<b>", type: "Push", muscles: ["Chest"], date: todayKey(), createdAt: 1,
       exercises: [{ name: "Bench", sets: 3, reps: 8, kg: 60 }] }];
     render();
     ({ max: oneRepMax({ kg: 60, reps: 8 }), volume: volumeOf(data.workouts[0]), chest: muscleCounts().Chest, history: $("workoutList").innerHTML, records: $("records").innerHTML })`,
    context,
  );
  assert.equal(result.chest, 1);
  assert.equal(result.max, 76);
  assert.equal(result.volume, 1440);
  assert.match(result.records, /60 kg/);
  assert.ok(result.history.includes("&lt;b&gt;"));
});
