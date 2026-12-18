# Functional Forge · HOIST HD1900

Select **Switch to HOIST cable week** on Home or select **The Functional Forge · HOIST HD1900** in Campaign. StatForge keeps the previously selected plan until you switch. Switching never changes an active session. Use Move up and Move down in Campaign to change station order.

## Week

| Day | Main work |
|---|---|
| Vanguard · Sunday | Standing chest press and fly at mid-height, rope pushdown, push-ups, front planks, farmer’s carries and walking |
| Iron Caravan · Monday | Cable lat pulldown, standing single-arm row, cable curl, face pull, farmer’s and suitcase carries, sit-ups and side planks |
| Siege Engine · Tuesday | Sled, belt squat, pull-through, standing leg curl, optional hip abduction, front plank and walking |
| Pathfinder · Wednesday | Rest or easy walking, Pallof press, high-to-low woodchop, optional sit-ups, incline push-ups, planks and mobility |
| Sanctuary · Thursday | Rest |
| Battle Forge · Friday | Shoulder press, single-arm chest press, lateral raise, face pull, optional Jammer, push-ups, sit-ups and medicine ball carries |
| Gauntlet · Saturday | Warm up, then two rounds of sled pushes, farmer’s carries, bear-hug carries, single-arm rows, Pallof presses, push-ups, planks and recovery. Cool down after the rounds. |

Most cable movements start at two sets of 12–15. Use shorter, easier Wednesday efforts. Leave 3–4 controlled reps in reserve and take extra recovery as needed. An hour is a planning estimate. Use the adjacent low-pulley ankle-strap exercises on Tuesday only if the cuff fits securely. Avoid training to failure. For a new movement, try the lightest comfortable selection and skip it if setup is unclear.

## During training

Expand the machine name to adjust the attachment, pulley level, position number, cable count, stack units or notes. Use index for selector numbers and lb or kg for labeled weights. Use the same setting on paired cables and record the selection per stack. No inferred resistance is added to lifting volume. Verify the selected machine before logging. Changing the configuration clears the load. A unilateral repetition set includes the completed repetitions for each side. For anti-rotation holds, log each side separately using the timer or elapsed seconds.

Substitute prioritizes related movements on confirmed equipment. It preserves previous sets. Choose the recurring option only to change a linked routine. If a handle or rope is missing, disable it in the gym profile. A movement stays eligible if another compatible attachment is available.

## Artwork and movement review

![36 cable movements](cable.png)

The first four rows follow the upper and lower decals on PDF page 37 of the [HOIST HD-1900 owner manual](https://cdn.shopify.com/s/files/1/0057/5599/4225/files/HD-1900_om.pdf), checked against both owner-supplied photos. Row five and six cover the additional functional movements. Toe raise lifts the heels. Hack squat faces away with the grip behind the thighs. The seated pulldown starts on the floor. The donkey kick extends from a flexed knee, distinct from the straight-leg glute kick.

The exercise names, heights, muscle groups and recommended hardware are in cable.ts. The diagrams represent recommended setups. Some compound movements show paired handles where the decal shows one side. Attachment choices and coaching cues are practical recommendations, not manufacturer certification. The six existing poses and 30 new original inline SVG diagrams use the same StatForge renderer in illustration.tsx. The 86 guides are bundled for offline use. The contact sheet is rendered locally from the app. No owner photos, manufacturer artwork or third-party image files were redistributed. No separate artwork license is granted. Independent anatomical and coaching review remains outstanding.

## Manual iPhone checks

- [ ] Open the existing production origin online in Safari and the installed PWA. Close older windows, reopen and confirm v0.1.5. Check measurements, history, saved photos and any active timer before training.
- [ ] Switch to the HOIST week. Focus and dismiss numeric fields repeatedly, rotate, switch tabs and lock the screen. Check safe-area clearance, the branding badge and all six navigation controls.
- [ ] Verify exact pulley numbers, unit selection, attachment switching and previous settings. Check stack selections stay separate from external lifting volume.
- [ ] Verify side counts, two rounds, substitutions, undo and early finish. Confirm independent 30 ft sled and 60 ft carry trips.
- [ ] Reopen offline and check illustrations, draft values and timers. Export a fresh JSON backup. Never clear browser data to update the app.

## Release verification

Run npm ci with Node 24, npm run lint and npm test. Tests build the production bundle before running Playwright. To verify service worker upgrades, build commits 633d57f and eb4f227 separately. Serve each from a clean localhost origin, record a draft, switch the served directory to the new dist on the same origin, update the worker and wait for controllerchange. Reload offline and log the draft. Use test data only.
