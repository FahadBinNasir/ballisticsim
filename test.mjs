import assert from "node:assert/strict";
import { simulate, solve, solveDetailed } from "./src/physics.ts";
const c = {
  speed: 31,
  angle: 35,
  height: 1.5,
  mass: 156,
  diameter: 72,
  wind: 0,
  cd: 0.45,
  dt: 0.05,
};
assert.ok(Math.abs(simulate(c).range - 65.341411) < 1e-5);
assert.ok(Math.abs(simulate({ ...c, cd: 0 }).range - 94.17950124) < 1e-6);
for (const method of ["Euler", "Improved Euler", "RK4"]) {
  const run = simulate(c, method);
  assert.ok(
    run.points.every((p) => Number.isFinite(p.vx) && Number.isFinite(p.vy)),
  );
  for (const target of [15, 40, 90]) {
    const sol = solveDetailed(c, target, method);
    assert.ok(
      sol && sol.iterations > 0 && sol.lo <= sol.speed && sol.speed <= sol.hi,
    );
    assert.ok(Math.abs(sol.residual) < 0.001);
  }
  assert.equal(solveDetailed(c, 9999, method), null);
}
assert.ok(solve(c, 65) !== null);
assert.equal(solve(c, 9999), null);
const tiny = simulate({ ...c, height: 1e-8, speed: 20, angle: 0, dt: 1 });
assert.ok(tiny.time < 1e-3 && tiny.range < 0.02);
const high = { ...c, speed: 80, angle: 45, height: 0, cd: 0, dt: 0.05 };
assert.ok(simulate(high).range > 600);
const accessible = solveDetailed(high, 500, "RK4");
assert.ok(
  accessible &&
    Math.abs(simulate({ ...high, speed: accessible.speed }).range - 500) < 1e-4,
);
console.log("physics checks passed");
import { minimumSpeed } from "./src/physics.ts";
const runs = [-5, 0, 5].map((wind) => {
  const config = { ...c, wind };
  const s = minimumSpeed(config, 60, "RK4");
  assert.ok(s);
  assert.ok(
    Math.abs(
      simulate({ ...config, speed: s.speed, angle: s.angle }).range - 60,
    ) < 1e-5,
  );
  return s.speed;
});
assert.ok(runs[0] > runs[1] && runs[1] > runs[2]);
const ideal = minimumSpeed({ ...c, height: 0, cd: 0 }, 60, "RK4");
assert.ok(Math.abs(ideal.angle - 45) < 0.01);
assert.ok(Math.abs(ideal.speed - Math.sqrt(60 * 9.80665)) < 1e-5);
assert.equal(minimumSpeed(c, 700, "RK4"), null);
console.log("reverse checks passed");
