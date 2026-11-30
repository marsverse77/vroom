# Graphics, physics and verification

## Budgets and implementation

- One renderer and one canvas. Native browser MSAA on the direct path; supported 4x/2x MSAA in a dedicated HDR scene target on the effects path. Compositor buffers are single-sampled and have no depth. FXAA is available when HDR multisampling is unsupported. Android uses the same offline bundle.
- At most eight active road chunks, approximately 125 metres each. One new chunk per animation frame during normal driving; distant chunks are removed and their owned geometry/instance resources disposed.
- Instanced scenery, railings, stars, road boosters and breakables. Near/far prop meshes retain the important silhouettes; seven opponents use three prebuilt mesh detail levels and are culled outside the local racing window. At most two use the close mesh and cast shadows.
- Shared materials and a bounded active-world texture cache. Painted road/terrain/architecture/booster maps are 256 × 256 WebP; the two bespoke cliff maps are 512 × 512. Full-size source atlases are documentation only and are not in the APK.
- Baked shading in painted textures plus approximate object-space occlusion in mesh vertex colors. This is not a ray-traced AO bake. Restrained SSAO uses eight samples at half width and height, is on for new installations, and can be disabled in settings or by Auto.
- Matte materials, twenty location-specific key/fill palettes and a moving directional light with a 1024 × 1024 soft shadow map. Nearby instanced props receive/cast shadows; distant props keep painted/vertex shading. Generated horizon layers and twelve instanced drifting cloud cards replace distant primitive hills/clouds. Battery Saver disables realtime shadows and post-processing.
- Battery Saver caps render pixel ratio at 0.85 and High at 1.5. Auto starts at 1.15 and evaluates uncapped frame intervals in 0.8-second windows. It lowers resolution above 24 ms, steps down faster above 36 ms, and has a floor of 0.7. At the bottom of its resolution range it can also drop shadows, SSAO and bloom. Four seconds of sustained headroom are required before each upward adjustment. The saved shading preference survives temporary reductions.
- Quarter-resolution HDR bloom. The color pass resolves one sampleable depth texture when needed. Half-resolution SSAO reconstructs surfaces from that texture, and pause/jump-photo depth of field samples it directly. Both effects reuse the existing road and car draw. Paused frames render once until settings or size change.
- Draw calls and triangles now include every graphics pass in the frame, not just the last pass. The counters are reset once per frame.
- Fixed 60 Hz simulation with a maximum of six catch-up steps. Simplified route-space contacts, no terrain triangle collision solver. Inputs, jump constraints and collision recovery are tested independently of rendering.
- Bounded effects: 80 particles, two trail strips, four collision-pop groups, ten debris pieces, three reusable pickup animations and one landing ring. Decorative debris never becomes an obstacle.
- Native display cutout/system insets plus CSS safe areas and `100dvh`. Navigation remains available in loading, pause, error, settings, selection and victory states.

## Race-start comparison

Three cold browser launches per build followed the touch menus to Seaside Splash and drove for five seconds after the countdown. Chrome used Metal on an Apple M5, an 844 × 390 viewport and device scale factor 2. The table gives the median across the three launches. Both builds kept eight road chunks, eight cars, 4× MSAA, SSAO, bloom and the 1024 px shadow map. [Per-run results](verification/race-start.json).

| Measure | Previous build | Updated build |
| --- | ---: | ---: |
| Tap to first countdown frame, ms | 251 | 234 |
| Longest countdown interval, ms | 186.8 | 18.7 |
| Tap to first moving frame, ms | 3,469 | 3,567 |
| Driving interval, 95th percentile, ms | 17.8 | 18.2 |
| Draw calls at end of sample | 264 | 154 |
| Submitted triangles at end of sample | 304,728 | 179,517 |

Instrumenting the previous build separately found 39–42 ms of eager shared scenery construction and 92–123 ms in its first render call. That first frame combined shader linking, texture uploads and rendering the whole pack again for SSAO. The updated loader builds route geometry in slices, overlaps texture uploads with shader compilation, and draws the real starting grid behind the loading screen before starting the countdown. A nonblocking GPU fence lets the first frame finish. Tap-to-motion includes the full countdown.

The driving metric measures browser frame intervals. The draw counters sample one view five seconds into the race. Seeded obstacle placement and rival movements can vary between launches. Physical Android GPU timing and sustained thermal performance remain unmeasured. Run `VROOM_URL=http://127.0.0.1:4173 node tests/profile-startup.mjs` against a production preview to reproduce the measurement.

## Eight-car field checks in 1.1

Twenty simulation and mesh tests cover all 400 car and circuit combinations, the staggered launch, side impacts, nose-to-tail following and continued steering into the edge of the road. The seven rivals accelerate from rest and the player receives a collision effect when the sides of two moving cars close on each other. The front and rear spacing checks resolve contact without triggering an effect.

The five browser viewport flows passed, including dragging across the wheel while boosting and releasing both controls. The natural Seaside lap finished in 75.95 race seconds with three jump rewards. All twenty worlds passed the fixed-quality effects check. The Android 15 emulator drove through the first star in the packaged game and exercised the speed display, pause, resume and Back.

In the final 844 × 390 desktop Chrome check, 150 blank WebGL frames and 150 frames of a natural eight-car Seaside start both averaged 33.33 ms, with 33.4 ms at the 95th percentile. Across the separate Eco, Auto and High samples, desktop mean frame intervals were 33.33–33.68 ms. These measurements describe this desktop session. Physical Android frame timing remains unmeasured.

## Original 1.0 measurements

Final desktop browser checks used Chrome on macOS with `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`. At 1280 × 800 CSS pixels and device scale factor 1, roughly 6.5-second samples per preset averaged 16.67–16.79 ms; the 95th percentile was 16.7–16.8 ms. The maximum observed coastal sample was 274 draw calls and 307,353 triangles across all graphics passes, including SSAO and bloom. Twenty circuit snapshots ranged from 104–336 draw calls and 94,279–370,803 triangles, with eight chunks in every snapshot. These are observed samples, not worst-case limits for a whole game. The added AO/depth/shadow passes increase submitted geometry compared with direct rendering.

A separate desktop Chrome context emulated an 844 × 390 touch viewport at device scale factor 3. Simultaneous held steering and boost, followed by clean release, passed. The measured graphics samples were:

| Preset | Mean frame interval | 95th percentile | Render pixel ratio |
| --- | --- | --- | --- |
| eco | 17.01 ms | 16.7 ms | 0.85 |
| auto | 16.67 ms | 16.8 ms | 1.25 |
| high | 16.67 ms | 16.7 ms | 1.5 |

All five viewport flows passed: 1280 × 800, 1024 × 600, 844 × 390, 390 × 844 and 800 × 1280. All pause navigation buttons fit without scrolling in the tested layouts. MSAA, SSAO and bloom rendered together successfully. A separate presentation check covers twenty lighting/sky profiles, drifting clouds, pause DoF and jump photos on desktop, short landscape and portrait viewports; projected vehicle bounds must fit and remain below the reward text. Browser page and console errors: zero. A complete coastal lap ran naturally in 96.656 wall-clock seconds and awarded all three jumps; it did not use a finish shortcut. Contact, themed breakable debris, booster, nitro, jump celebration and spin landing checks also passed.

Thirteen deterministic simulation/mesh tests pass, including all 400 car/track combinations. Eighty orthographic car views and forty location-moment screenshots were captured for visual review. The Android 15 software-rendered emulator passed packaged offline startup, WebGL, selection, driving, pause/resume and native Back checks at 960 × 540. This emulator result verifies compatibility only.

The separate lighting/effects profile at 1280 × 720 observed 16.67–16.81 ms mean frame intervals and 16.7–16.8 ms 95th percentiles across direct rendering, bloom-only and SSAO+bloom configurations. The half-resolution AO path reached 261 draw calls / 255,985 triangles in those samples. The report also records active 4x MSAA and depth focus during the jump photographs.

Frame intervals measure browser presentation pacing, not GPU timer-query durations. Quality presets were sampled at different places along the course, so the table is not a controlled GPU speed comparison. Machine-readable browser and full-lap results are preserved under `docs/verification/`; screenshots are generated in ignored `test-results/`.

No physical Android phone or tablet performance has been measured. Android emulator tests establish packaging/startup/control compatibility only; software-rendered emulator timing is not a mobile GPU benchmark. Texture minification, aliasing, battery use, thermal throttling, WebView versions and touch latency still require real-device evaluation.

## Reproducible review

`pnpm test` runs deterministic simulation and mesh checks. `tests/browser.mjs` captures five viewport flows, all twenty circuits, quality presets and optional SSAO, and fails on browser console/page errors. `tests/presentation.mjs` verifies twenty lighting profiles, active sky motion, MSAA/SSAO/bloom, depth focus, fully framed jump photos and Gentle Camera. `tests/race-flow.mjs` checks contacts, debris, a road booster, nitro, jump reward/spin landing, then runs one complete coastal lap in wall-clock time without warping to the finish. `scripts/review-models.mjs` renders front, side, rear and top views of all twenty cars. `scripts/review-locations.mjs` captures both signature moments for all twenty locations.

## Rendering references

The renderer uses Three.js render targets and asynchronous shader compilation. [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) · [RenderTarget](https://threejs.org/docs/pages/RenderTarget.html). Android recommends [profiling and MSAA for custom renderers](https://developer.android.com/games/develop/custom/overview). SSAO is a quality option rather than a universal mobile-game requirement.
