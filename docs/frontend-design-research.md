# vahikIn frontend design research

Research completed 14 March 2027 using publicly accessible product pages and documentation. This is a review of public product descriptions and examples, not authenticated product demos; no claims are made about private application screens.

## Findings applied

- **Samsara** publicly presents fleet tracking as a map-led live overview with location visibility, geofences and operational alerts. The vahikIn command center therefore pairs a searchable vehicle list with a primary map, and keeps attention items reachable from the summary strip. [GPS Fleet Tracking](https://www.samsara.com/products/telematics/gps-fleet-tracking)
- **Motive** documents centralized alert review with configurable triggers and notification surfaces. vahikIn uses a dedicated review table, visible alert status, and an evidence drawer that puts observed facts beside the available actions. [Alerts & Notifications](https://helpcenter.gomotive.com/hc/en-us/articles/31160981940253-Alerts-Notifications-Overview)
- **Geotab** public product material describes configurable fleet dashboards and vehicle insights. This supports an operational overview built from compact, attributable metrics rather than decorative chart tiles. [Geotab fleet management](https://www.geotab.com/fleet-management-solutions/)
- **Fleetio** describes customizable dashboards, permissions, and operational metrics such as work orders and inspection compliance. vahikIn keeps summary metrics actionable and uses role-aware configuration as a backend responsibility. [Fleet management dashboards](https://www.fleetio.com/features/fleet-management-dashboards)
- **Linear** product pages emphasize structured issue workflows, clear status progression, and keyboard-oriented navigation. The alert review interaction keeps lifecycle state visible and separates feedback from resolution. [Linear features](https://linear.app/features)
- **Vercel** documentation groups settings, deployments, security controls, and observability under clear team and project scopes. vahikIn uses a persistent tenant context and groups configuration links separately from daily operations. [Vercel projects](https://vercel.com/docs/projects)

## Design decisions

Use the specified navy navigation and teal action accent, a quiet light workspace, compact status labels, explicit timestamps, small operational summaries, and an integrated map/list workspace. Colors are paired with readable text and icon cues. The starter uses system font stacks; bundling the specified Manrope, Inter, and IBM Plex Mono files remains a production design-system task. The demo map style is supplied by MapLibre's public demo endpoint, not an approved commercial tile agreement.

## Limits

Public pages do not establish the precise private-product interaction patterns. The named official engineering PDF, shared OpenAPI contract, and backend fixtures were not present in the workspace. Endpoint and response details beyond the vehicle list requirement remain provisional.
