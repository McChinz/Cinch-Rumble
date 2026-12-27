# Cinch: Submission Wrestling

3D submission wrestling for Android (built for the Retroid Pocket 6, runs on any phone with OpenGL ES 3).

## Build
Every push builds an APK with GitHub Actions. When the run is green, open Releases on the Android device and tap `Cinch.apk`. New builds install over the old one and keep saves.

## Controls
| | Standing | In a position | In a submission |
|---|---|---|---|
| Left stick | Move | Drag toward the ropes or centre | Keep the marker in the band |
| A | Lock up | Shown on screen | Squeeze or fight |
| B | Defend (hold) | Shown on screen | |
| X | Shoot for a double leg | Shown on screen | Crawl to the ropes (defending) |
| Y | Taunt | Shown on screen | |
| L / R | | Submissions | |
| Right stick | Turn the camera | same | same |

From the bottom in guard: R triangle (squeeze it deep and it becomes the straight headscissor), L side headscissor, Y octopus bar.

When a big button appears, press the same button to counter. If A and B feel backwards, use Options, Swap buttons.

## Where things are (`app/src/main/assets/js`)
- `roster.js` wrestlers, stats, outfits
- `poses.js` every hold, position and throw
- `game.js` match rules, AI, move lists, submission battle
- `body.js`, `rig.js`, `anim.js` character meshes and animation
- `render.js` arena, lighting, shaders
- `main.js` menus, career, HUD
