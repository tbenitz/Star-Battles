# Star Battles – Khepri Ridge

A single-player 3D conquest game for desktop browsers. Join the Rebellion to take the desert communications line, or fight for the Dominion. Nine allies and nine opponents fight alongside and against you.

## Play

Open [the game](https://tbenitz.github.io/Star-Battles/) once GitHub Pages is serving the root of main. For local development, serve this directory over HTTP. All runtime dependencies, fonts and models are in this repository. No account, API key or build step is required. Use a keyboard, mouse and WebGL 2 browser.

Select your faction with the badge above the unit name. Pick a card or press 1–5, then press Enter. Infantry starts in first person and vehicles in chase view. Change view at any time with V. The pause screen lets you redeploy in another unit without resetting the score.

Stay within a relay circle to capture it. The side with more nearby units moves the capture meter. An enemy relay must first be neutralized. Each relay you own earns one point per second. The first faction to 300 wins. Watch for warning rings when aircraft make strafing runs on held relays.

| Unit | Primary weapon | Q ability |
| --- | --- | --- |
| Ranger | Pulse rifle | Lob an ion grenade |
| Speeder | Burst lasers | Launch three seeker rockets |
| Strider | Twin repeaters | Chain an arc through up to five enemies |
| Siege Walker | Heavy cannons | Block damage for five seconds |
| Crawler | Plasma mortar | Restore 40% of maximum health to friendly units within 26 m |

| Input | Action |
| --- | --- |
| WASD, Shift | Move, sprint or boost |
| Mouse, arrow keys | Aim |
| Left click or R | Fire |
| Right click | Zoom |
| Space | Jump as Ranger |
| Q | Use unit ability |
| F | Mark the crosshair position for an orbital barrage within 135 m |
| V | Switch between first person and chase camera |
| Esc or P | Pause |
| M | Toggle audio |

Release fire to cool the weapon. Automatic repairs start after six seconds without damage. If mouse lock is unavailable, drag to aim or use the arrow keys.

## Credits and source

The existing [HW7_Details_ (RETRY_SCHOOL)](https://sketchfab.com/3d-models/hw7-details--retry-school-ae5c8e6f002047f6932eff4ea2588532) by [Vova Mills](https://sketchfab.com/vova_mills) is credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) in the GLB metadata. The original GLB is unchanged. The game separates, rescales, recolors and animates the vehicles at runtime, with added faction equipment, a rider and a turret. Third-party rights in underlying designs remain with their respective owners.

The infantry, rifle, aircraft, relay stations, desert environment and effects are generated in JavaScript. The game uses [Three.js](https://threejs.org/) r170 and its loaders and geometry utilities ([MIT](Three-LICENSE.txt)), and a Latin subset of Barlow Condensed Black Italic ([OFL](Barlow-LICENSE.txt)). The engine bundle can be regenerated with three@0.170.0 and esbuild using `esbuild engine-src.js --bundle --format=esm --minify --outfile=engine.js`.
