# vahikIn frontend pilot

Next.js App Router frontend at `D:\VaahikIN`. All visible operational records are fictional and labeled as a synthetic demo tenant.

## Run locally

```powershell
cd D:\VaahikIN
npm install
npm run dev
```

Open `http://localhost:3000`. The map uses MapLibre GL JS and its public demo style endpoint; reliable operation needs network access. Replace `NEXT_PUBLIC_API_MODE=mock` and configure `NEXT_PUBLIC_API_BASE_URL` only after backend contract approval. Do not use the demo tile endpoint as an assumed commercial service.

## Commands

- `npm run dev` — local development server
- `npm run typecheck` — TypeScript check
- `npm run build` — production build

## Integration notes

The mock adapter is in `lib/api.ts`. The vehicle list shape follows the shared handbook example but is not generated from the backend OpenAPI file. Routes beyond `GET /api/v1/vehicles?limit=50`, authentication, stream contract, deployment target and approved tile provider remain integration dependencies. See [`./docs/frontend-traceability.md`](./docs/frontend-traceability.md).
