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

From the collar tie-up: X standing octopus bar (a kick to the gut, then a leap onto the bent-over opponent: legs locked round the neck in a figure four, far arm hauled straight up). The double leg is still on X when you are standing apart.
From full mount: B reverse headscissor; Y mounted smother (pin the wrists, wrap the head, then haul it up off the mat; it drains stamina fastest).
From the bottom in guard: R figure four (three stages: both hands on the head with the free leg swaying, straight headscissor, then flat on the mat), L side headscissor.

When a big button appears, press the same button to counter. If A and B feel backwards, use Options, Swap buttons.

## Where things are (`app/src/main/assets/js`)
- `roster.js` wrestlers, stats, outfits
- `poses.js` every hold, position and throw
- `game.js` match rules, AI, move lists, submission battle
- `body.js`, `rig.js`, `anim.js` character meshes and animation
- `render.js` arena, lighting, shaders
- `main.js` menus, career, HUD


## Hold status

| Hold | Status |
|---|---|
| Figure four into headscissor | Partially finished |
| Guillotine choke | Partially finished |
| Mounted smother | Partially finished |
| Reverse headscissor | Partially finished |
| Side headscissor | Partially finished |
| Cross armbar, americana, rear naked choke, Boston crab, ankle lock, camel clutch, octopus bar | Unfinished |

## Holds and body damage

Every hold tightens through stages. Fill the bar and it steps up; let it empty and it slips back. Each hold attacks one body part (head, arms, body or legs), and throws, grinding and time spent in a hold all wear that part down. A fresh fighter only taps in the last stage. The more hurt the part is, the earlier they tap; the stage marked TAP is the one that finishes it.
