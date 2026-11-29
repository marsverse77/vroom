# Graphics, physics and verification

## Budgets and implementation

- One renderer and one canvas, native browser antialiasing. Android uses the same offline bundle.
- At most eight active road chunks, approximately 125 metres each. One new chunk per animation frame during normal driving; distant chunks are removed and their owned geometry/instance resources disposed.
- Instanced scenery, railings, stars, road boosters and breakables. Near/far prop meshes retain the important silhouettes; opponents use Three.js LOD and are hidden outside the local racing window.
- Shared materials and a bounded active-world texture cache. Painted road/terrain/architecture/booster maps are 256 × 256 WebP. Full-size source atlases are documentation only and are not in the APK.
- Baked shading in painted textures plus approximate object-space occlusion in mesh vertex colors. This is not a ray-traced AO bake. Optional SSAO uses eight samples and is off by default.
- Matte materials, hemisphere skylight and a moving directional light with a 1024 × 1024 soft shadow map. Battery Saver disables realtime shadows and SSAO.
- Quality presets cap pixel ratio at 0.85 / 1.15 / 1.5. Auto samples 180 frames and reduces resolution if average frame time exceeds 23 ms, down to 0.7. Shadows are disabled at the lowest levels; SSAO can be disabled after sustained 30 ms frames.
- Fixed 60 Hz simulation with a maximum of six catch-up steps. Simplified route-space contacts, no terrain triangle collision solver. Inputs, jump constraints and collision recovery are tested independently of rendering.
- Bounded effects: 80 particles, two trail strips, four collision-pop groups, twelve debris pieces and one landing ring. Decorative debris never becomes an obstacle.
- Native display cutout/system insets plus CSS safe areas and `100dvh`. Navigation remains available in loading, pause, error, settings, selection and victory states.

## Measurements

The earlier baseline build was tested in Chrome on macOS using `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`, at a 1280 × 800 CSS viewport and device scale factor 1. Its roughly 6.5-second samples per preset measured mean frame intervals of approximately 16.7 ms and a 95th percentile around 16.8 ms. Maximum observed draw calls were 129 and triangles 104,626 in that baseline coastal sample. Five viewport flows passed: 1280 × 800, 1024 × 600, 844 × 390, 390 × 844 and 800 × 1280.

Those baseline numbers precede the latest environment/effect additions. Final rerun reports are produced in `test-results/browser-report.json` and `test-results/action/report.json`; this document must be updated with their results before delivery. Frame intervals measure browser presentation pacing, not GPU timer-query durations. Device scale factor 1 means Auto and High did not exercise a higher-density physical display in that run.

No physical Android phone or tablet performance has been measured. Android emulator tests establish packaging/startup/control compatibility only; software-rendered emulator timing is not a mobile GPU benchmark. Texture minification, aliasing, battery use, thermal throttling, WebView versions and touch latency still require real-device evaluation.

## Reproducible review

`pnpm test` runs deterministic simulation and mesh checks. `tests/browser.mjs` captures five viewport flows, all twenty circuits, quality presets and optional SSAO, and fails on browser console/page errors. `tests/race-flow.mjs` checks contacts, debris, a road booster, nitro, jump reward/spin landing, then runs one complete coastal lap in wall-clock time without warping to the finish. `scripts/review-models.mjs` renders front, side, rear and top views of all twenty cars. `scripts/review-locations.mjs` captures both signature moments for all twenty locations.
