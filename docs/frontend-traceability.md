# Frontend requirements traceability

Source of truth: `VaahikIN_03_Frontend_Product_Engineering.pdf`, version 1.0, especially pages 3–20. The shared OpenAPI file and canonical fixtures described by the handbook are not present in this directory. Status refers to the current demo frontend; it does not imply backend or pilot readiness.

## Work packages F01–F06

| ID | Handbook completion meaning | Status | Evidence | Remaining work |
|---|---|---|---|---|
| F01 | Research, information architecture, design system, validated flows and clickable wireframes | Partial | `docs/frontend-design-research.md`, `docs/creative-experience.md`, `app/globals.css`, route shell in `components/fleet-app.tsx` | No dispatcher interviews, clickable wireframe review, or completed contrast audit |
| F02 | Typed app, responsive shell, sign-in, tenant navigation, errors and permissions | Partial | `app/layout.tsx`, `app/login/page.tsx`, `app/app/[...slug]/page.tsx`, `components/fleet-app.tsx` | Demo-only sign-in; no real session, tenant switch, role gates, protected route, session expiry or error recovery |
| F03 | Fleet map and vehicle view with current valid fix, freshness, filters, details, stale/unknown states | Partial | `components/fleet-app.tsx`, `lib/demo.ts`, `lib/api.ts` | No dedicated `/app/vehicles/[id]`; only 20 fixtures; no clustering, source batching, no-fix-specific record, full stale age context, or approved tile provider |
| F04 | Trip/alert workflow, timeline, evidence, acknowledgement/resolution/label and arrival confirmation | Partial | `TripsPage`, `AlertPage`, `AlertEvidence` in `components/fleet-app.tsx` | No trip detail timeline/replay/gap rendering or manual unloading confirmation; alert actions are local-only and not server-confirmed |
| F05 | Device assignment, fleet metadata, routes/geofences, scoped reports/export | Partial | `SettingsPage`, `ReportsPage` in `components/fleet-app.tsx` | Settings are illustrative tables, no CRUD/onboarding/editor/authorization/audit; report filters and approved export not implemented |
| F06 | Accessibility, testing and handoff | Partial | Semantic controls and responsive CSS in `app/globals.css` and `components/fleet-app.tsx`; setup in `README.md` | No automated test suite, manual accessibility audit, performance/usability evidence, security checks, or deployment configuration |

## Verification requirements F-T01–F-T12

| ID | Acceptance area | Status | Evidence / gap |
|---|---|---|---|
| F-T01 | Login/logout, tenant switch and role cache isolation | Not started | No production authentication, tenants, cache or stream |
| F-T02 | 100 trucks, mixed states, search/filter, map/list sync, no `(0,0)` | Partial | 20 fictional records, search/filter and marker selection; 100-record test and automated verification absent |
| F-T03 | Offline/stale freshness, reconnect, late replay, map outage | Partial | Map fallback and stale/offline fixture labels exist; no stream/reconnect/replay test, age-preserving reconnect, or measured recovery |
| F-T04 | Arrival versus manual completion, timeline gaps and notes | Not started | Trip list only; no trip-detail workflow |
| F-T05 | Road stop/gate, alert lifecycle, duplicate prevention and 409 recovery | Partial | Evidence view, local lifecycle and feedback controls; no gate fixture, server persistence, duplicate guard or conflict recovery in UI |
| F-T06 | Device onboarding, reassignment, roles, versioned geofence | Not started | Settings table views only |
| F-T07 | Report denominator, incomplete coverage, date/filter and export authorization | Partial | Unsupported metrics display N/A; no dates, full denominator calculations or authorization |
| F-T08 | Keyboard/focus, non-color status, screen reader, contrast, 200% zoom | Partial | Focus-visible rules and text status exist; no WCAG contrast or assistive-technology audit |
| F-T09 | 1440/768/390 layouts, no overflow, reduced network/CPU, chart alternatives | Partial | Responsive CSS and chart text counts exist; sizes/network/CPU are untested |
| F-T10 | Unauthorized IDs, expired session, PII logging, CSRF/XSS review | Not started | Backend authorization/security review absent |
| F-T11 | 100-vehicle/10-session performance and SSE reconnect measurements | Not started | No measurements or stream implementation; targets are not claimed as achieved |
| F-T12 | 3–5 representative dispatcher task sessions | Not started | No participant testing or results |

## Shared contract and must-pass scenarios

The API types in `lib/api.ts` now follow the handbook page 7 vehicle-list fields and `items`/`next_cursor` response shape. The mock remains incomplete: it is not generated from shared OpenAPI, and trip/alert endpoints remain provisional. The UI does not yet use TanStack Query, tenant-scoped cache keys, SSE invalidation, idempotency keys, expected-version mutations, or backend error envelopes.

| ID | Scenario | Status | Current evidence |
|---|---|---|---|
| I01 | Normal trip through destination and manual completion | Not started | No trip detail/completion workflow |
| I02 | Single explainable 25-minute road-stop warning | Partial | One synthetic long-stop example and evidence copy; no canonical replay fixture or duplicate-alert assertion |
| I03 | Authorized loading-gate stop avoids road alert | Not started | No dedicated gate fixture or policy calculation |
| I04 | Outage/reboot/replay without duplicate or live rewind | Not started | No ingestion or SSE replay path |
| I05 | Bad GPS, unknown clock and gap remain uncertain | Partial | Missing/never-seen state copy exists; no full fixture or quarantine/replay behavior |
| I06 | Power/tamper review without theft assertion | Not started | Event UI absent |
| I07 | Cross-tenant denial without data leak | Not started | No backend auth/tenant model |
| I08 | ML unavailable, rules continue, UI reconnects/refetches | Partial | “Rule-based checks active” label; no ML/runtime or reconnect/refetch behavior |

## Design and safety decisions

- Keep map/list selection synchronized. Map camera movement now requires explicit “Center selected” or “Fit fleet” actions; selection alone does not recenter.
- Keep connectivity, position, motion, trip and alert concepts separate in the API contract. Never infer a stop from missing reports, show a fabricated coordinate, or turn arrival into delivery completion.
- The map uses the public MapLibre demo style in this synthetic starter only. The handbook requires an approved/contracted or self-hosted tile source for the pilot; attribution and commercial tile terms need review.
- No performance, accessibility, security, field validation, usability or pilot-readiness result is claimed without the required evidence.
