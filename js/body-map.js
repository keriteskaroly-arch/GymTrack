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
const BODY_HALF =
  "M60.5 30H54C54 37 53 40 49 42C42 44 36 44 30 48C23 52 22 61 21 70C20 80 17 88 15 98C13 108 10 118 9 128C6 132 5 140 8 143C11 145 14 141 15 136C18 126 22 117 25 108C28 100 31 90 32 82C33 75 35 70 37 68C39 80 43 92 43 104C42 114 37 122 36 134C34 150 37 168 40 182C41 188 39 192 38 198C36 210 39 222 43 234C43 240 39 244 37 248C40 251 48 251 51 248C51 242 50 237 51 232C53 220 57 206 55 194C54 188 54 186 55 180C57 166 59 150 60.5 138Z";
const BODY_BASE = `<ellipse cx="60" cy="18" rx="11" ry="13"/><path d="${BODY_HALF}"/><path d="${BODY_HALF}" transform="matrix(-1 0 0 1 120 0)"/>`;
const DELT = "M40 46C32 46 25 51 24 62C24 66 25 69 27 70C32 66 34 60 37 55C39 52 42 50 44 48C43 46 42 46 40 46Z";
const BODY_FRONT = {
  Traps: ["M53 37C52 41 48 43 42 44.5C46 46 51 46 55 45.5Z"],
  Shoulders: [DELT],
  Chest: ["M59 49C53 48 46 48 43 50C39 54 37 60 38 66C41 74 51 76 59 71Z"],
  Biceps: ["M26 72C30 68 34 66 34 70C33 80 31 88 27 94C22 95 20 92 21 88C22 82 23 76 26 72Z"],
  Abs: [
    "M58.5 77C54 76 50 77 49.5 80L50 87C53 89 57 88 58.5 87Z",
    "M58.5 90C55 90 51 89 50 91V100C53 102 57 101 58.5 100Z",
    "M58.5 103C55 103 51 102 50 104C50 112 52 122 58.5 128Z",
  ],
  Quadriceps: ["M41 126C37 134 36 150 39 166C40 174 42 180 46 181C51 180 53 172 53 162C52 150 48 136 41 126Z"],
  Adductors: ["M49 128C53 132 58 136 59 140C58 150 57 160 55 166C54 150 52 138 49 128Z"],
  Calves: ["M41 192C38 202 39 212 43 226L47 227C48 215 49 202 46 192Z"],
};
const BODY_BACK = {
  Traps: ["M59 33C54 34 54 40 46 44C50 50 55 62 59 76Z"],
  Shoulders: [DELT],
  Back: ["M58 79C52 68 46 54 41 51C37 56 36 64 38 70C42 82 45 94 47 104C51 108 56 110 58 111Z"],
  Triceps: ["M27 71C32 67 35 68 34 74C32 84 30 90 26 96C22 96 19 93 20 89C22 81 23 75 27 71Z"],
  Glutes: ["M59 118C51 113 42 115 39 124C36 134 39 144 46 146C53 147 58 143 59 139Z"],
  Hamstrings: ["M39 150C45 147 53 148 56 150C55 162 53 174 50 184C47 186 43 186 41 182C39 172 38 160 39 150Z"],
  Calves: ["M41 190C36 198 36 208 41 216C43 222 44 226 45 230C47 226 48 221 50 216C55 208 55 196 50 190C47 188 44 188 41 190Z"],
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
    `<g transform="translate(${x} 0)"><g class="body-base">${BODY_BASE}</g>${side(map)}<text x="60" y="266">${label}</text></g>`;
  const summary = MUSCLES.filter((m) => levelOf(m) > 0).join(", ") || "none";
  return `<svg class="body-svg" viewBox="0 0 260 272" role="img" aria-label="Body diagram. Highlighted muscles: ${summary}">${figure(0, BODY_FRONT, "FRONT")}${figure(140, BODY_BACK, "BACK")}</svg>`;
}
