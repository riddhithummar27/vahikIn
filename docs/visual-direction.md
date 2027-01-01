# Visual direction: The Road Becomes the Interface

## Research notes

This direction is based on the reviewed references below. It borrows principles of composition and craft, not brand layouts or assets.

- Porsche's current India home page opens with a driving image and a short model name, then lets road imagery carry the product sequence. That supports a single strong scene and restrained copy for the vahikIn entry. [Porsche](https://www.porsche.com/)
- Apple’s iPhone 17 page uses one clear editorial headline, controlled product imagery and ordered feature sections. That supports a typographic hierarchy and deliberate pacing rather than adding decoration to every panel. [Apple](https://www.apple.com/iphone-17/)
- Volvo Trucks describes its own design as purposeful, human-centered, durable and simplified, with clean lines and controlled surfaces. That is a strong fit for a transportation operations interface. [Volvo Trucks design](https://www.volvotrucks.com/en-en/about-us/who-we-are/our-design.html)
- Linear demonstrates a clear information hierarchy in a dense workflow interface. The useful lesson is to keep navigation and actions calm so operational tasks stay fast. [Linear](https://linear.app/homepage)
- Studio Freight gives its mark a compact story and describes work as contextual and mission-led. vahikIn can use a route/wayfinding mark with an operational meaning. [Studio Freight](https://studiofreight.com/work/studio-freight)
- Active Theory describes its work as story, art and technology shaped by technical constraints. The relevant lesson is to keep cinematic motion bounded by performance and accessibility requirements. [Active Theory](https://activetheory.net/)
- The M-Sport Raptor case recognized by Awwwards pairs vehicle engineering with energetic motion. vahikIn should keep that energy in the optional introduction and return to a measured, readable interface for daily work. [Ryze’s Awwwards case](https://www.ryzeagency.co.uk/news/ryze-wins-site-of-the-day-at-awwwards-for-m-sport-raptor-website/)

## Proposed identity

**Concept:** The Road Becomes the Interface. A route is the visual thread: it starts as a physical highway in the optional introduction and becomes a real map or a clearly labeled route graphic in operations views.

**Composition:** Mission-control layouts lead with confirmed fleet geography. Use a narrow rail, a full-width route canvas, strong page identifiers and disciplined data rows. Vehicle pages get a larger technical illustration and a compact telemetry column. Trips use a confirmed-fix journey strip. Alerts use a priority queue and evidence drawer. Reports use aligned baselines, sparing chart ink and tabular values. Settings use measured grids and plain validation.

**Surface language:** Replace rounded cards and pill-heavy layouts with square-edged panels, open space, hairline rules, small coordinates and occasional large editorial type. Keep action controls obvious, status labels textual, tables scrollable and touch targets accessible. Keep icon use to compact task controls; the route mark, road lines, truck drawing and status glyphs are original SVG/CSS work.

**Typography:** Manrope carries display and page headings, Inter carries interface copy, and IBM Plex Mono carries identifiers and measurements. Geist or a licensed Satoshi can be considered in a later font review; the implemented system uses fonts already configured in the app.

**Palette proposal for review only:** Obsidian `#151B18`, warm ivory `#F4F0E8`, forest `#1B4B36`, titanium `#7B8580`, muted text `#505B54`, amber `#7C4A11`, critical `#9D2923`. This is not the PDF palette and must remain a preview until the product team approves the change.

### Preliminary contrast check

Calculated WCAG contrast ratios against warm ivory `#F4F0E8`: obsidian `15.37:1`, forest `8.77:1`, titanium `3.35:1`, muted text `6.23:1`, amber `6.50:1`, critical `6.66:1`. Titanium is decorative or large-text only; do not use it for small body copy. These pair checks do not replace a rendered WCAG 2.2 AA audit of every component and state.

## Implementation boundaries

- The PDF’s original palette remains authoritative in the normal app until team approval. A `?direction=road` preview can show the proposed palette without changing the default.
- The root landing uses the user-provided `green highway photo.png` as the still/poster and `truck video.mp4` as muted scroll-scrubbed footage. The landscape remains fixed while the truck advances. The login and compact Fleet banner reuse the still image.
- The final landing chapter mounts the existing interactive MapLibre panel and links to the actual Fleet workspace.
- Never decorate the map with inferred tracks, interpolate gaps, animate stale/offline vehicles or present an illustrative truck as a tracked unit.
- Battery, power, GPS-quality details, tamper state, trip gaps and delivery events remain unavailable unless supplied by an approved API contract. Use N/A rather than inventing those values.
