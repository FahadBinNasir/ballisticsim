import { simulate } from "./src/physics.ts";
import { writeFileSync } from "node:fs";
const config = {
  speed: 31,
  angle: 35,
  height: 1.5,
  mass: 156,
  diameter: 72,
  wind: 0,
  cd: 0.45,
  dt: 0.05,
};
const runs = ["Euler", "Improved Euler", "RK4"].map((m) => simulate(config, m)),
  r = runs[2],
  ref = simulate({ ...config, dt: 0.001 });
const ink = "#103d35",
  red = "#b1283a",
  gray = "#536861",
  line = "#d7dfda",
  white = "#fff",
  gold = "#ae7818";
let s = "";
function rect(x, y, w, h, c = white, rx = 10, b = "none", cls = "") {
  s +=
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    rx +
    '" fill="' +
    c +
    '" stroke="' +
    b +
    '" class="' +
    cls +
    '"/>';
}
function text(x, y, t, size = 16, color = ink, weight = 500, anchor = "start") {
  s +=
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-size="' +
    size +
    '" fill="' +
    color +
    '" font-weight="' +
    weight +
    '" text-anchor="' +
    anchor +
    '">' +
    t +
    "</text>";
}
function circle(x, y, a, c) {
  s += '<circle cx="' + x + '" cy="' + y + '" r="' + a + '" fill="' + c + '"/>';
}
function path(d, c, w, attrs = "") {
  s +=
    '<path d="' +
    d +
    '" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" fill="none" ' +
    attrs +
    "/>";
}
function begin(active) {
  s =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" width="1200" height="760" font-family="Segoe UI,Arial,sans-serif"><title>BallisticSim ' +
    active +
    " animated preview</title><style>.reveal{transform-origin:left;transform-box:fill-box;animation:grow 5s linear infinite}.bar{animation:grow 5s ease-in-out infinite;transform-origin:left;transform-box:fill-box}@keyframes grow{0%{transform:scaleX(0)}80%,100%{transform:scaleX(1)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>";
  rect(0, 0, 1200, 760, "#f3f5f1", 0);
  rect(0, 0, 1200, 68, ink, 0);
  circle(47, 34, 16, red);
  path("M49 19L40 47M54 20L45 49", "#ffdbaf", 1.7);
  s +=
    '<text x="74" y="43" font-size="29" fill="white" font-family="Georgia,serif" font-style="italic" font-weight="bold">BallisticSim</text>';
  ["Simulator", "Analysis", "History"].forEach((name, i) => {
    let x = 480 + i * 130;
    text(x, 40, name, 17, white, 600, "middle");
    if (name === active) rect(x - 54, 64, 108, 4, "#f6c977", 0);
  });
  text(1166, 40, "Cricket flight lab", 16, "#d8e5dc", 400, "end");
}
function save(name) {
  writeFileSync("assets/" + name + ".svg", s + "</svg>");
}
function motion(points, content) {
  let frames = points
    .map(
      (p, i) =>
        ((p.t / r.time) * 80).toFixed(4) +
        "%{transform:translate(" +
        p.x +
        "px," +
        p.y +
        "px)}",
    )
    .join("");
  let last = points.at(-1),
    mid = points[30];
  s +=
    "<style>@keyframes fly{" +
    frames +
    "100%{transform:translate(" +
    last.x +
    "px," +
    last.y +
    "px)}}.fly{animation:fly 5s linear infinite;transform:translate(" +
    mid.x +
    "px," +
    mid.y +
    'px)}</style><g class="fly">' +
    content +
    "</g>";
}
begin("Simulator");
rect(28, 92, 298, 640, white, 12, line);
text(51, 133, "Flight settings", 22, ink, 700);
text(283, 133, "↺", 24);
rect(49, 155, 256, 46, "#edf3ef");
rect(53, 159, 123, 38, white, 7);
text(115, 184, "Forward", 15, ink, 600, "middle");
text(238, 184, "Find speed", 15, gray, 600, "middle");
[
  ["Initial speed", "31 m/s", 0.386],
  ["Launch angle", "35°", 0.4],
  ["Release height", "1.5 m", 0.48],
  ["Wind speed", "0 m/s", 0.5],
].forEach(([k, v, f], i) => {
  let y = 242 + i * 78;
  text(51, y, k, 16, ink, 600);
  rect(215, y - 23, 90, 34, white, 5, line);
  text(293, y, v, 16, ink, 600, "end");
  rect(51, y + 24, 252, 5, line);
  rect(51, y + 24, 252 * f, 5, ink);
  circle(51 + 252 * f, y + 26, 8, ink);
  circle(51 + 252 * f, y + 26, 4, white);
});
path("M50 530H305M50 584H305", line, 1);
text(51, 562, "▸  Cricket ball &amp; air", 16, ink, 600);
text(51, 625, "Time step");
text(294, 625, "0.05 s  ▾", 16, ink, 600, "end");
rect(50, 659, 255, 49, red, 7);
text(177, 690, "Save experiment", 17, white, 600, "middle");
rect(348, 92, 824, 494, white, 12, line);
s +=
  '<defs><clipPath id="field"><rect x="348" y="92" width="824" height="432" rx="10"/></clipPath><pattern id="stands" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#1e4e45"/><rect width="11" height="7" fill="#467569" rx="2"/></pattern></defs><g clip-path="url(#field)">';
rect(348, 92, 824, 432, "#b6dbed", 0);
for (let x of [490, 990]) {
  path("M" + x + " 128v93", "#72898b", 5);
  rect(x - 25, 125, 50, 16, "#f7f8ea", 2);
}
path("M320 234Q760 140 1200 234", "url(#stands)", 75);
path("M320 196Q760 102 1200 196", "#edf4ed", 10);
path("M320 235Q760 141 1200 235", "#c2d5cf", 3);
for (let i = 0; i < 14; i++)
  s +=
    '<ellipse cx="673" cy="530" rx="' +
    (850 - i * 47) +
    '" ry="' +
    (308 - i * 17) +
    '" fill="' +
    (i % 2 ? "#388952" : "#2b7e4a") +
    '"/>';
s +=
  '<ellipse cx="673" cy="530" rx="590" ry="267" stroke="#e6eddc" stroke-width="2" fill="none"/><path d="M320 450L554 408L575 429L320 478" fill="#ddbf8b"/>';
path("M522 410L545 435M527 421v-23h10v21M532 421v-23", "#fff7d9", 2);
const pts = r.points.map((p) => ({
  x: +(536 + p.x * 8.15).toFixed(2),
  y: +(420 - p.y * 14.6 - p.x * 0.9).toFixed(2),
  t: p.t,
}));
const curve = "M" + pts.map((p) => p.x + " " + p.y).join("L");
path(curve, white, 4, 'stroke-dasharray="1 9" stroke-linecap="round"');
s +=
  '<ellipse cx="1068.5" cy="361.2" rx="18" ry="6" fill="none" stroke="white" stroke-width="2"/>';
motion(
  pts,
  '<circle r="10" fill="#ab1027" stroke="#85152a"/><path d="M1 -9Q-5 0 -2 9M4 -9Q-2 0 1 9" fill="none" stroke="#ffd9b5"/>',
);
s += "</g>";
rect(365, 109, 80, 37, ink, 7);
text(405, 133, "Calm", 15, white, 600, "middle");
rect(965, 109, 189, 38, ink, 7);
rect(969, 113, 88, 30, white, 5);
text(1013, 133, "3D view", 14, ink, 600, "middle");
text(1105, 133, "Side view", 14, white, 600, "middle");
rect(364, 535, 43, 38, red, 7);
path("M382 546v16M389 546v16", white, 3);
rect(429, 552, 538, 5, line);
rect(429, 552, 538, 5, ink, 2, "none", "reveal");
text(994, 560, "3.36 s", 16);
text(1137, 560, "1×", 16, ink, 600, "end");
rect(348, 605, 824, 101, white, 12, line);
["Range", "Peak height", "Flight time", "Initial speed"].forEach((k, i) => {
  let x = 372 + i * 206;
  text(x, 639, k, 16, gray);
  text(x, 682, ["65.34 m", "14.62 m", "3.36 s", "31.00 m/s"][i], 27, ink, 700);
});
text(
  350,
  731,
  "Select a point on the pitch to find the required speed.",
  15,
  gray,
);
text(1172, 731, "RK4 · 0.05 s", 15, gray, 600, "end");
save("simulator");
begin("Analysis");
text(32, 114, "Flight analysis", 27, ink, 700);
text(
  32,
  143,
  "Compare each method with RK4 at a time step of 0.001 seconds.",
  16,
  gray,
);
rect(30, 164, 645, 377, white, 10, line);
text(52, 199, "Trajectory overlay", 19, ink, 700);
for (let i = 0; i < 4; i++) {
  let y = 458 - 72 * i;
  path("M96 " + y + "H648", line, 1);
  text(85, y + 5, i * 5 + " m", 14, gray, 400, "end");
}
const colors = [red, gold, ink];
runs.forEach((run, i) => {
  let d =
    "M" +
    run.points
      .map(
        (p) =>
          (96 + p.x * 8.25).toFixed(2) + " " + (458 - p.y * 14.4).toFixed(2),
      )
      .join("L");
  path(d, colors[i], i === 2 ? 2 : 3, i === 1 ? 'stroke-dasharray="6 4"' : "");
  let x = [68, 210, 445][i];
  rect(x, 505, 25, 4, colors[i]);
  text(x + 35, 513, ["Euler", "Improved Euler", "RK4"][i]);
});
motion(
  r.points.map((p) => ({
    x: +(96 + p.x * 8.25).toFixed(2),
    y: +(458 - p.y * 14.4).toFixed(2),
    t: p.t,
  })),
  '<circle r="7" fill="#103d35" stroke="white" stroke-width="2"/>',
);
for (let i = 0; i <= 6; i++)
  text(96 + i * 82.5, 480, i * 10 + " m", 13, gray, 400, "middle");
rect(694, 164, 476, 377, white, 10, line);
text(717, 199, "Method comparison", 19, ink, 700);
text(717, 226, "Absolute error against the reference flight", 15, gray);
["Method", "Range", "Peak", "Time"].forEach((v, i) =>
  text([717, 888, 985, 1076][i], 269, v, 15, gray, 600),
);
runs.forEach((a, i) => {
  let y = 311 + i * 55;
  path("M717 " + (y - 27) + "H1146", line, 1);
  text(717, y, ["Euler", "Improved Euler", "RK4"][i], 16, colors[i], 600);
  ["range", "peak", "time"].forEach((k, j) =>
    text(
      [888, 985, 1076][j],
      y,
      Math.abs(a[k] - ref[k]).toFixed(j === 2 ? 4 : 3) +
        (j === 2 ? " s" : " m"),
      15,
    ),
  );
});
text(717, 498, "Simulation step   0.05 s", 16, gray);
rect(30, 559, 645, 176, white, 10, line);
text(52, 593, "Observed deliveries", 19, ink, 700);
text(52, 620, "1,992 observations · Women’s IPL", 15, gray);
["Medium seam", "Off spin", "Orthodox"].forEach((v, i) => {
  let y = 650 + i * 30;
  text(52, y, v, 15);
  rect(195, y - 12, [378, 368, 323][i], 11, ink, 3, "none", "bar");
  text(631, y, [555, 541, 474][i], 15, ink, 600, "end");
});
rect(694, 559, 476, 176, white, 10, line);
text(717, 593, "Lagrange interpolation", 19, ink, 700);
text(717, 625, "Estimated height at 0.100 s", 16, gray);
text(717, 670, "1.449 m", 31, red, 700);
text(717, 708, "Cricket-Synth · Frame 10 held out", 15, gray);
save("analysis");
