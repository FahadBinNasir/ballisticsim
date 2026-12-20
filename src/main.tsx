import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Bookmark,
  Box,
  ChartSpline,
  History,
  Info,
  Wind,
  SlidersHorizontal,
} from "lucide-react";
import Ground from "./Ground";
import Information from "./Information";
import Analysis from "./Analysis";
import Records, { type Run } from "./Records";
import { simulate, minimumSpeed, solveDetailed, type Config } from "./physics";
import { ball } from "./data.json";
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
const methods = ["Euler", "Improved Euler", "RK4"],
  colors = ["#ffbc94", "#ffdf55", "#70efff"];
function Field({
  label,
  value,
  min,
  max,
  unit,
  change,
  defaultValue,
  disabled = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  change: (v: number) => void;
  defaultValue: number;
  disabled?: boolean;
}) {
  const [draft, D] = useState<string | null>(null);
  const bad = draft !== null && (!draft.trim() || +draft < min || +draft > max);
  return (
    <div className="field">
      <div className="row">
        <span>{label}</span>
        {value !== defaultValue && !disabled && (
          <button
            className="undo"
            title={"Reset " + label + " to " + defaultValue}
            onClick={() => {
              change(defaultValue);
              D(null);
            }}
          >
            <RotateCcw size={14} />
          </button>
        )}
        <div className="entry">
          <input
            type="number"
            min={min}
            max={max}
            disabled={disabled}
            aria-label={label}
            aria-invalid={bad}
            step="any"
            value={draft ?? +value.toFixed(6)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const v = e.target.value;
              D(v);
              if (v && +v >= min && +v <= max) change(+v);
            }}
            onBlur={() => {
              if (!bad) D(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") D(null);
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          {unit}
        </div>
      </div>
      {bad && (
        <small role="alert">
          Enter {min} to {max}. Current result uses {+value.toFixed(5)}.{" "}
          <button onClick={() => D(null)}>Revert</button>
        </small>
      )}
      <input
        disabled={disabled}
        aria-label={label + " slider"}
        type="range"
        min={min}
        max={max}
        step="any"
        value={value}
        style={
          {
            "--fill": (100 * (value - min)) / (max - min) + "%",
          } as React.CSSProperties
        }
        onChange={(e) => {
          D(null);
          change(+Number(e.target.value).toFixed(2));
        }}
      />
    </div>
  );
}
function App() {
  const [close, Close] = useState(false);
  const dialog = React.useRef<HTMLDialogElement>(null);
  const [page, P] = useState("Simulator"),
    [c, C] = useState(initial),
    [target, T] = useState<number | null>(null),
    [method, Method] = useState("RK4"),
    [side, S] = useState(false),
    [fixed, F] = useState(false),
    [science, G] = useState(true),
    [compare, A] = useState(false),
    [play, B] = useState(false),
    [p, U] = useState(0),
    [rate, Rate] = useState(1),
    [name, N] = useState(""),
    [msg, M] = useState(""),
    [status, Status] = useState(""),
    [drawer, Drawer] = useState(false),
    [version, V] = useState(0),
    [pending, Pending] = useState(false);
  const [runs, H] = useState<Run[]>(() => {
    try {
      return JSON.parse(localStorage.runs || "[]");
    } catch {
      return [];
    }
  });
  const inverse = target !== null;
  const [manual, Manual] = useState(false);
  const [windOn, WindOn] = useState(false);
  const [direction, Direction] = useState(1);
  const automatic = inverse && !manual;
  const conditions = useMemo(
    () => ({ ...c, wind: c.cd && (!inverse || windOn) ? c.wind : 0 }),
    [c, inverse, windOn],
  );
  const calm = useMemo(
    () =>
      target !== null && conditions.wind
        ? manual
          ? solveDetailed({ ...conditions, wind: 0 }, target, method)
          : minimumSpeed({ ...conditions, wind: 0 }, target, method)
        : null,
    [conditions, method, target, manual],
  );

  const solver = useMemo(
    () =>
      target === null
        ? null
        : manual
          ? solveDetailed(conditions, target, method)
          : minimumSpeed(conditions, target, method),
    [conditions, target, method, manual],
  );
  const valid = !inverse || !!solver;
  const config = useMemo(
    () =>
      solver
        ? {
            ...conditions,
            speed: solver.speed,
            angle: "angle" in solver ? Number(solver.angle) : conditions.angle,
          }
        : conditions,
    [conditions, solver],
  );
  const r = useMemo(() => simulate(config, method), [config, method]);
  const others = useMemo(
    () =>
      compare
        ? methods.flatMap((m, i) =>
            m === method
              ? []
              : [{ points: simulate(config, m).points, color: colors[i] }],
          )
        : [],
    [config, method, compare],
  );
  useEffect(() => {
    B(false);
    U(0);
    M("");
  }, [config, target, method]);
  useEffect(() => {
    B(false);
    Drawer(false);
  }, [page]);
  useEffect(() => {
    if (!play) return;
    let id = 0,
      start = performance.now(),
      base = p >= 1 ? 0 : p;
    function tick(now: number) {
      const next = Math.min(1, base + ((now - start) * rate) / 1000 / r.time);
      U(next);
      if (next < 1) id = requestAnimationFrame(tick);
      else B(false);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [play, r, rate]);
  useEffect(() => {
    fetch("/api/runs")
      .then((a) => a.json())
      .then((items: Run[]) => {
        if (Array.isArray(items))
          H((old) =>
            Array.from(
              new Map([...old, ...items].map((x) => [x.date, x])).values(),
            )
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 100),
          );
      })
      .catch(() => Status("Local history only. Cloud history is unavailable."));
  }, []);
  function store(list: Run[]) {
    H(list);
    try {
      localStorage.runs = JSON.stringify(list);
    } catch {
      Status("Browser storage unavailable.");
    }
  }
  async function save() {
    if (!valid || pending) return;
    const item = {
      c: config,
      automatic,
      name: name.trim(),
      date: new Date().toISOString(),
      method,
      target,
      range: r.range,
      time: r.time,
      peak: r.peak,
    };
    const last = runs[0];
    if (
      last &&
      JSON.stringify({ ...last, date: "" }) ===
        JSON.stringify({ ...item, date: "" })
    ) {
      M("Already saved");
      return;
    }
    Pending(true);
    store([item, ...runs].slice(0, 100));
    M("Saved locally");
    try {
      const a = await fetch("/api/runs", {
        method: "POST",
        body: JSON.stringify(item),
      });
      if (a.status === 201) {
        M("Saved");
        Status("");
      } else throw Error();
    } catch {
      M("Saved locally · cloud unavailable");
    } finally {
      Pending(false);
    }
  }
  async function remove(x?: Run) {
    const list = x ? runs.filter((i) => i.date !== x.date) : [];
    try {
      const a = await fetch("/api/runs", {
        method: "DELETE",
        body: JSON.stringify(x ? { date: x.date } : { all: true }),
      });
      if (!a.ok) throw Error();
      Status("History updated.");
    } catch {
      if (
        location.hostname !== "localhost" &&
        location.hostname !== "127.0.0.1"
      ) {
        Status("Could not update cloud history. Please retry.");
        return;
      }
      Status("Local history updated.");
    }
    store(list);
    M("");
  }
  function restore(x?: Run) {
    C(x ? x.c : { ...initial });
    Method(x?.method || "RK4");
    N(x?.name || "");
    T(x?.target ?? null);
    Manual(x?.target != null && !x.automatic);
    WindOn(!!x?.c.wind);
    Direction((x?.c.wind || 0) < 0 ? -1 : 1);
    V((v) => v + 1);
    P("Simulator");
    B(false);
    U(0);
    M("");
    if (!x) {
      S(false);
      Close(false);
      F(false);
      Rate(1);
      A(false);
      G(true);
    }
  }
  function field(
    k: keyof Config,
    label: string,
    min: number,
    max: number,
    unit: string,
  ) {
    return (
      <Field
        key={k + version}
        {...{ label, min, max, unit }}
        value={c[k]}
        defaultValue={initial[k]}
        disabled={k === "wind" && !c.cd}
        change={(v) => C({ ...c, [k]: v })}
      />
    );
  }
  const time = p * r.time,
    idx = Math.max(
      1,
      r.points.findIndex((x) => x.t >= time - 1e-9),
    ),
    a = r.points[idx - 1],
    b = r.points[idx],
    fraction = (time - a.t) / (b.t - a.t);
  const live = (k: "x" | "y" | "vx" | "vy") => a[k] + (b[k] - a[k]) * fraction;
  const fail = (
    <div className="fail">
      <h2>Target outside the solved range</h2>
      <p>
        No solution found for {target?.toFixed(2)} m within 0.1–80 m/s{" "}
        {automatic ? "and 5–80°" : "at " + c.angle + "°"}. Try a different
        distance or adjust the conditions.
      </p>
      <button
        onClick={() => {
          P("Simulator");
          Drawer(true);
        }}
      >
        Edit settings
      </button>
    </div>
  );
  const bLast = r.points.at(-1)!;
  const numerical = (
    <>
      {" "}
      <label>
        Method
        <select
          aria-label="Method"
          value={method}
          onChange={(e) => Method(e.target.value)}
        >
          {methods.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      <label>
        Time step
        <select
          aria-label="Time step"
          value={c.dt}
          onChange={(e) => C({ ...c, dt: +e.target.value })}
        >
          {[0.01, 0.025, 0.05, 0.1, 0.2].map((x) => (
            <option key={x} value={x}>
              {x} s
            </option>
          ))}
        </select>
      </label>
    </>
  );
  const stats = inverse
    ? [
        ["Required speed", config.speed, "m/s"],
        ["Launch angle", config.angle, "°"],
        ["Flight time", r.time, "s"],
        ["First landing", r.range, "m"],
      ]
    : [
        ["First landing", r.range, "m"],
        ["Peak height", r.peak, "m"],
        ["Flight time", r.time, "s"],
        [
          "Landing speed",
          Math.hypot(r.points.at(-1)!.vx, r.points.at(-1)!.vy),
          "m/s",
        ],
      ];
  return (
    <>
      <header>
        <strong>
          <i className="ball" />
          BallisticSim
        </strong>
        <nav>
          {["Simulator", "Analysis", "History", "Information"].map((x, i) => (
            <button
              key={x}
              aria-current={page === x ? "page" : undefined}
              className={page === x ? "active" : ""}
              onClick={() => P(x)}
            >
              {React.createElement([Box, ChartSpline, History, Info][i], {
                size: 17,
              })}
              {x}
            </button>
          ))}
        </nav>
        <small>Cricket flight lab</small>
      </header>
      <main>
        {page === "Information" ? (
          <Information />
        ) : page === "History" ? (
          <Records
            {...{ runs, restore, remove, status }}
            open={() => P("Simulator")}
          />
        ) : page === "Analysis" ? (
          valid ? (
            <Analysis {...{ config, method, target, solver }} />
          ) : (
            fail
          )
        ) : (
          <div className="layout">
            <aside className={drawer ? "open" : ""}>
              <div className="row">
                <h2>
                  <SlidersHorizontal size={18} /> Flight settings
                </h2>
                <button title="Reset all settings" onClick={() => restore()}>
                  <RotateCcw size={17} />
                </button>
                <button className="mobile" onClick={() => Drawer(false)}>
                  Done
                </button>
              </div>
              <div className="toggle">
                {["Forward", "Reverse"].map((x, i) => (
                  <button
                    key={x}
                    className={inverse === !!i ? "active" : ""}
                    onClick={() => {
                      if (!!i === inverse) return;
                      if (i) {
                        Manual(false);
                        WindOn(!!conditions.wind);
                        Direction(c.wind < 0 ? -1 : 1);
                        T(Math.max(0.001, r.range));
                      } else {
                        C(config);
                        T(null);
                      }
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {inverse ? (
                <Field
                  key={"target" + version}
                  label="Landing distance"
                  min={0.001}
                  max={700}
                  unit="m"
                  value={target}
                  defaultValue={60}
                  change={T}
                />
              ) : (
                field("speed", "Initial speed", 0.1, 80, "m/s")
              )}
              {inverse ? (
                <div className="reverse">
                  <p>
                    {automatic
                      ? "Find the lowest launch speed and its angle."
                      : "Calculate speed at your chosen angle."}
                  </p>
                  <label>
                    Include wind
                    <input
                      type="checkbox"
                      disabled={!c.cd}
                      checked={windOn && !!c.cd}
                      onChange={(e) => {
                        WindOn(e.target.checked);
                        C({
                          ...c,
                          wind: e.target.checked
                            ? direction * (Math.abs(c.wind) || 5)
                            : 0,
                        });
                      }}
                    />
                  </label>
                  {!c.cd ? (
                    <small>Wind has no effect with drag disabled.</small>
                  ) : windOn ? (
                    <>
                      <Field
                        label="Wind speed"
                        unit="m/s"
                        value={Math.abs(c.wind)}
                        min={0}
                        max={10}
                        defaultValue={5}
                        change={(v) => C({ ...c, wind: v * direction })}
                      />
                      <div className="toggle">
                        {["← Headwind", "Tailwind →"].map((l, i) => (
                          <button
                            key={l}
                            className={direction === 2 * i - 1 ? "active" : ""}
                            onClick={() => {
                              Direction(2 * i - 1);
                              C({ ...c, wind: (2 * i - 1) * Math.abs(c.wind) });
                            }}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <small>Still air · Drag remains active</small>
                  )}
                  <small>
                    {c.height} m release · {c.mass} g · {c.diameter} mm · Cd{" "}
                    {c.cd}
                  </small>
                </div>
              ) : (
                <>
                  {field("angle", "Launch angle", 5, 80, "°")}
                  {field("height", "Release height", 0.1, 3, "m")}
                  {field("wind", "Wind speed", -10, 10, "m/s")}
                  <small>
                    {c.cd
                      ? "− Headwind · + Tailwind"
                      : "Wind has no effect with drag disabled."}
                  </small>
                </>
              )}
              <details key={inverse ? "reverse" : "forward"}>
                <summary>
                  {inverse ? "Advanced settings" : "Cricket ball & air"}
                </summary>
                {inverse && (
                  <>
                    <label>
                      Lock launch angle
                      <input
                        type="checkbox"
                        checked={manual}
                        onChange={(e) => {
                          Manual(e.target.checked);
                          C({ ...c, angle: config.angle });
                        }}
                      />
                    </label>
                    {manual && field("angle", "Launch angle", 5, 80, "°")}
                    {field("height", "Release height", 0.1, 3, "m")}
                  </>
                )}
                {field("mass", "Mass", 100, 200, "g")}
                {field("diameter", "Diameter", 55, 85, "mm")}
                {field("cd", "Drag coefficient", 0, 0.7, "")}
                <p>
                  Higher drag increases resistance. 0.45 is illustrative. Set
                  zero for ideal flight.
                </p>
                <p>
                  <a href={ball.source}>MCC men’s ball</a> ·{" "}
                  {ball.mass_g.join("–")} g · circumference{" "}
                  {ball.circumference_mm.join("–")} mm. Other values are
                  experimental.
                </p>
                {inverse && numerical}
              </details>
              {!inverse && numerical}{" "}
              <dialog ref={dialog} className="naming">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    dialog.current?.close();
                    save();
                  }}
                >
                  <h2>Save experiment</h2>
                  <label>Experiment name</label>
                  <input
                    className="runname"
                    placeholder="Experiment name (optional)"
                    aria-label="Experiment name"
                    maxLength={48}
                    value={name}
                    onChange={(e) => {
                      N(e.target.value);
                      M("");
                    }}
                  />
                  <div className="row">
                    <button
                      type="button"
                      onClick={() => dialog.current?.close()}
                    >
                      Cancel
                    </button>
                    <button className="primary">Save</button>
                  </div>
                </form>
              </dialog>
              <button
                disabled={!valid || pending}
                className="primary"
                onClick={() => dialog.current?.showModal()}
              >
                <Bookmark size={16} />
                {msg || "Save experiment"}
              </button>
            </aside>
            <div className={inverse ? "right reverseResults" : "right"}>
              <button className="mobile edit" onClick={() => Drawer(true)}>
                <SlidersHorizontal size={16} />{" "}
                {inverse ? "Reverse" : "Forward"} · Edit settings
              </button>
              {valid ? (
                <>
                  <div className="view">
                    <Ground
                      points={r.points}
                      progress={p}
                      side={side}
                      close={close}
                      fixed={fixed}
                      scientific={science}
                      others={others}
                      picking={inverse}
                      onPick={(x) => {
                        if (inverse)
                          T(
                            Math.max(
                              0.001,
                              Math.min(700, Math.round(x * 100) / 100),
                            ),
                          );
                      }}
                    />
                    <div className="overlay">
                      <span>
                        <Wind size={16} />
                        {!c.cd
                          ? "Drag off"
                          : !conditions.wind
                            ? "Calm"
                            : Math.abs(conditions.wind) +
                              " m/s " +
                              (c.wind > 0 ? "→" : "←")}
                      </span>
                      <div className="camera">
                        {["3D view", "Side view", "Crease"].map((x, i) => (
                          <button
                            key={x}
                            aria-pressed={close ? i === 2 : i === Number(side)}
                            onClick={() => {
                              S(i === 1);
                              Close(i === 2);
                              if (i === 2) {
                                B(false);
                                U(0);
                              }
                            }}
                          >
                            {x}
                          </button>
                        ))}
                      </div>
                    </div>
                    {science && (
                      <div className="tele">
                        Distance {live("x").toFixed(2)} m · Height{" "}
                        {Math.max(0, live("y")).toFixed(2)} m · Speed{" "}
                        {Math.hypot(live("vx"), live("vy")).toFixed(2)} m/s
                      </div>
                    )}
                  </div>
                  <div className="controls">
                    <button
                      title="Restart"
                      onClick={() => {
                        B(false);
                        U(0);
                      }}
                    >
                      <RotateCcw />
                    </button>
                    <button
                      aria-label="Play or pause"
                      onClick={() => {
                        Close(false);
                        B(!play);
                      }}
                    >
                      {play ? <Pause /> : <Play />}
                    </button>
                    <button
                      title="Next step"
                      onClickCapture={() => Close(false)}
                      disabled={p >= 1}
                      onClick={() => {
                        B(false);
                        U(
                          (r.points.find((x) => x.t > time + 1e-8)?.t ??
                            r.time) / r.time,
                        );
                      }}
                    >
                      <StepForward />
                    </button>
                    <input
                      aria-label="Playback"
                      type="range"
                      min="0"
                      max="1"
                      step=".001"
                      value={p}
                      style={{ "--fill": p * 100 + "%" } as React.CSSProperties}
                      onChange={(e) => {
                        B(false);
                        Close(false);
                        U(+e.target.value);
                      }}
                    />
                    <code>
                      {time.toFixed(2)} / {r.time.toFixed(2)} s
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
                  <div className="tools">
                    {[
                      ["Fixed scale", fixed, F],
                      ["Measurements", science, G],
                      ["Compare methods", compare, A],
                    ].map(([label, on, set]) => (
                      <label key={String(label)}>
                        <input
                          type="checkbox"
                          checked={!!on}
                          onChange={(e) =>
                            (set as (v: boolean) => void)(e.target.checked)
                          }
                        />
                        {String(label)}
                      </label>
                    ))}
                  </div>
                  {compare && (
                    <small>
                      Same launch speed · Selected method in white ·{" "}
                      {methods
                        .filter((m) => m !== method)
                        .map(
                          (m) =>
                            m +
                            " " +
                            (m === "Euler"
                              ? "(peach)"
                              : m === "RK4"
                                ? "(cyan)"
                                : "(gold)"),
                        )
                        .join(" · ")}
                    </small>
                  )}
                  <div className="stats">
                    {stats.map(([label, v, u], i) => (
                      <div key={label}>
                        <span>{label}</span>
                        <strong>
                          {inverse && i === 3 && Number(v) < 0.001
                            ? "< 0.001"
                            : Number(v).toFixed(2)}{" "}
                          <em>{u}</em>
                        </strong>
                        {inverse && !i && (
                          <small>{(config.speed * 3.6).toFixed(2)} km/h</small>
                        )}
                      </div>
                    ))}
                  </div>
                  <footer>
                    {inverse
                      ? automatic
                        ? "Pick a distance on the axis to optimize speed and angle."
                        : "Pick a distance on the marked axis. The angle stays fixed."
                      : "Switch to Reverse to target the first bounce."}
                    <b>
                      {method} · {c.dt} s
                    </b>
                  </footer>
                  {solver && (
                    <div className="resultnote">
                      <strong>
                        {automatic ? "Minimum speed estimate" : "Fixed angle"} ·{" "}
                        {config.angle.toFixed(2)}°
                      </strong>{" "}
                      · Peak {r.peak.toFixed(2)} m · Landing speed{" "}
                      {Math.hypot(bLast.vx, bLast.vy).toFixed(2)} m/s · Target
                      error {Math.abs(solver.residual).toExponential(2)} m
                      {calm && (
                        <p>
                          Still air: {calm.speed.toFixed(2)} m/s at{" "}
                          {("angle" in calm
                            ? Number(calm.angle)
                            : config.angle
                          ).toFixed(2)}
                          °. With wind, speed changes by{" "}
                          {(config.speed - calm.speed).toFixed(2)} m/s.
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                fail
              )}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
