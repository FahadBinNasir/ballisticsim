import React, { useMemo, useState } from "react";
import {
  type Config,
  simulate,
  type DetailedSolve,
  firstStages,
} from "./physics";
import Datasets from "./Datasets";
import "./analysis.css";

type Method = "Euler" | "Improved Euler" | "RK4";
type Props = {
  config: Config;
  method: string;
  target: number | null;
  solver: DetailedSolve | null;
};
const methods: Method[] = ["Euler", "Improved Euler", "RK4"];
const f = (n: number | undefined, d = 2) =>
  Number.isFinite(n) ? Number(n).toFixed(d) : "—";

export default function Analysis({ config, method, target, solver }: Props) {
  const active = (
    methods.includes(method as Method) ? method : "RK4"
  ) as Method;
  const runs = useMemo(
    () =>
      Object.fromEntries(
        methods.map((m) => [m, simulate(config, m)]),
      ) as Record<Method, ReturnType<typeof simulate>>,
    [config],
  );
  const selected = runs[active];
  const ref = useMemo(() => simulate({ ...config, dt: 0.001 }), [config]);
  const [hidden, hide] = useState<Method[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const maxX = Math.max(...methods.map((m) => runs[m].range), 1),
    maxY = Math.max(...methods.map((m) => runs[m].peak), 1),
    pts = selected.points;
  const path = (r: ReturnType<typeof simulate>) =>
    r.points
      .map(
        (p, i) =>
          `${i ? "L" : "M"} ${16 + (p.x / maxX) * 372} ${188 - (p.y / maxY) * 150}`,
      )
      .join(" ");
  const errorRows = methods.map((m) => ({
    m,
    range: Math.abs(runs[m].range - ref.range),
    peak: Math.abs(runs[m].peak - ref.peak),
  }));
  const convergence = [0.2, 0.1, 0.05, 0.025, 0.01]
    .filter((x) => x > 0)
    .map((dt) => {
      const r = simulate({ ...config, dt }, active);
      return { dt, err: Math.abs(r.range - ref.range) };
    });
  const sensitivity = [
    Math.max(0.01, config.speed * 0.95),
    config.speed,
    config.speed * 1.05,
  ].map((speed) => ({
    speed,
    range: simulate({ ...config, speed }, "RK4").range,
  }));
  const best = useMemo(() => {
    const score = (angle: number) => ({
      angle,
      range: simulate({ ...config, angle, dt: 0.01 }).range,
    });
    let l = 5,
      h = 80;
    for (let i = 0; i < 26; i++) {
      const offset = (h - l) * 0.38196601125;
      if (score(l + offset).range > score(h - offset).range) h -= offset;
      else l += offset;
    }
    return [score(5), score(80), score((l + h) / 2)].reduce((a, b) =>
      a.range > b.range ? a : b,
    );
  }, [config]);
  const at = hover === null ? null : pts[hover];
  const vel = at as typeof at & { vx?: number; vy?: number };
  return (
    <section className="analysis-panel" aria-labelledby="analysis-title">
      <div className="analysis-head">
        <div>
          <h2 id="analysis-title">Flight analysis</h2>
          <p className="lede">
            Selected solver: <strong>{active}</strong> · dt {f(config.dt, 4)} s
          </p>
        </div>
        <span className="status-pill">
          {target == null ? "Free trajectory" : `Target ${f(target)} m`}
        </span>
      </div>
      <div className="analysis-grid">
        <article className="card trajectory-card">
          <div className="card-title">
            <span>Method overlay</span>
            <small>hover to inspect nearest sample</small>
          </div>
          <div className="chart-wrap">
            <svg viewBox="0 0 400 210" aria-label="trajectory comparison">
              <path className="axis" d="M16 188H388M16 188V22" />
              <path className="gridline" d="M16 150H388M16 112H388M16 74H388" />
              {methods
                .filter((m) => !hidden.includes(m))
                .map((m) => (
                  <path
                    key={m}
                    className={`trajectory ${m.toLowerCase().replace(" ", "-")}`}
                    d={path(runs[m])}
                  />
                ))}
              {at && (
                <line
                  className="hover-line"
                  x1={16 + (at.x / maxX) * 372}
                  x2={16 + (at.x / maxX) * 372}
                  y1="22"
                  y2="188"
                />
              )}
              <rect
                className="hit-area"
                x="16"
                y="22"
                width="372"
                height="166"
                onMouseMove={(e) => {
                  const b = e.currentTarget.getBoundingClientRect();
                  setHover(
                    Math.max(
                      0,
                      Math.min(
                        pts.length - 1,
                        pts.reduce(
                          (j, p, i) =>
                            Math.abs(
                              p.x - ((e.clientX - b.left) / b.width) * maxX,
                            ) <
                            Math.abs(
                              pts[j].x -
                                ((e.clientX - b.left) / b.width) * maxX,
                            )
                              ? i
                              : j,
                          0,
                        ),
                      ),
                    ),
                  );
                }}
                onMouseLeave={() => setHover(null)}
              />
              <text x="16" y="205">
                0
              </text>
              <text x="350" y="205">
                {f(maxX, 1)} m
              </text>
              <text x="2" y="27">
                {f(maxY, 1)}
              </text>
            </svg>
            {at && (
              <div className="chart-tip">
                t {f(at.t, 3)} s · x {f(at.x)} m · y {f(at.y)} m · vx{" "}
                {f(vel.vx)} · vy {f(vel.vy)}
              </div>
            )}
          </div>
          <div className="legend">
            {methods.map((m) => (
              <button
                key={m}
                aria-pressed={!hidden.includes(m)}
                onClick={() =>
                  hide(
                    hidden.includes(m)
                      ? hidden.filter((x) => x !== m)
                      : [...hidden, m],
                  )
                }
              >
                <i className={m.toLowerCase().replace(" ", "-")} />
                {m}
              </button>
            ))}
          </div>
          <div className="metrics">
            <div>
              <b>{f(selected.range)} m</b>
              <span>selected range</span>
            </div>
            <div>
              <b>{f(selected.peak)} m</b>
              <span>peak height</span>
            </div>
            <div>
              <b>{f(selected.time)} s</b>
              <span>flight time</span>
            </div>
          </div>
        </article>
        <article className="card">
          <div className="card-title">
            <span>Method error</span>
            <small>vs RK4 · 0.001 s</small>
          </div>
          <table>
            <thead>
              <tr>
                <th>Method</th>
                <th>Δ range</th>
                <th>Δ peak</th>
              </tr>
            </thead>
            <tbody>
              {errorRows.map((r) => (
                <tr className={r.m === active ? "selected" : ""} key={r.m}>
                  <td>{r.m}</td>
                  <td>{r.range.toExponential(2)} m</td>
                  <td>{f(r.peak, 4)} m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
        <article className="card">
          <div className="card-title">
            <span>Bisection solve</span>
            <small>speed for target range</small>
          </div>
          {solver ? (
            <div className="solve">
              <b>{solver.iterations} iterations</b>
              <span>
                initial bracket {f(solver.lo)}–{f(solver.hi)} m/s
              </span>
              <span>
                residual {solver.residual.toExponential(2)} m · stop at |error|
                &lt; 10⁻⁷ m or interval &lt; 10⁻¹⁰ m/s
              </span>
              <details>
                <summary>View bisection iterations</summary>
                <table>
                  <thead>
                    <tr>
                      <th>Step</th>
                      <th>Lower</th>
                      <th>Upper</th>
                      <th>Speed (m/s)</th>
                      <th>Residual (m)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {solver.trace.map((v, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>{f(v.lo, 6)}</td>
                        <td>{f(v.hi, 6)}</td>
                        <td>{f(v.mid, 6)}</td>
                        <td>{v.error.toExponential(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </div>
          ) : (
            <p className="muted">Set a target to run the bracketed solve.</p>
          )}
        </article>
        <article className="card">
          <div className="card-title">
            <span>{active} iterations</span>
            <button onClick={() => setExpanded(!expanded)}>
              {expanded ? "Collapse" : "Show full table"}
            </button>
          </div>
          <table>
            <thead>
              <tr>
                <th>t / s</th>
                <th>x / m</th>
                <th>y / m</th>
                <th>vx / m/s</th>
                <th>vy / m/s</th>
              </tr>
            </thead>
            <tbody>
              {(expanded ? pts : pts.slice(0, 5)).map((p) => {
                const q = p as typeof p & { vx?: number; vy?: number };
                return (
                  <tr key={p.t}>
                    <td>{f(p.t, 3)}</td>
                    <td>{f(p.x, 3)}</td>
                    <td>{f(p.y, 3)}</td>
                    <td>{f(q.vx, 3)}</td>
                    <td>{f(q.vy, 3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </article>
      </div>
      <div className="lower-grid">
        <article className="card">
          <div className="card-title">
            <span>Step convergence</span>
            <small>range error</small>
          </div>
          {convergence.map((c) => (
            <div className="bar-row" key={c.dt}>
              <span>dt {f(c.dt, 4)}</span>
              <i
                style={{
                  width: `${Math.min(100, (c.err / Math.max(...convergence.map((x) => x.err), 1e-9)) * 100)}%`,
                }}
              />
              <b>{c.err.toExponential(2)} m</b>
            </div>
          ))}
        </article>
        <article className="card">
          <div className="card-title">
            <span>Error graph</span>
            <small>method · absolute range error</small>
          </div>
          <div className="error-graph">
            {errorRows.map((r) => (
              <div key={r.m}>
                <i
                  style={{
                    height: `${Math.max(0, (r.range / Math.max(...errorRows.map((x) => x.range), 1e-9)) * 100)}%`,
                  }}
                />
                <span>{r.m.replace("Improved ", "Imp. ")}</span>
              </div>
            ))}
          </div>
        </article>
        <article className="card">
          <div className="card-title">
            <span>Sensitivity</span>
            <small>RK4 · speed variation</small>
          </div>
          {sensitivity.map((s) => (
            <div className="mini-row" key={s.speed}>
              <span>{f(s.speed)} m/s</span>
              <b>{f(s.range)} m</b>
            </div>
          ))}
        </article>
        <article className="card">
          <div className="card-title">
            <span>Golden-section check</span>
            <small>cricket · fixed speed {f(config.speed)} m/s</small>
          </div>
          <p className="result">
            <b>{f(best.angle)}°</b> estimated maximum · {f(best.range)} m
          </p>
          <div className="mini-row">
            <span>search bracket</span>
            <b>5°–80° · RK4 at 0.01 s</b>
          </div>
        </article>
      </div>
      <div className="formula card">
        <strong>Working formula</strong>
        <code>v̇ = −(ρ Cᴅ A / 2m) |v − w| (v − w),　ẏ = vᵧ,　ẋ = vₓ</code>
        <p>
          {active === "Euler"
            ? "Euler · s₁ = s₀ + h f(s₀)"
            : active === "Improved Euler"
              ? "Heun · predict q = s₀ + h f(s₀), then s₁ = s₀ + h [f(s₀) + f(q)] / 2"
              : "RK4 · k₁ = f(s₀), k₂ = f(s₀ + hk₁/2), k₃ = f(s₀ + hk₂/2), k₄ = f(s₀ + hk₃). Combine s₁ = s₀ + h(k₁ + 2k₂ + 2k₃ + k₄)/6."}
        </p>
        <p>
          First interval · vₓ = {f(config.speed)} cos({f(config.angle)}°) ={" "}
          {f(pts[0].vx, 4)} m/s. At {f(pts[1].t, 5)} s the horizontal
          displacement is {f(pts[1].x, 5)} m. The final interval is shortened at
          ground contact.
        </p>
        <details>
          <summary>First step · derivative values</summary>
          <table>
            <thead>
              <tr>
                <th>Stage</th>
                <th>vx (m/s)</th>
                <th>vy (m/s)</th>
                <th>ax (m/s²)</th>
                <th>ay (m/s²)</th>
              </tr>
            </thead>
            <tbody>
              {firstStages(config, active, pts[1].t).map((v, i) => (
                <tr key={i}>
                  <td>k{i + 1}</td>
                  {v.map((n, j) => (
                    <td key={j}>{f(n, 5)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
      <Datasets />
      <p className="report">
        All errors above compare against a 0.001 s RK4 reference. They measure
        numerical differences, not physical accuracy.
      </p>
    </section>
  );
}
