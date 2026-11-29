# Graphics, physics and verification

## Budgets and implementation

- One renderer and one canvas, native browser antialiasing. Android uses the same offline bundle.
- At most eight active road chunks, approximately 125 metres each. One new chunk per animation frame during normal driving; distant chunks are removed and their owned geometry/instance resources disposed.
- Instanced scenery, railings, stars, road boosters and breakables. Near/far prop meshes retain the important silhouettes; opponents use Three.js LOD and are hidden outside the local racing window.
- Shared materials and a bounded active-world texture cache. Painted road/terrain/architecture/booster maps are 256 × 256 WebP; the two bespoke cliff maps are 512 × 512. Full-size source atlases are documentation only and are not in the APK.
- Baked shading in painted textures plus approximate object-space occlusion in mesh vertex colors. This is not a ray-traced AO bake. Optional SSAO uses eight samples and is off by default.
- Matte materials, hemisphere skylight and a moving directional light with a 1024 × 1024 soft shadow map. Battery Saver disables realtime shadows and SSAO.
- Quality presets cap pixel ratio at 0.85 / 1.15 / 1.5. Auto samples 180 frames and reduces resolution if average frame time exceeds 23 ms, down to 0.7. Shadows are disabled at the lowest levels; SSAO can be disabled after sustained 30 ms frames.
- Fixed 60 Hz simulation with a maximum of six catch-up steps. Simplified route-space contacts, no terrain triangle collision solver. Inputs, jump constraints and collision recovery are tested independently of rendering.
- Bounded effects: 80 particles, two trail strips, four collision-pop groups, twelve debris pieces and one landing ring. Decorative debris never becomes an obstacle.
- Native display cutout/system insets plus CSS safe areas and `100dvh`. Navigation remains available in loading, pause, error, settings, selection and victory states.

## Measurements

Final desktop browser checks used Chrome on macOS with `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. At 1280 × 800 CSS pixels and device scale factor 1, roughly 6.5-second samples per preset averaged 16.67 ms; the 95th percentile was 16.7–16.8 ms. The maximum observed coastal sample was 152 draw calls and 174,192 triangles. Twenty circuit snapshots ranged from 47–148 draw calls and 34,154–166,142 triangles, with eight chunks in every snapshot. These are observed samples, not worst-case limits for a whole game.

A separate desktop Chrome context emulated an 844 × 390 touch viewport at device scale factor 3. Simultaneous held steering and boost, followed by clean release, passed. The measured graphics samples were:

| Preset | Mean frame interval | 95th percentile | Render pixel ratio |
| --- | --- | --- | --- |
| eco | 16.93 ms | 16.7 ms | 0.85 |
| auto | 16.67 ms | 16.7 ms | 1.2 |
| high | 16.67 ms | 16.7 ms | 1.5 |

All five viewport flows passed: 1280 × 800, 1024 × 600, 844 × 390, 390 × 844 and 800 × 1280. Optional SSAO rendered successfully. Browser page and console errors: zero. A complete coastal lap ran naturally in 95.72 wall-clock seconds and awarded all three jumps; it did not use a finish shortcut. Contact, themed breakable debris, booster, nitro, jump celebration and spin landing checks also passed.

Thirteen deterministic simulation/mesh tests pass, including all 400 car/track combinations. Eighty orthographic car views and forty location-moment screenshots were captured for visual review. The Android 15 software-rendered emulator passed packaged offline startup, WebGL, selection, driving, pause/resume and native Back checks at 960 × 540. This emulator result verifies compatibility only.

Frame intervals measure browser presentation pacing, not GPU timer-query durations. Quality presets were sampled at different places along the course, so the table is not a controlled GPU speed comparison. Machine-readable browser and full-lap results are preserved under `docs/verification/`; screenshots are generated in ignored `test-results/`.

No physical Android phone or tablet performance has been measured. Android emulator tests establish packaging/startup/control compatibility only; software-rendered emulator timing is not a mobile GPU benchmark. Texture minification, aliasing, battery use, thermal throttling, WebView versions and touch latency still require real-device evaluation.

## Reproducible review

`pnpm test` runs deterministic simulation and mesh checks. `tests/browser.mjs` captures five viewport flows, all twenty circuits, quality presets and optional SSAO, and fails on browser console/page errors. `tests/race-flow.mjs` checks contacts, debris, a road booster, nitro, jump reward/spin landing, then runs one complete coastal lap in wall-clock time without warping to the finish. `scripts/review-models.mjs` renders front, side, rear and top views of all twenty cars. `scripts/review-locations.mjs` captures both signature moments for all twenty locations.
