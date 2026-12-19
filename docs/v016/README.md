# Adventurer’s Training Update · 0.1.6

Use Campaign to choose Adventurers or a saved older week. The new week is the default for Functional Forge users. Original campaign users retain their selection. Old custom plans stay selectable and are never overwritten. A workout already underway keeps its snapshot.

| Day | Adventurer | Plan |
|---|---|---|
| Sunday | Rest | Optional unscheduled activity |
| Monday | Dwarf Warrior | Iron Caravan · pulldown, single-arm row, curl, face pull, farmer’s and suitcase carries, sit-ups and side planks |
| Tuesday | Half-Orc Barbarian | Siege Engine · sled, belt squat, pull-through, standing leg curl, optional band bridge and plank |
| Wednesday | Elf Ranger | Pathfinder · chest press, fly, triceps, Pallof press, woodchop, push-ups, sit-ups and walking |
| Thursday | Rest | Optional unscheduled activity |
| Friday | Tiefling Fighter | Battle Forge · shoulder and single-arm presses, lateral raise, face pull, optional Jammer, push-ups, sit-ups and loaded carries including medicine ball |
| Saturday | Human Monk | Gauntlet · sled, farmer’s carry, bear-hug carry, single-arm row, Pallof press, push-ups and plank |

Aim for about an hour including warm-up and cooldown. Keep 3–4 reps in reserve, take extra breaks or finish early. Three comfortable rounds add volume on Saturday. Keep resistance conservative. Use Settings to manage exclusions. Lunges are excluded by default. Skip painful movements.

## Recovery and resistance

The old circuit could combine a logged recovery station with automatic rest. The new circuit has seven work stations. Each round has six 15-second transitions. The first two rounds end in one 60-second recovery each. Go straight to cooldown after round three. Standard rest starts at 60 seconds for new users. Existing preferences survive. Edit the circuit or set transitions to zero. The session tracks planned, extended and elapsed timer time separately. Pausing freezes remaining time. Skipping ends a timer silently. The two factory recovery steps are filtered on new starts of older plans when unchanged. Existing sessions and custom active recovery are preserved.

The HD1900 selector uses the supplied 16-entry chart in pounds. Pin 9 selects 56 lb with approximately 28 lb lifted. Dual stacks have independent pins. No combined load is inferred. Use manual entry for unknown configurations. Existing index or stack entries never become pins during migration. The sled defaults to 30 ft and each loaded carry to 60 ft. Previous comparable trips and custom targets can override these defaults. Check the distance before logging. Prior 30 ft carry values alone cannot establish intent.

Green, blue and red long loops have no assumed ratings. Record configuration and color. Inspect bands before use. Confirm a rated anchor before enabling anchored rows.

## Art and provenance

![Five character examples with start and finish positions](party.png)

Original local SVG geometry and character layers in illustration.tsx and party.tsx use the existing project anatomy renderer. The image above is a capture of the renderer. No external character art or gym photos are bundled. Five adventurers cover 48 scheduled slots across 28 exercise IDs including warm-ups and cooldowns. The library renders 93 illustrated exercises, including seven band movements, with 36 additional HOIST start panels. Toggle standard anatomy in the guide. Red and orange denote primary and secondary muscles. Schematics simplify body proportions, grips and perspective. Cable drawings show recommended setups and do not change with custom hardware. Independent anatomical and physical machine review remains advisable.

## Updates and device acceptance

The existing URL, manifest scope and start URL remain unchanged. Load online first. The old 0.1.5 client may need all windows closed and the same shortcut reopened once for its waiting worker. Never delete site data. Subsequent checks run on launch, foreground, reconnection and every 30 minutes while visible online. Settings shows status. A waiting update defers activation during training. Close other StatForge windows if activation is pending. Only obsolete shell caches are retired.

Run npm ci, npm run lint, npm audit and npm test with Node 24 and Chromium. Run node verification/upgrade.mjs /path/to/clean-v015-dist after building to reproduce the upgrade simulation. Netlify builds main using npm run build and publishes dist. Check the homepage, asset hashes, sw.js and offline operation after deployment.

Physical iPhone checks remain manual.

- Open the original bookmark and Home Screen icon online. Confirm version, history, photos, custom plans and active session recovery. Reopen offline.
- Check all six tabs around the badge and safe area. Focus numeric fields, dismiss the keyboard, rotate and advance several times.
- Test sound after tapping the screen. Listen for two short rest tones, one longer work tone and three short round tones. Verify silence on skip. Repeat with silent mode, music, screen lock, backgrounding and Home Screen mode. iOS may suspend Web Audio or restrict vibration. Elapsed time is based on timestamps. Late alerts may be suppressed.
- Verify pin 1 and 16 boundaries, separate stack recall and both diagram views. Check both sides, all three rounds, pause and skip, and direct cooldown.
- Check for an update while training. Confirm no interruption, finish, then check offline history and exports.
