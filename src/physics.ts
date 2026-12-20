export type Config = {
  speed: number;
  angle: number;
  height: number;
  mass: number;
  diameter: number;
  wind: number;
  cd: number;
  dt: number;
};
export type Point = { t: number; x: number; y: number; vx: number; vy: number };
export type Result = {
  points: Point[];
  range: number;
  peak: number;
  time: number;
};
export type DetailedSolve = {
  trace: { lo: number; hi: number; mid: number; error: number }[];
  speed: number;
  iterations: number;
  lo: number;
  hi: number;
  residual: number;
};
const G = 9.80665,
  RHO = 1.225;
type State = [number, number, number, number];
function acceleration(s: State, c: Config): [number, number] {
  const mass = c.mass / 1000,
    r = c.diameter / 2000,
    area = Math.PI * r * r,
    rx = s[2] - c.wind,
    ry = s[3],
    rel = Math.hypot(rx, ry),
    k = ((0.5 * RHO * c.cd * area) / mass) * rel;
  return [-k * rx, -G - k * ry];
}
function add(s: State, d: State, f: number): State {
  return [s[0] + d[0] * f, s[1] + d[1] * f, s[2] + d[2] * f, s[3] + d[3] * f];
}
function deriv(s: State, c: Config): State {
  const [ax, ay] = acceleration(s, c);
  return [s[2], s[3], ax, ay];
}
function step(s: State, c: Config, h: number, m: string): State {
  const k1 = deriv(s, c);
  if (m.toLowerCase() === "euler") return add(s, k1, h);
  if (["improved euler", "improvedeuler", "heun"].includes(m.toLowerCase())) {
    const k2 = deriv(add(s, k1, h), c);
    return [0, 1, 2, 3].map((i) => s[i] + (h * (k1[i] + k2[i])) / 2) as State;
  }
  const k2 = deriv(add(s, k1, h / 2), c),
    k3 = deriv(add(s, k2, h / 2), c),
    k4 = deriv(add(s, k3, h), c);
  return [0, 1, 2, 3].map(
    (i) => s[i] + (h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6,
  ) as State;
}
export function simulate(c: Config, method = "RK4"): Result {
  if (
    !(c.mass > 0) ||
    !(c.diameter >= 0) ||
    !(c.dt > 0) ||
    !Number.isFinite(c.dt)
  )
    throw Error("mass and dt must be positive; diameter must be nonnegative");
  const a = (c.angle * Math.PI) / 180;
  let s: State = [0, c.height, c.speed * Math.cos(a), c.speed * Math.sin(a)],
    t = 0;
  const sample = (q: State, time: number): Point => ({
    t: time,
    x: q[0],
    y: q[1],
    vx: q[2],
    vy: q[3],
  });
  const points = [sample(s, t)];
  let peak = Math.max(0, s[1]);
  for (let n = 0; n < 2e6; n++) {
    const old = s,
      next = step(old, c, c.dt, method);
    t += c.dt;
    if (next[1] <= 0) {
      // Refine first contact within the last step using the selected integrator.
      let lower = 0,
        upper = c.dt;
      for (let j = 0; j < 38; j++) {
        const mid = (lower + upper) / 2;
        if (step(old, c, mid, method)[1] > 0) lower = mid;
        else upper = mid;
      }
      const land = step(old, c, upper, method),
        landT = t - c.dt + upper;
      land[1] = 0;
      points.push(sample(land, landT));
      return { points, range: land[0], peak, time: landT };
    }
    s = next;
    peak = Math.max(peak, s[1]);
    points.push(sample(s, t));
  }
  throw Error("trajectory did not land within the simulation limit");
}
export function solveDetailed(
  c: Config,
  target: number,
  method: string,
): DetailedSolve | null {
  const trace: DetailedSolve["trace"] = [];
  let lo = 0.1,
    hi = 80,
    flo = simulate({ ...c, speed: lo }, method).range - target,
    fhi = simulate({ ...c, speed: hi }, method).range - target;
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || flo * fhi > 0)
    return null;
  if (flo === 0)
    return { trace, speed: lo, iterations: 0, lo, hi, residual: flo };
  if (fhi === 0)
    return { trace, speed: hi, iterations: 0, lo, hi, residual: fhi };
  let mid = lo,
    fm = flo;
  for (let i = 1; i <= 80; i++) {
    mid = (lo + hi) / 2;
    fm = simulate({ ...c, speed: mid }, method).range - target;
    trace.push({ lo, hi, mid, error: fm });
    if (flo * fm <= 0) {
      hi = mid;
      fhi = fm;
    } else {
      lo = mid;
      flo = fm;
    }
    if (Math.abs(fm) < 1e-7 || hi - lo < 1e-10)
      return {
        trace,
        speed: mid,
        iterations: i,
        lo: 0.1,
        hi: 80,
        residual: fm,
      };
  }
  return { trace, speed: mid, iterations: 80, lo, hi, residual: fm };
}
export function solve(c: Config, target: number): number | null {
  return solveDetailed(c, target, "RK4")?.speed ?? null;
}

export function firstStages(c: Config, method: string, h: number) {
  const a = (c.angle * Math.PI) / 180,
    s: State = [0, c.height, c.speed * Math.cos(a), c.speed * Math.sin(a)];
  const k1 = deriv(s, c);
  if (method === "Euler") return [k1];
  if (method === "Improved Euler") return [k1, deriv(add(s, k1, h), c)];
  const k2 = deriv(add(s, k1, h / 2), c),
    k3 = deriv(add(s, k2, h / 2), c);
  return [k1, k2, k3, deriv(add(s, k3, h), c)];
}

// Compare feasible angles first, then refine around the lowest-speed candidate.
export function minimumSpeed(c: Config, target: number, method: string) {
  const at = (angle: number) => {
    const result = solveDetailed({ ...c, angle }, target, method);
    return result && Math.abs(result.residual) < 1e-5
      ? { ...result, angle }
      : null;
  };
  let best: ReturnType<typeof at> = null;
  function score(angle: number) {
    const shot = at(angle);
    if (shot && (!best || shot.speed < best.speed)) best = shot;
    return shot?.speed ?? Infinity;
  }
  function refine(lo: number, hi: number, fn: (a: number) => number) {
    const ratio = (Math.sqrt(5) - 1) / 2;
    let a = hi - ratio * (hi - lo),
      b = lo + ratio * (hi - lo),
      fa = fn(a),
      fb = fn(b);
    for (let i = 0; i < 23; i++) {
      if (fa <= fb) {
        hi = b;
        b = a;
        fb = fa;
        a = hi - ratio * (hi - lo);
        fa = fn(a);
      } else {
        lo = a;
        a = b;
        fa = fb;
        b = lo + ratio * (hi - lo);
        fb = fn(b);
      }
    }
    return (lo + hi) / 2;
  }
  let seed = 5,
    lowest = Infinity;
  for (let a = 5; a <= 80; a += 5) {
    const v = score(a);
    if (v < lowest) {
      seed = a;
      lowest = v;
    }
  }
  if (!best) {
    // A target near the maximum can have a very narrow feasible interval.
    seed = refine(
      5,
      80,
      (angle) => -simulate({ ...c, angle, speed: 80 }, method).range,
    );
    score(seed);
  }
  if (best) {
    refine(Math.max(5, seed - 5), seed, score);
    refine(seed, Math.min(80, seed + 5), score);
  }
  return best as ReturnType<typeof at>;
}
