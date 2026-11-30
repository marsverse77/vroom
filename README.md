# Vroom Buddies

A colorful, offline Android racing game for little racers. Pick from twenty original car buddies and race seven rivals across fifty circuits. Each race covers three laps, or 12.1–19.7 km in total. Choose paint and stickers, break through roadside cargo, collect stars, and try a spin off a ramp.

The game uses Three.js only as a WebGL rendering library. Racing, contacts, jumps, streaming, effects and UI are custom JavaScript. The Android app hosts the bundled game in Android System WebView; it has no network permission, account, ads, purchases or analytics.

## Play

Install the `VroomBuddies-Android` APK from the latest successful **Android game** GitHub Actions run. Android 8 or later and a current WebGL 2 capable Android System WebView are required. The APK is a development build signed with a debug key, not a Play Store release. A production signing key and store publishing are separate work.

Tap GO and drag your buddy sideways in the garage to see it from any angle. The arrow keys also turn the focused car. Choose a buddy, then tap **Pick paint** and **Pick a world**. Each World Tour poster names a landmark you can drive through. Choose a map and tap **Start Race** in the bottom bar. The map list stays in place when you select a course. Your buddy accelerates automatically. Hold either grip of the steering wheel, or slide your thumb across the rim for finer control. Hold BOOST with a second finger to spend rechargeable energy. The side dial shows your speed in km/h. Drive over the glowing chevrons for an extra boost. Collect road stars to see them fly into your counter. Themed breakables scatter when you drive through them. Every jump awards three stars; a completed optional spin adds two. Gentle Camera mode removes cinematic freezes and speed flashes. Pause provides Resume, Restart, Worlds, Home and Settings. Android Back pauses an active race; pressing it from the pause screen returns home.

Each lap offers three optional driving games. Weave through all three flag pairs, collect a string of three rings, or boost through the checkered speed gate. They move between laps, missed gates carry no penalty, and a completed challenge earns extra stars. Collected stars and breakable cargo return at each lap crossing. Single-lap tour stamps carry over, and three-lap times have their own records.

Rivals read turns, aim for boost pads and look for a clear lane to pass. You can chase them through the Banyan Tunnel, cross the tropical waterfall, crest the Red Rock Rally rollers or launch through the Wormhole Jump. At the finish, your painted buddy takes the stadium podium with its actual place, time, stars and jumps.

Keyboard: arrows or A/D to steer, Space to boost, S for an offered aerial spin, Escape to pause/back.

Look for the hill signs before an uphill stretch. Marked jump decks rise to a striped edge and open onto a gap with a marked landing. The jump photo fires while your buddy is airborne over the gap.

Each circuit has an original racing tune and its own ambient sounds. Track landmarks, breakable objects, boost pads and jump photos have distinct cues. Settings has a master sound switch and separate controls for music, effects and track ambience. All audio is bundled for offline play.

## Develop

Use Node 22+ and pnpm 10:

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

`pnpm build` creates `dist/` and copies the offline game into the Android app assets. Build the Android host with JDK 17, Gradle 8.14.3 and Android SDK 35:

```sh
gradle -p android :app:assembleDebug :app:assembleRelease
```

The workflow installs these build tools and publishes both APK variants. Do not publish the debug signing key as a production identity.

## Verify

Unit tests cover all 1,000 car/track combinations, physical takeoffs on every circuit and the separate uphill markers, closed/elevated circuits, guardrails, boosts, wrong-way recovery, jumps and gaps, spin rewards, opposing car impulses, breakable objects, and finite/bounded car meshes.

Browser automation uses an explicit QA build, separate from production:

```sh
VITE_QA=1 pnpm exec vite build --outDir ../qa-dist
pnpm exec vite preview --outDir ../qa-dist --port 4173
VROOM_URL=http://127.0.0.1:4173/ pnpm test:start-flow
VROOM_URL=http://127.0.0.1:4173/ pnpm test:e2e
VROOM_URL=http://127.0.0.1:4173/ node tests/race-flow.mjs
node tests/presentation.mjs
```

Install Playwright's Chromium if Chrome is not installed. The included render-review helpers currently target Chrome on macOS. Browser reports and screenshots are saved to ignored `test-results/`. QA state-changing hooks are excluded from production; the read-only `window.vroomDiagnostics()` remains available for device profiling. Android instrumentation checks the packaged offline game, WebGL startup, a native garage swipe, score playback, selection/race flow, pause/resume and native Back. Run `node tests/race-music.mjs` and `node tests/track-ambience.mjs` for audio rendering checks in Chromium. With the game running, `VROOM_URL=http://127.0.0.1:5173 pnpm test:garage-audio` checks touch and sound controls in both orientations.

## Design and limits

Asphalt 9 informs the sense of speed, nitro and jump cinematics. Talking Tom Hero Dash informs the saturated matte palette, tactile controls and friendly shapes. Characters, scenery, UI art and geometry are original; neither reference game's assets are distributed.

Cars were hand-modeled from generated front, side, rear and top reference sheets. Image generation does not automatically reconstruct production meshes. The roads, landmarks and environments use custom geometry, painted materials and repeatable authored route beats. See the [location guide](docs/LOCATIONS.md), [lighting and photo camera](docs/LIGHTING.md), [art prompts](docs/art-direction/PROMPTS.md), and [sky generation prompts](docs/art-direction/SKY-PROMPTS.md).

Physics is intentionally assisted and path-based, not a general rigid-body simulator. Vehicles cannot overturn or leave the route. The eight-car grid accelerates from rest. Mid-race side contact pushes both cars apart with a brief comic burst. Following another car adjusts speed and spacing without a collision effect. Debris is decorative. Jump height follows an arcade ballistic arc relative to the road; effects never block navigation or require a dismissal.

See the [request review](docs/ACCEPTANCE.md) and [performance and verification](docs/PERFORMANCE.md) for measured limits. Desktop results are not Android performance guarantees. Physical Android phone/tablet testing remains required before a production release.

## Repository history

The previous Filament Android implementation was replaced on a new branch with normal commits. Existing Git history is retained. The rebuild addresses the earlier lag/cropping risks with a single responsive render surface, bounded scene streaming, explicit resource disposal and viewport checks.

## Credits

Three.js (MIT), Vite (MIT), AndroidX WebKit (Apache 2.0), Exo 2 font (SIL Open Font License, bundled under `web/public/fonts/`). User-provided Vroom Buddies logo, hero art, coastal panorama and track artwork are included with the user's authorization. Generated project art and prompts are retained under `docs/art-direction/`; optimized runtime copies live under `web/public/art/`.
