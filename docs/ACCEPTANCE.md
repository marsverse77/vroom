# Rebuild review

Reviewed against the continued conversation, the four supplied Vroom Buddies images, the Asphalt 9 video, and the supplied Talking Tom Hero Dash screenshots. Later requests for matte, stylized graphics supersede the initial glossy-car direction.

| Request | Implementation and review |
| --- | --- |
| Android game, no game engine | Offline Android WebView APK; Three.js renders custom game code. Android emulator covers startup, selection, driving, pause and native Back. |
| More than nineteen distinct buddies | Twenty vehicles, eight paints, eight decal choices; generated four-view sheets guide hand-authored body profiles. Eighty orthographic render captures review the fleet. |
| Repair the broken car geometry | Continuous wheel arches, surface-fitted glazing, corrected formula/buggy/hot-rod eyes. Regression rays check that bodywork does not hide their eyes. |
| Detailed scenery rather than blob assemblies | Profiled eroded rock columns/arches, curved palm fronds and bark, branch-and-leaf trees, layered pine boughs, tile roofs, shaped ship hulls/sails, continuous dinosaur lofts and hollow treaded tires. |
| Remove stacked-box road boundaries | Natural shoulders, painted road edges and slender bridge ropes. The invisible route constraint still prevents leaving the course. Bridge support piers remain below elevated roads. |
| Engaging textures | Generated road, terrain, architecture and boost artwork for all fifty locations; shared prop/FX sheets; bespoke coastal limestone and canyon sandstone. Runtime maps are compressed and separately wrapped for the modeled surfaces. |
| Distinct, living tracks | Fifty elevated circuits covering 233 named zones, 153 scenic passages and 167 physical takeoffs. Every race runs three laps. Flag slaloms, ring strings and speed gates change places each lap. The location guide lists them. Thirty-nine modeled breakables appear in location-specific sets of three. Placements vary each run while leaving a clear central line, takeoffs and landings. |
| Arcade speed and effects | The chase camera follows Zip through acceleration and boost. Edge streaks, wind, nitro trails, a flying pickup star and a two-note chime give feedback. Mid-race sideswipes knock both cars apart with a small comic burst. Breakables scatter into their modeled parts. |
| Reward every jump | Three stars, a 0.36-second photo moment, an angled camera, restrained shutter/frame treatment and praise above the airborne car while the gap is under its tires. Portrait camera distance keeps the whole vehicle visible. A completed spin adds two stars. Gentle Camera removes the freeze and cinematic motion. |
| Accessible child-friendly controls | Automatic acceleration and road following; a half-visible wheel with hold or drag steering, a side speedometer and two-finger boost; keyboard support; recoverable bumps; wrong-way reset; pause, restart, home and back routes. |
| Playful UI | Live car stage, raised blue tiles, green GO button, car/paint/world selection, a rotating racing wheel, analog speed dial, lime boost, themed reward badge, framed Pit Stop/settings pop-ups and victory celebration. Short landscape pause keeps every navigation button visible. Five phone/tablet/desktop viewport flows checked. |
| Lighting, sky and effects | Fifty key/fill palettes, sunrise coast and sunset canyon, generated horizons, drifting clouds/nebulae, near scenery shadows, emissive dark-world strips/windows, restrained bloom, MSAA with post-processing, half-resolution SSAO and pause/photo DoF. Gentle Camera removes photo flash/motion/freeze/DoF. |
| Mobile performance work | Eight bounded chunks, instanced scenery, shape-preserving LOD, opponent culling, reusable frame buffers, bounded effect pools, compressed materials, adaptive resolution and optional SSAO. |
| Preserve repository history | Normal replacement and follow-up commits on a review branch. No force push or history deletion. |

The racing physics is deliberately assisted and route-based. It is not a general rigid-body simulation. Off-road effects and debris do not become dangerous obstacles. Course events and scenery are authored/deterministic rather than a procedural open world.

The scenery is lightweight, stylized game geometry; the reference games' commercial production fidelity is not a measured acceptance claim. Physical Android GPU performance, temperature/battery behavior and real touch latency still require device testing. The distributable APK uses development signing and is not a Play Store release.

See `PERFORMANCE.md` for actual measurements and the reproducible test commands in the repository README.
