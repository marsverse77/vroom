# Rebuild review

Reviewed against the continued conversation, the four supplied Vroom Buddies images, the Asphalt 9 video, and the supplied Talking Tom Hero Dash screenshots. Later requests for matte, stylized graphics supersede the initial glossy-car direction.

| Request | Implementation and review |
| --- | --- |
| Android game, no game engine | Offline Android WebView APK; Three.js renders custom game code. Android emulator covers startup, selection, driving, pause and native Back. |
| More than nineteen distinct buddies | Twenty vehicles, eight paints, eight decal choices; generated four-view sheets guide hand-authored body profiles. Eighty orthographic render captures review the fleet. |
| Repair the broken car geometry | Continuous wheel arches, surface-fitted glazing, corrected formula/buggy/hot-rod eyes. Regression rays check that bodywork does not hide their eyes. |
| Detailed scenery rather than blob assemblies | Profiled eroded rock columns/arches, curved palm fronds and bark, branch-and-leaf trees, layered pine boughs, tile roofs, shaped ship hulls/sails, continuous dinosaur lofts and hollow treaded tires. |
| Remove stacked-box road boundaries | Natural shoulders, painted road edges and slender bridge ropes. The invisible route constraint still prevents leaving the course. Bridge support piers remain below elevated roads. |
| Engaging textures | Generated road, terrain, architecture and boost artwork for all twenty locations; shared prop/FX sheets; bespoke coastal limestone and canyon sandstone. Runtime maps are compressed and separately wrapped for the modeled surfaces. |
| Distinct, living tracks | Twenty authored elevated circuits, four to six named zones each and forty named passages/jump landmarks. The location guide lists them. Themed on-road breakables, road pads and friendly space visitors accompany scenery. |
| Arcade speed and effects | FOV easing, nitro trails, spark particles, jump camera, optional safe spins, landing rings, car wobble and paired collision impulses. Friendly smoke/star pops and bouncing tire/wood/shard debris are pooled. |
| Reward every jump | Three stars and a short automatic celebration at the apex. A completed spin adds two stars. Gentle Camera removes the freeze and cinematic motion. |
| Accessible child-friendly controls | Automatic acceleration and road following; large hold-to-steer/boost controls; keyboard support; recoverable bumps; wrong-way reset; pause, restart, home and back routes. |
| Playful UI | Live car stage, raised blue tiles, green GO button, car/paint/world selection, readable race HUD and victory celebration. Five phone/tablet/desktop viewport flows checked. |
| Mobile performance work | Eight bounded chunks, instanced scenery, shape-preserving LOD, opponent culling, reusable frame buffers, bounded effect pools, compressed materials, adaptive resolution and optional SSAO. |
| Preserve repository history | Normal replacement and follow-up commits on a review branch. No force push or history deletion. |

The racing physics is deliberately assisted and route-based. It is not a general rigid-body simulation. Off-road effects and debris do not become dangerous obstacles. Course events and scenery are authored/deterministic rather than a procedural open world.

The scenery is lightweight, stylized game geometry; the reference games' commercial production fidelity is not a measured acceptance claim. Physical Android GPU performance, temperature/battery behavior and real touch latency still require device testing. The distributable APK uses development signing and is not a Play Store release.

See `PERFORMANCE.md` for actual measurements and the reproducible test commands in the repository README.
