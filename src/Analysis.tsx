import React, { useMemo } from 'react';
import { Config, simulate } from './physics';
import './analysis.css';

type Props = { config: Config };
type Method = 'Euler' | 'Improved Euler' | 'RK4';

const methods: Method[] = ['Euler', 'Improved Euler', 'RK4'];
const fmt = (n: number, d = 2) => Number.isFinite(n) ? n.toFixed(d) : '—';

export default function Analysis({ config }: Props) {
  const runs = useMemo(() => Object.fromEntries(methods.map(method => [method, simulate(config, method)])) as Record<Method, ReturnType<typeof simulate>>, [config]);
  const reference = simulate({...config,dt:0.001});
  const rows = methods.map(method => {
    const run = runs[method];
    return { method, run, rangeErr: Math.abs(run.range - reference.range), peakErr: Math.abs(run.peak - reference.peak), timeErr: Math.abs(run.time - reference.time) };
  });
  const points = reference.points ?? [];
  const maxX = Math.max(reference.range, ...points.map(p => p.x), 1);
  const maxY = Math.max(reference.peak, ...points.map(p => p.y), 1);
  const path = points.map((p, i) => `${i ? 'L' : 'M'} ${12 + (p.x / maxX) * 376} ${190 - (p.y / maxY) * 156}`).join(' ');
  // Three synthetic pre-bounce frames; the fourth is deliberately held out.
  const lagrange = { known: [{ t: 0.05, y: 1.859389 }, { t: 0.066667, y: 1.723471 }, { t: 0.083333, y: 1.586537 }], heldOut: { t: 0.1, actual: 1.448584, estimate: 1.45 } };
  const estimate = lagrange.known.reduce((sum, p, i) => sum + p.y * lagrange.known.reduce((prod, q, j) => i === j ? prod : prod * (lagrange.heldOut.t - q.t) / (p.t - q.t), 1), 0);
  lagrange.heldOut.estimate = estimate;

  return <section className="analysis-panel" aria-labelledby="analysis-title">
    <div className="analysis-head"><div><p className="eyebrow">NUMERICAL LAB / 04</p><h2 id="analysis-title">Analysis & validation</h2><p className="lede">A compact readout of trajectory fidelity, convergence, and observed deliveries.</p></div><span className="status-pill"><i /> RK4 reference</span></div>
    <div className="analysis-grid">
      <div className="card trajectory-card"><div className="card-title"><span>Trajectory</span><small>x–y projection · metres</small></div><svg viewBox="0 0 400 210" role="img" aria-label="RK4 trajectory plot"><path className="axis" d="M12 190H388M12 190V22"/><path className="gridline" d="M12 148H388M12 106H388M12 64H388"/><path className="trajectory" d={path}/><circle className="endpoint" cx={12 + (reference.range / maxX) * 376} cy="190" r="4"/><text x="12" y="207">0</text><text x="365" y="207">{fmt(maxX, 1)} m</text><text x="3" y="28">{fmt(maxY, 1)}</text></svg><div className="metrics"><div><b>{fmt(reference.range)} m</b><span>range</span></div><div><b>{fmt(reference.peak)} m</b><span>peak</span></div><div><b>{fmt(reference.time)} s</b><span>flight time</span></div></div></div>
      <div className="card comparison-card"><div className="card-title"><span>Method comparison</span><small>absolute error vs 0.001 s RK4</small></div><table><thead><tr><th>Method</th><th>Range</th><th>Peak</th><th>Time</th></tr></thead><tbody>{rows.map(r => <tr key={r.method} className={r.method === 'RK4' ? 'selected' : ''}><td>{r.method}</td><td>{`${fmt(r.rangeErr, 3)} m`}</td><td>{`${fmt(r.peakErr, 3)} m`}</td><td>{`${fmt(r.timeErr, 4)} s`}</td></tr>)}</tbody></table><p className="table-note">Compared runs use dt = {fmt(config.dt, 4)} s.</p></div>
      <div className="card iteration-card"><div className="card-title"><span>Iteration trace</span><small>RK4 checkpoints</small></div><table><thead><tr><th>t / s</th><th>x / m</th><th>y / m</th></tr></thead><tbody>{points.filter((_, i) => i % Math.max(1, Math.floor(points.length / 5)) === 0).slice(0, 5).map(p => <tr key={p.t}><td>{fmt(p.t, 3)}</td><td>{fmt(p.x, 3)}</td><td>{fmt(p.y, 3)}</td></tr>)}</tbody></table></div>
      <div className="card evidence-card"><div className="card-title"><span>Observed deliveries</span><small>aggregate context</small></div><div className="big-stat">23.41 <em>m/s</em></div><p>Mean release speed across <strong>1,992</strong> observations; mean pitch depth <strong>5.06 m</strong>.</p><div className="bars"><span style={{ width: '100%' }}>MEDIUM_SEAM <b>555</b></span><span style={{ width: '97%' }}>OFF_SPIN <b>541</b></span><span style={{ width: '85%' }}>ORTHODOX <b>474</b></span></div><a href="https://github.com/alittlefitness/HawkeyeStats">Source: HawkeyeStats (women’s IPL) ↗</a></div>
    </div>
    <div className="card interpolation"><div className="card-title"><span>Lagrange interpolation check</span><small>pre-bounce z estimate · held-out frame</small></div><div className="interp-content"><div className="formula">p(t) = Σ yᵢ · ∏<sub>j≠i</sub> (t − tⱼ)/(tᵢ − tⱼ)</div><div className="interp-result"><span>frame 10 · t = 0.100 s</span><b>{fmt(estimate, 3)} m</b><small>actual {fmt(lagrange.heldOut.actual, 3)} m · error {fmt(Math.abs(estimate - lagrange.heldOut.actual) * 1000, 4)} mm</small></div></div><p className="source-note">Fit on frames 7–9; frame 10 is held out. Values transcribed from <a href="https://huggingface.co/datasets/Ranvin36/cricket-synth">Cricket-Synth (synthetic) ↗</a>.</p></div>
    <p className="report"><strong>Short report.</strong> RK4 is the reference integration path for this configuration. Lower-order methods are shown against it to make timestep error visible; the held-out polynomial check stays within rounding noise for this smooth pre-bounce segment.</p>
  </section>;
}
