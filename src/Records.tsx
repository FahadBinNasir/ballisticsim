import { useState } from "react";
import type { Config } from "./physics";
export type Run = {
  c: Config;
  date: string;
  range: number;
  time: number;
  peak: number;
  name?: string;
  target?: number | null;
  method?: string;
  automatic?: boolean;
};
const values = (x: Run) => [
  x.target == null
    ? "Forward"
    : x.automatic
      ? "Reverse · minimum speed"
      : "Reverse · fixed angle",
  x.target ?? "",
  x.method || "RK4",
  x.c.speed,
  x.c.angle,
  x.c.height,
  x.c.wind,
  x.c.mass,
  x.c.diameter,
  x.c.cd,
  x.c.dt,
  x.range,
  x.peak,
  x.time,
];
const labels = [
  "Mode",
  "Target (m)",
  "Method",
  "Speed (m/s)",
  "Angle (°)",
  "Height (m)",
  "Wind (m/s)",
  "Mass (g)",
  "Diameter (mm)",
  "Drag coefficient",
  "Step (s)",
  "Range (m)",
  "Peak (m)",
  "Time (s)",
];
const show = (n: string | number) =>
  typeof n === "number" ? +n.toFixed(5) : n || "—";
export default function Records({
  runs,
  restore,
  remove,
  open,
  status,
}: {
  runs: Run[];
  restore: (x: Run) => void;
  remove: (x?: Run) => void;
  open: () => void;
  status: string;
}) {
  const [ids, set] = useState<string[]>([]);
  const selected = runs.filter((x) => ids.includes(x.date));
  const csv = [
    ["Name", "Date", ...labels],
    ...runs.map((x) => [x.name || "", x.date, ...values(x)]),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (typeof v === "string"
              ? v.replace(/^([=+@-])/, "'$1").replaceAll('"', '""')
              : v) +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  return (
    <section className="history">
      <div className="row">
        <h2>Saved experiments</h2>
        {runs.length > 0 && (
          <a
            download="runs.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            Export CSV
          </a>
        )}
      </div>
      <p>
        History belongs to this browser. Select up to three flights to compare.{" "}
        {status}
      </p>
      {!runs.length ? (
        <div className="empty">
          <h3>No saved flights yet</h3>
          <button onClick={open}>Open simulator</button>
        </div>
      ) : (
        <>
          {selected.length >= 2 && (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Comparison</th>
                    {selected.map((x, i) => (
                      <th key={x.date}>{x.name || "Flight " + (i + 1)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {labels.map((l, j) => (
                    <tr
                      className={
                        new Set(selected.map((x) => values(x)[j])).size > 1
                          ? "diff"
                          : ""
                      }
                      key={l}
                    >
                      <td>{l}</td>
                      {selected.map((x) => (
                        <td key={x.date}>{show(values(x)[j])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Compare",
                    "Experiment",
                    "Speed",
                    "Range",
                    "Peak",
                    "Time",
                    "Actions",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {runs.map((x) => (
                  <tr key={x.date}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={"Compare " + x.date}
                        checked={ids.includes(x.date)}
                        disabled={selected.length >= 3 && !ids.includes(x.date)}
                        onChange={(e) =>
                          set(
                            e.target.checked
                              ? [...ids, x.date]
                              : ids.filter((i) => i !== x.date),
                          )
                        }
                      />
                    </td>
                    <td>
                      <details>
                        <summary>
                          {x.name || "Cricket flight"} · {x.method || "RK4"}
                          <br />
                          <small>{new Date(x.date).toLocaleString()}</small>
                        </summary>
                        {values(x).map((v, i) => (
                          <div key={i}>
                            {labels[i]} · {show(v)}
                          </div>
                        ))}
                      </details>
                    </td>
                    <td>{x.c.speed.toFixed(2)} m/s</td>
                    <td>{x.range.toFixed(2)} m</td>
                    <td>{x.peak.toFixed(2)} m</td>
                    <td>{x.time.toFixed(2)} s</td>
                    <td>
                      <div className="row">
                        <button onClick={() => restore(x)}>Restore</button>
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                "Delete this experiment from this browser and its cloud history?",
                              )
                            )
                              remove(x);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={() => {
              if (
                confirm(
                  "Clear all experiments for this browser, including cloud records?",
                )
              )
                remove();
            }}
          >
            Clear history
          </button>
        </>
      )}
    </section>
  );
}
