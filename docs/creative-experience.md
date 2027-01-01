# vahikIn creative experience

## Shipped in this pass

- `components/brand-experience.tsx` contains an original inline SVG highway and truck scene for the dashboard entry and login story. It uses no video, external image, canvas or 3D dependency.
- The dashboard intro runs for 4.5 seconds maximum on the first dashboard entry in a browser session, offers an immediate Skip intro button, and preloads the dashboard behind the overlay. Use `/app/fleet?intro=preview` to replay the introduction intentionally during review.
- The animated truck is illustrative and explicitly labeled as not live vehicle data. The dashboard data and MapLibre markers remain underneath and are not derived from the scene.
- The login remains a split-screen demo form. The new road scene is decorative and hidden from assistive technology. No authentication behavior changed.
- Dashboard display text uses the requested “Every Mile. Intelligent.” tagline. Inter, Manrope and IBM Plex Mono are loaded through `next/font` and used for body, headings and technical values.
- `prefers-reduced-motion` skips the full-screen intro and disables decorative animation. The regular dashboard brand banner and static login artwork remain available.

## Asset requirements and fallback

The present artwork is a lightweight, authored vector composition rather than photorealistic automotive footage. It needs no license or network asset and therefore cannot fail during image/video loading. To replace it with a commercial-grade photographic or video scene, add an original or properly licensed, optimized WebM/MP4 and poster image, document its license, and keep this SVG as its reduced-motion/offline fallback. Do not imply that the illustration is an actual tracked vehicle.

## Performance notes

- The intro adds one small React component and inline SVG markup. It adds no third-party rendering package and makes no additional network requests for scene assets.
- The animation uses CSS transform and opacity, and ends within 4.5 seconds. The login's background camera motion is decorative and slow; the reduced-motion rule stops it.
- No reproducible production LCP, CLS, INP, CPU, network-throttle, or 100-vehicle measurements have been collected. Development-server timing is not presented as production performance evidence. See F-T09 and F-T11 in `frontend-traceability.md`.

## Remaining creative work

- A licensed/original photorealistic truck film and its optimized poster are not included.
- Vehicle profile pages, representative truck illustration, battery/power/tamper telemetry, trip event timelines and GPS-gap playback need supported fields and event fixtures before they can show trustworthy data. The current demo lacks those values; the UI should show N/A until a backend contract provides them.
- Dashboard map route and geofence overlays, a geofence editor, guided vehicle/device onboarding, chart date controls and authorized report export are not implemented in this pass.
- The current MapLibre style is the public demo style and still needs an approved or self-hosted tile source before a pilot, as recorded in `frontend-traceability.md`.
- The intro and static login composition were reviewed in the local desktop browser. No complete keyboard/screen-reader, contrast, reduced-network or device-lab audit is claimed.
