# vahikIn cinematic landing

The root route now opens a five chapter pinned scroll experience using the user-provided `green highway photo.png` and `truck video.mp4`. The source files remain at the project root; web delivery copies are `public/images/green-highway-photo.png` (about 1.9 MB) and `public/videos/truck-video.mp4` (about 4.2 MB). The still photo also appears in the login scene and compact Fleet banner.

## Interaction

- A passive scroll listener schedules one `requestAnimationFrame` update and normalizes progress across five viewport heights.
- Progress scrubs the supplied six second, 24 fps MP4 through `currentTime`, capped at four seconds so the truck stays in frame; the video is muted and paused between scroll updates. The included footage keeps the landscape fixed while the truck moves. The still photo is the poster and fallback.
- Progress also switches the active chapter in both scroll directions. No autoplay or background playback is used.
- `Open` remains available at all times and opens the demo sign-in. The final chapter links to the existing Fleet workspace; reaching the bottom does not redirect.
- The final chapter mounts the existing interactive MapLibre panel, with keyboard-accessible vehicle markers and map controls, only when that chapter becomes active.
- Reduced-motion users receive a static, readable story with a photographic first chapter. The narrative and links remain available without scroll-driven motion.
- The alert example is explicitly synthetic and asks the dispatcher to review context. It does not claim theft or misconduct.

## Source image boundary

The supplied still image is a single flattened composition. The supplied video is the truck-only movement source: it retains the same full landscape while the vehicle advances. The page does not pan the still, create artificial wheels, or fake layer parallax. If the clip does not provide enough travel for a later revision, a longer truck pass over the same locked scene would be the needed asset.

## Direction references

- Apple’s AirPods Pro case describes a continuous story within a fixed frame activated by scroll. vahikIn uses the pinned frame and chapter pacing while applying its own fleet narrative. [D&AD case](https://www.dandad.org/work/d-ad-awards-archive/airpods-pro)
- Bruno Simon’s portfolio makes navigation itself the experience and documents quality/performance controls. vahikIn keeps the interaction simpler and offers a direct Open path. [Bruno Simon](https://www.bruno-simon.com/)
- Porsche’s image-led automotive storytelling, Volvo Trucks’ purposeful design principles, Linear’s hierarchy, Studio Freight’s contextual identity, Active Theory’s bounded immersive craft, and the M-Sport Raptor Awwwards case inform the restrained interface and cinematic framing. See [visual-direction.md](./visual-direction.md) for those references.

## Verification

The landing was rendered locally and reviewed at the opening, connected-journey, intelligence, alert and final workspace chapters. Forward and reverse scroll both change chapter and image position. TypeScript and ESLint passed after implementation. A full production build has not been verified in this environment.
