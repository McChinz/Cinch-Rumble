# Cinch: Submission Wrestling

3D submission wrestling for Android (built for the Retroid Pocket 6, runs on any phone with OpenGL ES 3).

## Build
Every push builds an APK with GitHub Actions. When the run is green, open Releases on the Android device and tap `Cinch.apk`. New builds install over the old one and keep saves.

## Controls
| | Standing | In a position | In a submission |
|---|---|---|---|
| LS | Move | Drag toward the ropes or centre | Keep the marker in the band |
| A | Lock up | Shown on screen | Squeeze or fight |
| B | Defend (hold) | Shown on screen | |
| X | Shoot for a double leg | Shown on screen | Crawl to the ropes (defending) |
| Y | Taunt | Shown on screen | |
| LB / RB | | Submissions | |
| LT / RT | | | Zoom out or in (or pinch) |
| RS | Turn the camera all the way round, up and down. Press it to zoom | same | same |

During holds the camera cuts to close-ups as each stage locks in. Turning it yourself (RS, or drag the ring and pinch) keeps your view until 5 seconds after you let go, then it glides back. Options > Hold camera > Steady turns the close-ups off. Skin presses in where bodies touch, sweat builds up as wrestlers tire, and faces and eyes follow the match.

From the collar tie-up: X standing octopus bar (a kick to the gut, then a leap onto the bent-over opponent: legs locked round the neck in a figure four, far arm hauled straight up). The double leg is still on X when you are standing apart.
From full mount: B reverse headscissor; Y mounted smother (pin the wrists, wrap the head, then haul it up off the mat; it drains stamina fastest).
From the bottom in guard: RB figure four (three stages: both hands on the head with the free leg swaying, straight headscissor, then flat on the mat), LB side headscissor.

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

## Bodies, squish and speed

Only Mila and Dane are in the game for now (`roster.js`). Her five character, body and outfit slots are unchanged.

**Squish.** Thighs, bust and rear flatten under pressure and swell to the sides. It is worked out from where the bodies touch while drawing, so it applies to every move, including saved ones, and never changes a pose. Softness is per body type: Customize Mila, Edit body, Squish, with pads to test it.

**How a frame is drawn** (`render.js`). Each body is posed, squished and pressed once on the graphics chip (transform feedback) and that result is used for shadows, depth and the final picture. Every body part has its own small shader. Far away, a lighter set of triangles is used. The 3D picture shrinks a little when frames run late and grows back when there is room. Options, Show speed prints the numbers.

## Move maker

Title menu, **Customize Mila**, **Move list**, **Move maker**. Up to 50 saved moves. Build moves for Mila by posing her and Dane; they appear in `Cinch.apk` matches (not the Godot viewer).


**Screen.** Top: Mila or Dane, Move or Turn, undo, Ghosts, Highlight (clipping), hide the buttons, menu. Left: poses and quick views (press Front or Side twice for the opposite side). Right: only what fits the joint you picked. Bottom: playback, key settings and the timeline. The numbers along the top of the timeline always scrub; pinch or use the minus and plus to zoom it.

**Controller.** D-pad hops between joints and on to the buttons, A selects, B goes back, X plays, Y switches wrestler, LB and RB step through keys, Select switches Move and Turn, Start opens the menu, pressing LS hides the buttons, RS looks around (press to fit). LS moves or turns the joint: a light push is slow, LT is very fine, RT moves nearer and further or twists.

**Help.** Hold Select anywhere for a help screen that covers every feature (`js/help.js`).

**Several keys.** Menu, Pick several keys: tap keys or drag across them, then move, copy, paste or delete them together. Pasting makes room by moving later keys back.

**Backups.** Move maker, Back up or restore: writes one file with all moves, poses, outfits, characters and settings. Add from a backup never removes anything. Replace swaps everything and can be undone.

1. **New move**: start from a position.
   **Edit moves** opens the 12 finished holds with all their key frames, stages and loops. The first change makes a version of yours that Mila uses in place of the original; **Restore original** brings the old one back.
2. **Move** mode: drag a dot (head, chest, hips, hands, feet, elbows, knees) and the limb follows. The coloured arrows move along one direction. **Turn** mode: tap a joint, drag a ring.
3. **Anchor** keeps a hand or foot on its spot, **Attach to him** makes it stick to the other wrestler, **Flat** lays it down. **Limp (gravity)** lets an arm or leg fall: it swings, hangs, and rests on the mat or on whoever is under it.
4. **Add key**, change the pose, **Play**. The game fills in the frames between keys. Dragging a limb between two keys adds a key there. Drag a key on the timeline to change its time.
5. Holds: mark the key where each **hold stage** starts (1, 2, 3). Stage 1 is where the submission begins. To make a stage loop, put a later key on **Loop to stage**; the motion between them repeats until the hold moves on. Strikes: set an **Impact** on the key that lands, with the body part it hurts. Impacts work inside holds too.
   **Cross ankles** locks both legs in one tap, and **Keep ankles crossed** moves them as a pair. **Props and effects** (Menu) adds shapes and sprays to a key. A prop starts in the middle of the body and goes anywhere with the **Toe to head**, **Left to right** and **Back to front** sliders. New shapes, effects, faces and clothes are added at the end of the lists in `props.js`, `anim.js` and `kit.js`.
   Hold your finger on a stage's bar for its **Struggle** and **Squeeze** sliders. **Dane's hands** picks which of his arms takes hold of which of Mila's arms or legs, or of a spot you tap on her, and **Dane fights** sets how hard it pulls (0 only holds on). On leggings, spandex, tights, fishnets, socks and long gloves he pulls the fabric out until his grip slips and it slaps back; each has a stretch slider under Edit outfit. **Dane fades** makes his whole body go loose. **Pries her legs apart** is a tug of war between Dane fights and her Squeeze, and the hold hurts less while her legs are open. **Dane desperate** makes him thrash, kick and grab somewhere new all the time. Struggle moves the head, body and hips; Pressure has its own amount for each arm, each leg, the core and the head, and makes them shake, tighten or move more. **Smooth** keys pass through a pose without stopping, so several keys make one flowing move; pick **Stop** for a pause, and **Even pace** respaces the keys of a loop. **Breathing and moving** gives Mila and Dane each a slider for breath and for small shifts, so no two passes over a key look the same. **Damage** sets how hard a stage hurts and how fast it fills the bar. Holds can have up to 4 stages and an **H** stage, a short scene after the match-ending tap whose loop plays as many times as you type in. In a move's settings, **Also hurts** adds a second body part. A hold keeps still unless these, a loop you made, or a kick in the hold move it; **Loop still / Loop moves** switches a stage's loop. Both run on top of your keys and never change them. Anchored hands and feet stay where they are, and whoever is on top is carried along.
   Hold your finger on a key to copy it, make it a stage, loop or delete it. Hold an empty spot on the timeline to paste.
   **Mirror to R leg** (or L leg, R arm, L arm) appears when a limb is chosen and gives the opposite limb the same pose. It is nudged only if it would go through a body or the mat.
   **Keys only hold what you change.** A key added between two others leaves every part alone until you move it, so the rest of the motion flows straight through. Filled dots are set at this key, hollow dots pass through. **Set at this key / Flows through** switches a chosen part, and **Let rest flow** frees everything an older key does not really change.
   **Hold a joint** to copy that limb or joint, paste, or start **Multi select** (tap joints, then Copy joints or Save as pose). Paste on any key only changes the copied joints.
   **Poses** has ready-made and saved poses. **View** turns on ghosts (blue = key before, orange = key after) and red marks where bodies overlap too much. **1x** switches to half and quarter speed, **⟲** repeats part of the timeline (hold the timeline for Repeat from / Repeat to).
6. **Done**: **Put on move list** picks a grapple and one of its three slots, or **Try it**. A tryout ends with **Try again**, **Back to key frames** or trying it from the other side. Copy move code / Paste a move code backs moves up.

Joints stop at human limits and limbs move out of a body they are pushed deep into (`Human` and `Solid` in `js/moves.js`). Poses that start past a limit, such as a wrenched arm, keep it but go no further.

Controller: right stick looks around, left stick moves the chosen dot, L/R previous and next key, A play, X Move/Turn, Y Mila/Dane, B done.

## Customize Mila

- **Outfit** and **Body type** switch between the presets, your current custom one, and your saves. **Gloves** turns them off with any outfit.
- **Edit outfit**: starts as a copy of what she has on. Top, bottoms, waist, legwear, shoes and gloves mix freely, with sliders for length and tightness. **Save this outfit** has five slots.
- The **Frilled crop top** has **Frill length** and the **Loose crop top** has **Top length** (10 is as designed, 0 is shortest, 25 reaches the waist).
- Skirts also have **Stiffness** (8 is ordinary cloth, 0 sways the most, 25 barely moves) and **Under skirt**: a matching lining, spandex shorts, bikini bottoms, high-waist briefs or briefs, with their own colors, material and pattern.
- **Plaid and checks** is a preset made of the **Puff-sleeve crop**, leggings with **Front ties**, **Ankle-strap platforms** and a **Tattoo choker**. Each piece can be used alone: **Ankle straps** go with bare feet or any low shoe and join the back of a pump, **Platform pumps** are the same shoe without the strap, **Ankle trim** is for leggings, capris and flared pants, and **Front ties** also fit spandex and biker shorts. The platforms take a pattern over the heel and platform too, and the patterns **Checkerboard** and **Bold plaid** work on every main fabric.
- **Colors and materials**: each part has a color, and the main fabrics also have a material and a pattern with its own color and size. Lace and mesh are lined over the bust and hips. Parts are listed in `js/kit.js`.
- **Edit body**: sliders from -25 to 25 for hands, feet, thighs, calves, hips, rear, waist, bust, chest, arms and muscle, with separate width and depth for thighs, calves and bust (`js/shape.js`). They reshape the finished mesh, so every outfit follows. **Save this body type** has five slots.
- **Jiggle** (in Edit body): on or off for bust, rear and thighs, each with an amount from 0 to 25. It is saved with the body type. The springs are in `js/rig.js`.
- **Hair** and **Makeup**: type and colors. They stay the same whatever she wears.
- **Saved characters**: five slots for everything together. **Reset to default** brings back the original and keeps your saves.
- Whatever is chosen here is used in every match, whether you play Mila or the CPU does. **Quick match** shows the same outfit, body type and glove rows when she is in the match. The CPU picks from her whole move list, including saved moves and edited holds.
- **Rotate**, **Auto rotate**, **View** and **Action** (stand, walk, jump, crouch, kick, punch) are for looking her over.
- **Move list**: three moves on each grapple point: front standing, back standing, and head, arms and legs on the ground face up and face down, plus one for when she is on her back.

## Grapples

In any position where you are in control, **R** opens the grapple. **Y**, **X** and **A** are the three moves, **B** cancels. On the ground, **L** and **R** (or up and down) switch between head, arms and legs.
