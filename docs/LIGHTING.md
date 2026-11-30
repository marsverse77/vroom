# Lighting and camera presentation

Each location has one directional key light and one tinted sky/ground fill. Lower fill and nearer scenery shadows give the matte models depth. A 1024-pixel shadow map follows the player; only nearby prop chunks cast scenery shadows. Landmarks also cast shadows. Painted textures and approximate vertex AO remain visible in Battery Saver.

| Location | Light and atmosphere | Accents |
| --- | --- | --- |
| Meadow Dash | Breezy morning | Daylight and painted atmosphere |
| Canyon Cruise | Mesa sunset | Daylight and painted atmosphere |
| Orbit Express | Earthlight orbit | Glowing accents, soft bloom |
| Neon Nights | Neon blue hour | Glowing accents, soft bloom |
| Snowcap Sprint | Winter morning | Daylight and painted atmosphere |
| Seaside Splash | Peach sunrise | Daylight and painted atmosphere |
| Jungle Jamboree | Sun after rain | Daylight and painted atmosphere |
| Lava Loop | Ember dusk | Glowing accents, soft bloom |
| Sugar Rush | Sugar afternoon | Daylight and painted atmosphere |
| Moonbeam Motorway | Lunar dawn | Glowing accents, soft bloom |
| Acorn Avenue | Orchard golden hour | Daylight and painted atmosphere |
| Rainbow Skyway | After the shower | Daylight and painted atmosphere |
| Polar Glide | Aurora twilight | Glowing accents, soft bloom |
| Pirate Playway | Sapphire noon | Daylight and painted atmosphere |
| Dino Discovery | Prehistoric dawn | Daylight and painted atmosphere |
| Toybox Turnpike | Playroom sunshine | Daylight and painted atmosphere |
| Sunset Boulevard | Roadside afterglow | Glowing accents, soft bloom |
| Crystal Caverns | Quartz lanterns | Glowing accents, soft bloom |
| Bubble Reef | Sun beneath the sea | Glowing accents, soft bloom |
| Galaxy Grand Prix | Violet nebula | Glowing accents, soft bloom |
| Lantern Canal | Lamplight on the lagoon | Glowing accents, soft bloom |
| Savanna Stampede | Amber grassland noon | Daylight and painted atmosphere |
| Aurora Fjord | Northern fishing lights | Glowing accents, soft bloom |
| Bamboo Boulevard | Mist over the tea terraces | Daylight and painted atmosphere |
| Clockwork Crossing | Midnight on the dial | Glowing accents, soft bloom |
| Geyser Gulch | Steam in clear daylight | Daylight and painted atmosphere |
| Vineyard Velodrome | Harvest light | Daylight and painted atmosphere |
| Balloon Regatta | Apricot launch dawn | Daylight and painted atmosphere |
| Mushroom Moonlight | Mooncap afterdark | Glowing accents, soft bloom |
| Container Harbor | Silver harbor mist | Daylight and painted atmosphere |
| Sphinx Speedway | Sun on sandstone | Daylight and painted atmosphere |
| Firefly Bayou | Firefly moonrise | Glowing accents, soft bloom |
| Alpine Railway | Clear air on the summit | Daylight and painted atmosphere |
| Tulip Tideway | Breezy bulb fields | Daylight and painted atmosphere |
| Stargazer Summit | Stargazer midnight | Glowing accents, soft bloom |
| Oasis Caravan | Saffron camp sunset | Daylight and painted atmosphere |
| Ferris Wheel Fair | Peach midway lights | Glowing accents, soft bloom |
| Mangrove Maze | Tide at noon | Daylight and painted atmosphere |
| Marble Quarry | Sun on white marble | Daylight and painted atmosphere |
| Thunderhead Circuit | Lilac thunderheads | Glowing accents, soft bloom |
| Cherry Blossom Loop | Blossom garden morning | Daylight and painted atmosphere |
| Kelp Cathedral | Filtered tidal green | Glowing accents, soft bloom |
| Salt Flat Sprint | White pan at midday | Daylight and painted atmosphere |
| Honeycomb Hollow | Golden clover afternoon | Daylight and painted atmosphere |
| Rocket Launch Cape | Launchpad blue hour | Glowing accents, soft bloom |
| Pottery Village | Clay kiln noon | Daylight and painted atmosphere |
| Redwood Ridge | Sun slanting through cedars | Daylight and painted atmosphere |
| Wind Farm Rally | Sea breeze on the headland | Daylight and painted atmosphere |
| Europa Iceworks | Jupiter over blue ice | Glowing accents, soft bloom |
| Paper Parade | Painted paper daylight | Daylight and painted atmosphere |

## Living skies

Twenty generated distant panoramas sit behind the actual 3D route. Twelve instanced cloud or nebula/mist cards drift slowly per scene; night scenes add a bounded star field. The coastal panorama has a separate single sun. Canyon retains large far mesa silhouettes. Panorama seams use mirrored repetition and feathered vertical edges. These are lightweight painted layers, not volumetric clouds. Original art and exact prompts are in art-direction/SKY-PROMPTS.md.

## Edges, shading and glow

The direct renderer requests native MSAA. With effects enabled, a dedicated HDR scene target chooses 4x or 2x MSAA from the GPU's supported sample counts; unsupported multisampling falls back to FXAA. The two compositor targets are single-sampled and have no depth buffers. Only the geometry pass pays for MSAA.

New installations enable restrained eight-sample SSAO at half width and height. It adds contact depth and remains optional in settings. Transparent atmosphere and effects do not write into AO/depth. Auto disables SSAO after sustained frame intervals above 27 ms, then can disable post-processing above 30 ms. Battery Saver uses the direct renderer, painted/vertex shading and the existing glow geometry. Devices without floating-point render targets also keep the direct rendering fallback.

Bloom extracts only bright HDR highlights into a quarter-width/quarter-height target, applies a separable blur and adds a modest halo. The dark worlds use emissive runway strips, beacons and selected cyan windows, plus small additive road halos. They do not add a point light for each sign or booster.

## Jump photograph and pause

Once the car clears the takeoff lip and is over the gap, a 0.36-second automatic freeze accompanies an angled photo camera, a brief low-opacity shutter flash and a frame outline. The praise and three-star badge sit above the car. Portrait views move the camera farther away to retain the full car. The game resumes without requiring a tap.

Depth-based background blur runs only during the photo moment and pause, keeps foreground/car pixels sharp, and reuses the SSAO depth when available. A paused scene renders once and holds its frame until settings or size change. Gentle Camera removes photo motion, flash, freeze and DoF while retaining the jump reward.

Race controls and all modal buttons share outlined, raised blue tiles, with lime primary actions and gold world-selection actions. The short-landscape pause menu uses two columns so Resume, Restart, Worlds, Home and Settings stay visible.

## Verification

Run tests/presentation.mjs against the QA preview for all twenty lighting profiles, moving atmosphere, combined MSAA/SSAO/bloom, pause focus, photo text/car separation and full-car framing at three aspect ratios, plus Gentle Camera. Measurements are in PERFORMANCE.md and docs/verification/. Physical Android GPU, battery and thermal performance are not yet measured.
