# BallisticSim

A cricket ball leaves the bat at 31 m/s, 35° above the ground. How far does it travel? Under the default conditions in BallisticSim, the first bounce is **65.34 m** away. Set the drag coefficient to zero and the same shot travels **94.18 m**.

We built this simulator for our Numerical Analysis lab (GSL-321) at Bahria University, Karachi Campus.

![Animated cricket ball flight, with adjustable launch conditions and a 65.34 m landing distance](assets/simulator.svg)

## Try a shot

1. In **Forward**, type a speed and angle or drag the sliders. Press play, then scrub through the flight to inspect the arc.
2. Open **Cricket ball & air** to change the mass, diameter or drag coefficient. Positive wind blows in the direction of the shot.
3. Choose **Reverse** and enter the first landing distance. The app estimates the minimum launch speed across 5–80° and recommends an angle. Wind is optional. Still air retains drag. Use **Advanced settings** to lock the angle or adjust the experiment.
4. Save a run, change one setting and save again. **History** lets you restore runs and export the comparison as CSV.

## Run locally

Use Node.js 24 and npm. The simulator works locally without a Cloudflare account.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Local history is stored in the browser.

| Command | Purpose |
| --- | --- |
| `npm test` | Check flight distances, the inverse solver and an unreachable target |
| `python check.py` | Compare the Python RK4 calculation with the analytic result for flight without drag |
| `npx tsc --noEmit` | Check the TypeScript source |
| `npm run build` | Build the website in `dist/` |

## What the analysis shows

Try changing the time step from 0.2 s to 0.01 s. **Analysis** compares Euler, Improved Euler and RK4 with a separate RK4 run at 0.001 s. The differences show how the numerical methods behave as the time step changes. They do not measure agreement with a real shot.

![Animated trajectory comparison with numerical errors and cricket data](assets/analysis.svg)

The [flight model](src/physics.ts) uses gravity of 9.80665 m/s², air density of 1.225 kg/m³ and quadratic drag relative to a constant horizontal wind. It refines the first ground crossing by bisecting the final time step with the selected integrator. The default drag coefficient of 0.45 is an example value. Spin, swing and motion after the bounce are outside the model. The 3D view enlarges the ball for visibility.

### Data sources

- [HawkeyeStats](https://github.com/alittlefitness/HawkeyeStats) provides the women’s IPL bowling summary. We kept 1,992 records with positive speed and finite pitch coordinates. Choose a bowling style to inspect its aggregate measurements. The raw match files are not published here.
- [Cricket-Synth](https://huggingface.co/datasets/Ranvin36/cricket-synth) provides the interpolation example. We use heights from three nearby pre-bounce frames from one of eight selectable clips to estimate a hidden height, then compare it with the synthetic value.

## README animations

The two SVG previews loop through a sample flight. They use the same [simulation code](src/physics.ts) as the dashboard and respect reduced-motion preferences. Run `node build-previews.mjs` with Node.js 24 to regenerate them.

## Cloudflare deployment

The React and Three.js client runs the calculations in the browser. The Worker uses D1 for saved runs and identifies each browser with a cookie. Clearing the cookie disconnects that browser from its previous server history.

1. Sign in with `npx wrangler login` and create the database with `npx wrangler d1 create ballisticsim`.
2. For a separate deployment, replace the production database ID in [wrangler.toml](wrangler.toml) with the returned ID. Keep the binding named `DB`.
3. Apply [schema.sql](schema.sql) and deploy.

```sh
npx wrangler d1 execute ballisticsim --remote --file=schema.sql
npm run build
npx wrangler deploy
```
