import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Play,
  Pause,
  RotateCcw,
  Bookmark,
  Download,
  MoveHorizontal,
  MoveVertical,
  Timer,
  Gauge,
  MousePointer2,
  Wind,
  SlidersHorizontal,
  Box,
  ChartSpline,
  History,
} from "lucide-react";
import Ground from "./Ground";
import Analysis from "./Analysis";
import { simulate, solve, type Config } from "./physics";
import "./style.css";
const initial = {
  speed: 31,
  angle: 35,
  height: 1.5,
  mass: 156,
  diameter: 72,
  wind: 0,
  cd: 0.45,
  dt: 0.05,
};
type Run = {
  c: Config;
  date: string;
  range: number;
  time: number;
  peak: number;
};
function Field({
  label,
  min,
  max,
  step,
  value,
  unit,
  change,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit: string;
  change: (v: number) => void;
}) {
  const [draft, set] = useState<string | null>(null);
  function finish() {
    if (draft !== null && draft.trim() && Number.isFinite(+draft))
      change(Math.min(max, Math.max(min, +draft)));
    set(null);
  }
  return (
    <div className="field">
      <div className="row">
        <span>{label}</span>
        <div className="entry">
          <input
            aria-label={label}
            type="number"
            min={min}
            max={max}
            step="any"
            value={draft ?? +value.toFixed(4)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const v = e.target.value;
              set(v);
              if (v && +v >= min && +v <= max) change(+v);
            }}
            onBlur={finish}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          {unit}
        </div>
      </div>
      <input
        type="range"
        style={
          {
            "--fill": (100 * (value - min)) / (max - min) + "%",
          } as React.CSSProperties
        }
        aria-label={label + " slider"}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(+e.target.value)}
      />
    </div>
  );
}
const tabs = [Box, ChartSpline, History];
const icons = [MoveHorizontal, MoveVertical, Timer, Gauge];
function App() {
  const [rate, Rate] = useState(1);
  const [page, P] = useState("Simulator"),
    [c, C] = useState(initial),
    [target, T] = useState(60),
    [inverse, I] = useState(false),
    [side, S] = useState(false),
    [play, B] = useState(false),
    [p, U] = useState(0),
    [runs, H] = useState<Run[]>(() => JSON.parse(localStorage.runs || "[]")),
    [msg, M] = useState("");
  const speed = useMemo(
    () => (inverse ? solve(c, target) : c.speed),
    [inverse, c, target],
  );
  const config = useMemo(() => ({ ...c, speed: speed ?? c.speed }), [c, speed]);
  const r = useMemo(() => simulate(config), [config]);
  useEffect(() => {
    B(false);
    U(0);
    M("");
  }, [c, target, inverse, page]);
  useEffect(() => {
    if (!play) return;
    let id = 0,
      start = performance.now(),
      base = p >= 1 ? 0 : p;
    function tick(now: number) {
      let next = Math.min(1, base + ((now - start) * rate) / 1000 / r.time);
      U(next);
      if (next < 1) id = requestAnimationFrame(tick);
      else B(false);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [play, r, rate]);
  function slider(
    k: keyof Config,
    label: string,
    min: number,
    max: number,
    step: number,
    unit: string,
  ) {
    return (
      <Field
        key={k}
        {...{ label, min, max, step, unit }}
        value={c[k]}
        change={(v) => C({ ...c, [k]: v })}
      />
    );
  }
  async function save() {
    const item = {
        c: config,
        date: new Date().toISOString(),
        range: r.range,
        time: r.time,
        peak: r.peak,
      },
      list = [item, ...runs].slice(0, 100);
    localStorage.runs = JSON.stringify(list);
    H(list);
    M("Saved locally");
    try {
      const res = await fetch("/api/runs", {
        method: "POST",
        body: JSON.stringify(item),
      });
      if (res.status === 201) M("Saved");
    } catch {}
  }
  useEffect(() => {
    fetch("/api/runs")
      .then((a) => a.json())
      .then((items: Run[]) => {
        if (Array.isArray(items))
          H((old) =>
            Array.from(
              new Map([...old, ...items].map((x) => [x.date, x])).values(),
            ).sort((a, b) => b.date.localeCompare(a.date)),
          );
      })
      .catch(() => {});
  }, []);
  const csv = [
    "date,speed_m_s,angle_deg,height_m,mass_g,diameter_mm,wind_m_s,cd,step_s,range_m,time_s,peak_m",
    ...runs.map(({ date, c, range, time, peak }) =>
      [
        date,
        c.speed,
        c.angle,
        c.height,
        c.mass,
        c.diameter,
        c.wind,
        c.cd,
        c.dt,
        range,
        time,
        peak,
      ].join(","),
    ),
  ].join("\n");
  return (
    <>
      <header>
        <strong>
          <i className="ball" /> BallisticSim
        </strong>
        <nav>
          {["Simulator", "Analysis", "History"].map((x, i) => (
            <button
              key={x}
              className={page === x ? "active" : ""}
              onClick={() => P(x)}
            >
              {React.createElement(tabs[i], { size: 17 })}
              {x}
            </button>
          ))}
        </nav>
        <small>Cricket flight lab</small>
      </header>
      <main>
        {page === "Analysis" ? (
          <Analysis config={config} />
        ) : page === "History" ? (
          <section className="history">
            <div className="row">
              <h2>Saved experiments</h2>
              {runs.length > 0 && (
                <a
                  download="runs.csv"
                  href={
                    "data:text/csv;charset=utf-8," + encodeURIComponent(csv)
                  }
                >
                  <Download size={16} /> Export CSV
                </a>
              )}
            </div>
            {runs.length === 0 ? (
              <div className="empty">
                <History size={32} />
                <h3>No saved flights yet</h3>
                <p>
                  Save a flight in the simulator to compare its results here.
                </p>
                <button onClick={() => P("Simulator")}>Open simulator</button>
              </div>
            ) : (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Saved",
                        "Speed",
                        "Angle",
                        "Wind",
                        "Range",
                        "Peak",
                        "Flight time",
                        "",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((x) => (
                      <tr key={x.date}>
                        <td>{new Date(x.date).toLocaleString()}</td>
                        <td>{x.c.speed.toFixed(2)} m/s</td>
                        <td>{x.c.angle}°</td>
                        <td>{x.c.wind} m/s</td>
                        <td>{x.range.toFixed(2)} m</td>
                        <td>{x.peak.toFixed(2)} m</td>
                        <td>{x.time.toFixed(2)} s</td>
                        <td>
                          <button
                            onClick={() => {
                              I(false);
                              C(x.c);
                              P("Simulator");
                            }}
                          >
                            Restore
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <div className="layout">
            <aside>
              <div className="row">
                <h2>
                  <SlidersHorizontal size={19} /> Flight settings
                </h2>
                <button
                  title="Reset"
                  onClick={() => {
                    C({ ...initial });
                    I(false);
                    T(60);
                    S(false);
                    Rate(1);
                  }}
                >
                  <RotateCcw size={16} />
                </button>
              </div>
              <div className="toggle">
                {["Forward", "Find speed"].map((x, i) => (
                  <button
                    key={x}
                    className={inverse === !!i ? "active" : ""}
                    onClick={() => I(!!i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {inverse ? (
                <Field
                  label="Landing distance"
                  min={2}
                  max={120}
                  step={0.1}
                  value={target}
                  unit="m"
                  change={T}
                />
              ) : (
                slider("speed", "Initial speed", 0.1, 80, 0.1, "m/s")
              )}
              {slider("angle", "Launch angle", 5, 80, 1, "°")}
              {slider("height", "Release height", 0.1, 3, 0.1, "m")}
              {slider("wind", "Wind speed", -10, 10, 0.5, "m/s")}
              <details>
                <summary>Cricket ball & air</summary>
                {slider("mass", "Mass", 100, 200, 1, "g")}
                {slider("diameter", "Diameter", 55, 85, 1, "mm")}
                {slider("cd", "Drag coefficient", 0, 0.7, 0.01, "")}
                <p>
                  Set drag to zero for ideal flight. Positive wind follows the
                  ball.
                </p>
              </details>
              <label>
                Time step
                <select
                  value={c.dt}
                  onChange={(e) => C({ ...c, dt: +e.target.value })}
                >
                  {[0.01, 0.025, 0.05, 0.1, 0.2].map((x) => (
                    <option value={x} key={x}>
                      {x} s
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="primary"
                disabled={speed === null}
                onClick={save}
              >
                <Bookmark size={16} />
                {msg || "Save experiment"}
              </button>
            </aside>
            <div className="right">
              <div className="view">
                {speed === null ? (
                  <p>
                    No solution up to 80 m/s. Reduce distance or change the
                    angle.
                  </p>
                ) : (
                  <Ground
                    points={r.points}
                    progress={p}
                    side={side}
                    onPick={(x) => {
                      I(true);
                      T(Math.max(2, Math.min(120, Math.round(x * 10) / 10)));
                    }}
                  />
                )}
                <div className="overlay">
                  <span>
                    <Wind size={16} />{" "}
                    {c.wind === 0
                      ? "Calm"
                      : Math.abs(c.wind) +
                        " m/s " +
                        (c.wind > 0 ? "tailwind" : "headwind")}
                  </span>
                  <div className="camera">
                    {["3D view", "Side view"].map((x, i) => (
                      <button
                        key={x}
                        aria-pressed={side === !!i}
                        onClick={() => S(!!i)}
                      >
                        {x}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="controls">
                <button
                  disabled={speed === null}
                  aria-label="Play or pause"
                  onClick={() => B(!play)}
                >
                  {play ? <Pause /> : <Play />}
                </button>
                <input
                  aria-label="Playback"
                  style={{ "--fill": p * 100 + "%" } as React.CSSProperties}
                  type="range"
                  min="0"
                  max="1"
                  step=".001"
                  value={p}
                  onChange={(e) => {
                    B(false);
                    U(+e.target.value);
                  }}
                />
                <code>
                  {speed === null
                    ? "—"
                    : (p * r.time).toFixed(2) +
                      " / " +
                      r.time.toFixed(2) +
                      " s"}
                </code>
                <select
                  aria-label="Playback speed"
                  value={rate}
                  onChange={(e) => Rate(+e.target.value)}
                >
                  {[0.25, 0.5, 1, 2].map((v) => (
                    <option key={v} value={v}>
                      {v}×
                    </option>
                  ))}
                </select>
              </div>
              <div className="stats">
                {[
                  ["Range", r.range, "m"],
                  ["Peak height", r.peak, "m"],
                  ["Flight time", r.time, "s"],
                  [
                    inverse ? "Required speed" : "Initial speed",
                    config.speed,
                    "m/s",
                  ],
                ].map(([k, v, u], i) => (
                  <div key={k}>
                    <span>
                      {React.createElement(icons[i], { size: 17 })}
                      {k}
                    </span>
                    <strong>
                      {speed === null ? "—" : Number(v).toFixed(2)} <em>{u}</em>
                    </strong>
                  </div>
                ))}
              </div>
              <footer>
                <MousePointer2 size={16} />
                Select a point on the pitch to find the required speed.
                <b>RK4 · {c.dt} s</b>
              </footer>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
