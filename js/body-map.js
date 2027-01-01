// Front and back body diagram. Every shape of one side is mirrored to the other.
const MUSCLES = [
  "Chest",
  "Shoulders",
  "Back",
  "Biceps",
  "Triceps",
  "Abs",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Traps",
  "Adductors",
];
const BODY_BASE =
  '<circle cx="60" cy="18" r="13"/><path d="M53 29h14v9l23 7q9 4 11 18l10 62q1 8-6 9t-8-7l-11-46-4 34 3 22q5 8 4 24l-5 42-2 40 3 14H68l-3-56-3-42h-4l-3 42-3 56H36l3-14-2-40-5-42q-1-16 4-24l3-22-4-34-11 46q-1 8-8 7t-6-9l10-62q2-14 11-18l23-7z"/>';
const BODY_FRONT = {
  Traps: ["M52 36 52 42 38 45Z"],
  Shoulders: ["M38 46Q24 47 22 68L33 63 41 49Z"],
  Chest: ["M59 49 43 49 36 62Q40 75 59 71Z"],
  Biceps: ["M22 71 32 66 29 91 20 90Z"],
  Abs: ["M59 75H49V88H59Z", "M59 91H49V103H59Z", "M59 106H50L53 124 59 128Z"],
  Quadriceps: ["M37 130 49 135 50 184 41 184 35 155Z"],
  Adductors: ["M51 135 59 138 56 168 52 168Z"],
  Calves: ["M39 197 49 197 48 231 42 231Z"],
};
const BODY_BACK = {
  Traps: ["M59 36 52 37 52 42 39 47 59 76Z"],
  Shoulders: ["M37 48Q24 49 22 68L34 63Z"],
  Back: ["M39 51 57 78 59 108 46 110 37 84 36 64Z"],
  Triceps: ["M22 71 33 66 29 93 19 91Z"],
  Glutes: ["M59 118 40 118Q33 134 39 146L59 143Z"],
  Hamstrings: ["M38 150 57 147 52 186 40 186Z"],
  Calves: ["M39 193Q51 188 51 205L47 229 42 229 37 207Z"],
};
function bodySVG(levelOf) {
  const side = (map) =>
    Object.entries(map)
      .map(([muscle, paths]) => {
        const shapes = paths.map((d) => `<path d="${d}"/>`).join("");
        return `<g class="muscle l${levelOf(muscle)}"><title>${muscle}</title>${shapes}<g transform="matrix(-1 0 0 1 120 0)">${shapes}</g></g>`;
      })
      .join("");
  const figure = (x, map, label) =>
    `<g transform="translate(${x} 0)"><g class="body-base">${BODY_BASE}</g>${side(map)}<text x="60" y="264">${label}</text></g>`;
  const summary = MUSCLES.filter((m) => levelOf(m) > 0).join(", ") || "none";
  return `<svg class="body-svg" viewBox="0 0 260 270" role="img" aria-label="Body diagram. Highlighted muscles: ${summary}">${figure(0, BODY_FRONT, "FRONT")}${figure(140, BODY_BACK, "BACK")}</svg>`;
}
