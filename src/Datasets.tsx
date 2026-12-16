import { useState } from "react";
import { stats, clips } from "./data.json";
export default function Datasets() {
  const [style, S] = useState(0),
    [clip, C] = useState(0),
    [i, I] = useState(2);
  const [, count, v, y] = stats[style],
    { frames, id } = clips[clip],
    [frame, t, z] = frames[i];
  const samples = frames.slice(i - 2, i + 2).filter((x) => x[0] !== frame);
  const estimate = samples.reduce(
    (sum, a) =>
      sum +
      a[2] *
        samples.reduce(
          (k, b) => (a === b ? k : (k * (t - b[1])) / (a[1] - b[1])),
          1,
        ),
    0,
  );
  return (
    <section className="examples">
      <h2>Data lab</h2>
      <p>
        These examples use independent datasets. They don’t measure the accuracy
        of your simulated shot.
      </p>
      <div className="pair">
        <div>
          <h3>Recorded bowling speeds</h3>
          <label>
            Women’s IPL · Bowling style{" "}
            <select value={style} onChange={(e) => S(+e.target.value)}>
              {stats.map(([name], n) => (
                <option key={name} value={n}>
                  {String(name).replaceAll("_", " ").toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <h2>{Number(v).toFixed(2)} m/s</h2>
          <p>
            Mean speed over {count.toLocaleString()} deliveries. Mean pitch Y
            coordinate {Number(y).toFixed(2)} m.
          </p>
          <a href="https://github.com/alittlefitness/HawkeyeStats">
            HawkeyeStats · match observations
          </a>
        </div>
        <div>
          <h3>Estimate a missing height</h3>
          <label>
            Delivery{" "}
            <select
              value={clip}
              onChange={(e) => {
                C(+e.target.value);
                I(2);
              }}
            >
              {clips.map((x, j) => (
                <option key={x.id} value={j}>
                  {j + 1}
                </option>
              ))}
            </select>
          </label>{" "}
          <label>
            Hide frame{" "}
            <select value={i} onChange={(e) => I(+e.target.value)}>
              {frames.slice(2, -1).map((x, j) => (
                <option key={j} value={j + 2}>
                  {x[0]}
                </option>
              ))}
            </select>
          </label>
          <p>
            Lagrange interpolation using frames{" "}
            {samples.map((x) => x[0]).join(", ")} at {t.toFixed(4)} s
          </p>
          <strong>
            {estimate.toFixed(6)} m estimated · {z.toFixed(6)} m recorded
          </strong>
          <p>Absolute error {Math.abs(z - estimate).toExponential(3)} m</p>
          <details>
            <summary>Known heights and formula</summary>
            {samples.map(([n, time, h]) => (
              <p key={n}>
                Frame {n} · {time} s · {h} m
              </p>
            ))}
            P(t) = Σ zᵢ ∏ⱼ≠ᵢ (t − tⱼ)/(tᵢ − tⱼ)
          </details>
          <a
            href={
              "https://huggingface.co/datasets/Ranvin36/cricket-synth/blob/main/out/labels/" +
              id +
              ".json"
            }
          >
            Cricket-Synth · synthetic frame {frame}
          </a>
        </div>
      </div>
    </section>
  );
}
