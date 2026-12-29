# StatForge v0.1.7 · Workout Refinement

- SF-ENH-058 raises strength work to three sets. Enter both rep counts for unilateral rows and presses. Log side planks and Monday suitcase carries three times on each side. Resistance stays editable and uses comparable history only.
- SF-ENH-059–060 replace belt squats, pull-throughs and cable curls for legs in the new week. Tuesday has five minutes of treadmill walking, three sled efforts at 30 ft per trip, lying leg curls, leg extensions and standing dumbbell calf raises at 3 × 12–15 each, three farmer’s carries at 60 ft per trip, three 20–30 second planks and a 5–10 minute cooldown. The new calf diagram uses original local SVG geometry. The previous exercises remain available in the library.
- SF-ENH-061 favors dedicated leg machines and sleds, upper-body cables, dumbbells, back machines and core work appropriate to the selected area. HOIST pin values stay separate from dedicated machine selections.
- SF-ENH-062 keeps Sunday and Thursday free. Friday drops the overlapping optional Jammer press. Saturday retains seven stations, one effort each for three rounds with 15-second transitions and 60-second round breaks. No automatic recovery before the circuit or cooldown.

## Planning for about an hour

These are planning estimates. A working effort may take 30–60 seconds including both arms for paired entries. Allow 60 seconds of ordinary recovery and time to change equipment. Monday has 29 entries including separate sides, so expect roughly 60–75 minutes with 10 minutes of warm-up and cooldown. To keep to an hour on busy days, shorten accessory work or finish early. Tuesday has 18 efforts and extra sled setup time. Wednesday has 21 working sets plus 10 minutes of cardio. Friday has 18 sets plus two carry efforts. Saturday has 21 stations and 6½ minutes of programmed recovery. Shorter sessions are fine. Keep 3–4 reps in reserve and take extra recovery as needed.

## Upgrade and verification

The v0.1.7 migration adds a new seven-day template alongside the existing 28 routines. The Adventurers selection opens the revised week for future starts. Choose **Adventurers · v0.1.6** in Campaign to use the previous week including custom edits. Other campaign selections stay unchanged. Earlier workouts, logs, active timers and drafts keep their original IDs and targets. JSON restores follow the same migration path. No manual import is needed.

Run npm ci, npm run lint and npm test with Chromium. For an offline upgrade check, run node verification/upgrade.mjs /path/to/v016/dist after building. Use a clean profile on the preview origin, which has its own local storage. No deployment configuration changes are required by the app.

# StatForge v0.1.6

[Adventurer week, artwork provenance, update behavior and manual checks](docs/v016/README.md)

- SF-ENH-044–045 and 055–056 add five training days, two rest days, three Gauntlet rounds and direct cooldown.
- SF-BUG-004 and SF-ENH-046–048, 050 select a single recovery timer, record elapsed recovery automatically and add optional local sound patterns.
- SF-ENH-049 and 054 add paired HOIST diagrams and five original adventurer styles with standard anatomy available.
- SF-ENH-051–053 add long-loop bands, persistent exclusions and the HD1900 pin chart with independent stack records.
- SF-BUG-005 separates estimated carry and sled targets while keeping comparable previous trips.
- SF-ENH-057 adds safe waiting-worker activation, update status and build-specific offline caches.

# StatForge v0.1.5

Includes the unmerged v0.1.4 changes below. The previous production baseline was v0.1.3. [Cable week, artwork, setup guide and iPhone checklist](docs/v015/README.md).

- SF-ENH-031 and 038 identify the adjustable station as HOIST HD1900 and support all six confirmed attachments, including alternatives.
- SF-ENH-032 and 036 cover 24 placard movements plus 12 functional exercises. Thirty new local poses bring the total to 86.
- SF-ENH-033 and 043 add an editable cable week with grouped setups, two comfortable circuit rounds and manual ordering. Existing plans remain selectable.
- SF-ENH-034, 035, 039 and 040 add optional pulley position, cable count, stack units, setup memory and collapsible instructions. Actual resistance stays unknown until the exact configuration has verified data.
- SF-ENH-037 and 041 support mixed circuits, side-specific holds and equipment-aware substitutions.
- SF-ENH-042 distinguishes stack and performance records by comparable configuration. Historical selections are unchanged.

# StatForge v0.1.4

Included in the v0.1.5 production release candidate.

## Changes

- SF-BUG-003. The old clearance calculation could treat the entire gap below a keyboard-lifted badge as occupied. Position changes could also escape resize observation. Navigation now measures only badges near the bottom edge, hides during mobile keyboard entry, and checks fixed positioning again after viewport, focus, workout and lifecycle transitions. This reproduces and addresses a plausible cause in simulation. Physical Safari confirmation is pending.
- SF-ENH-024. Bartolo Forte’s leg press is unverified. Belt squats replace default leg presses. Previous logs retain their equipment and weight.
- SF-ENH-025. Confirmed medicine balls support bear-hug and front carries, squats, controlled rotations, woodchops and marching. Weight can be unknown. No throws, wall balls or slams are scheduled.
- SF-ENH-026. [Weekly plan and illustrations](docs/v014/README.md) cover six adjustable days, including optional Wednesday recovery and two comfortable Saturday rounds. Thursday stays free.
- SF-ENH-027. Substitutions use available equipment, retain logged work and replace remaining work. Today is the default. Recurring changes require an identifiable source entry. Verify load on the new movement.
- SF-ENH-028. Guided training shows one movement, effort counts and timers. Review unfinished work before ending early.
- SF-ENH-029. 56 local SVG exercise guides include the existing 42 and 14 new poses. These schematic guides have no independent anatomical review.
- SF-ENH-030. Nine bodyweight movements support easier variations, repetition or timed records and separate side requirements. Repetitions add no external lifting volume.

## Upgrade and verification

Export JSON privately before upgrading. [Storage notes](SYNC.md) describe the one-time plan update. Customized entries can retain older choices. Review Campaign before training. No Google Drive or Apple Health connection is enabled.

Lint, TypeScript, Vite production PWA build and 42 Playwright tests passed in Chromium. Coverage includes mobile simulations at 320, 390 and 430 px, 1280 px desktop, offline recovery, historical and active fixture upgrades, exports and restore. No owner database was used.

## Manual iPhone acceptance

- [ ] In Safari and the installed PWA, open and dismiss numeric inputs repeatedly. Rotate, switch tabs, lock and unlock. Check values, timer recovery and all six buttons above the home indicator and live Netlify badge.
- [ ] Check both seated row sets, two carry efforts, independent sled distance, each side plank and two rounds. Check advancement after rest, undo and early finish.
- [ ] Test today-only and recurring substitutions. Confirm original sets, future targets and blank incompatible loads.
- [ ] Reopen offline, expand guides, finish a test workout and check history, records and export. Test restore only on an isolated copy.

After owner approval follow [Netlify deployment instructions](README.md#netlify-deployment-after-approval). Use Node 24, npm ci, npm run build and dist. No branding changes are required.
