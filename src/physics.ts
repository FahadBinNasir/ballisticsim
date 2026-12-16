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

export type Point = { t: number; x: number; y: number };
export type Result = { points: Point[]; range: number; peak: number; time: number };

const G = 9.80665;
const RHO = 1.225;

type State = [number, number, number, number]; // x, y, vx, vy

function acceleration(s: State, c: Config): [number, number] {
  const mass = c.mass / 1000;
  const radius = c.diameter / 2000;
  const area = Math.PI * radius * radius;
  const rx = s[2] - c.wind;
  const ry = s[3];
  const rel = Math.hypot(rx, ry);
  const k = 0.5 * RHO * c.cd * area / mass * rel;
  return [-k * rx, -G - k * ry];
}

function add(s: State, d: State, f: number): State {
  return [s[0] + d[0] * f, s[1] + d[1] * f, s[2] + d[2] * f, s[3] + d[3] * f];
}
function deriv(s: State, c: Config): State {
  const [ax, ay] = acceleration(s, c);
  return [s[2], s[3], ax, ay];
}
function step(s: State, c: Config, h: number, method: string): State {
  const k1 = deriv(s, c);
  if (method.toLowerCase() === 'euler') return add(s, k1, h);
  if (method.toLowerCase() === 'improved euler' || method.toLowerCase() === 'improvedeuler' || method.toLowerCase() === 'heun') {
    const k2 = deriv(add(s, k1, h), c);
    return [0, 1, 2, 3].map(i => s[i] + h * (k1[i] + k2[i]) / 2) as State;
  }
  const k2 = deriv(add(s, k1, h / 2), c);
  const k3 = deriv(add(s, k2, h / 2), c);
  const k4 = deriv(add(s, k3, h), c);
  return [0, 1, 2, 3].map(i => s[i] + h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6) as State;
}

export function simulate(c: Config, method = 'RK4'): Result {
  if (!(c.mass > 0) || !(c.diameter >= 0) || !(c.dt > 0) || !Number.isFinite(c.dt)) throw new Error('mass and dt must be positive; diameter must be nonnegative');
  const a = c.angle * Math.PI / 180;
  let s: State = [0, c.height, c.speed * Math.cos(a), c.speed * Math.sin(a)];
  let t = 0;
  const points: Point[] = [{ t, x: s[0], y: s[1] }];
  let peak = Math.max(0, s[1]);
  // A cap guards against malformed inputs or an impractically large dt horizon.
  for (let n = 0; n < 2_000_000; n++) {
    const old = s;
    const next = step(old, c, c.dt, method);
    t += c.dt;
    if (next[1] <= 0) {
      const f = old[1] / (old[1] - next[1]);
      const landT = t - c.dt + c.dt * f;
      const landX = old[0] + (next[0] - old[0]) * f;
      points.push({ t: landT, x: landX, y: 0 });
      return { points, range: landX, peak, time: landT };
    }
    s = next;
    peak = Math.max(peak, s[1]);
    points.push({ t, x: s[0], y: s[1] });
  }
  throw new Error('trajectory did not land within the simulation limit');
}

/** Find the launch speed (m/s) that reaches target range (m), or null when unreachable. */
export function solve(c: Config, target: number): number | null {
  let lo = 0.1, hi = 80;
  const range = (v: number) => simulate({ ...c, speed: v }).range;
  let flo = range(lo) - target, fhi = range(hi) - target;
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || flo === 0) return flo === 0 ? lo : null;
  if (fhi === 0) return hi;
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    const fm = range(mid) - target;
    if (Math.abs(fm) < 1e-7 || hi - lo < 1e-7) return mid;
    if (flo * fm <= 0) { hi = mid; fhi = fm; }
    else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}
