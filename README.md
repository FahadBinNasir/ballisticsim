# BallisticSim
Use Node 24. Run npm ci and npm run dev. Build with npm run build. Local history uses browser storage. Run npm test and python check.py for independent checks.

The model uses constant quadratic drag, uniform horizontal wind, gravity 9.80665 m/s² and air density 1.225 kg/m³. Diameter and mass inputs use mm and g. The default drag coefficient 0.45 is illustrative. First contact is linearly interpolated. The fixed-angle bisection solver uses RK4 from 0.1 to 80 m/s. Graphics enlarge the ball. Numerical differences from a 0.001 s reference are not experimental errors.

Analysis uses aggregate data from https://github.com/alittlefitness/HawkeyeStats (women's IPL, 1992 positive speed records with finite pitch positions) and frames 7–10 of extra_200_000000 from https://huggingface.co/datasets/Ranvin36/cricket-synth for synthetic interpolation. No live data calls.

For eventual Cloudflare setup use npx wrangler d1 create ballisticsim, substitute the returned database_id in wrangler.toml, apply npx wrangler d1 execute ballisticsim --remote --file=schema.sql, then npm run build and npx wrangler deploy. No database has been provisioned. D1 uses a per-browser cookie, no account system. Review usage limits before public release.
