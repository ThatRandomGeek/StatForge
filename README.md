# StatForge v0.1.7

[Three-set week, timing assumptions and upgrade notes](CHANGELOG.md)

[Adventurer week, illustrated guide, recovery and PWA updates](docs/v016/README.md)

A mobile-first personal workout tracker built with React, Vite and TypeScript. The campaign follows the device's local Sunday–Saturday week.

[HOIST cable week and illustrated setup guide](docs/v015/README.md)

Choose earlier weeks in Campaign. Existing custom routines remain available. Keep this site on the same origin and reopen online to receive service worker updates. Never clear site storage to update.

[Release notes and iPhone acceptance checklist](CHANGELOG.md)

## Bodyweight training

[Weekly schedule, exercise illustrations and progression](docs/v014/README.md)

The Functional Forge now includes push-ups, sit-ups and planks. Log each side plank separately. Use the work timer or enter seconds directly. Bodyweight repetitions and timed records are separate from lifting volume.

## Start training

**The Functional Forge** is the default five-day campaign. Open Campaign to select the original week, change targets, add or substitute movements, or start an unscheduled activity on a rest day. Sunday and Thursday are scheduled recovery. Aim for about an hour, moderate loads, controlled repetitions and 3–4 reps in reserve. Take extra breaks or finish early. Suggestions require a controlled set at the top of the rep range with at least three reps left. No resistance is increased automatically.

Settings → Gym profile manages Bartolo Forte and additional gyms. Assign and verify equipment before use. Disabled items are excluded from future sessions. Cable ropes are separate from sled attachments. Use a locked, stable aerobic step only for controlled bodyweight step-ups. Medicine balls are confirmed. Leave unknown weights blank. The leg press is unverified. Sled pulls, backward drags and slams are excluded from the default schedule. Slams need a suitable ball and gym permission. Add your own images via the equipment or exercise editor. PNG, WebP and JPEG files up to 16 MB are resized to at most 960 px and stored locally as JPEG. Replace or remove them there. Backups include images.

Train copies the plan and shows one exercise at a time. Tap the diagram for setup, muscles, safety and alternatives. Check the selected resistance mode before logging. After each log, check the count at the top. The last required effort turns the page and the final exercise opens review. Use Overview to visit another exercise, Previous to correct a set, and Add Extra Set only if you want more work. Substitution keeps earlier logs and replaces remaining work today. Select **Also update future workouts in this routine** to change a linked campaign entry too. Older sessions and ad hoc exercises support today-only changes. Finish lists unfinished work and lets you end early. [View the mobile walkthrough](docs/v013/README.md).

A paired dumbbell press counts two implements, the overhead triceps extension one. Machine selections and assistance stay out of known-load volume. Plate-only volume uses added plates and excludes unknown base resistance. Personal records are grouped by gym, exercise, equipment, resistance method and implement count. Historic logs retain the original source values. Use History to review the summary, notes or set corrections.

The sled lane defaults to an estimated 30 ft in Bartolo Forte. Enter actual feet per trip and clear Estimated lane length when measured. Leave an unknown empty sled blank. Loaded carries default to 60 ft per trip, down and back along the estimated 30 ft lane. Select One way for 30 ft or edit Feet / trip. Check the live total and the prefilled values from the last comparable effort. Each exercise remembers its own distance. Log each suitcase side separately. Monday prescribes three efforts on each side. With Target per side disabled, a two-effort target means one left and one right. Distance is trip length × trips, independent of implement count. Longest carry means greatest total distance in one effort. Conditioning minutes use logged effort duration and complete work/recovery intervals. Cardio uses minutes and kilometres.

Saturday starts with three comfortable circuit rounds. The app advances through the scheduled stations in each round. Skipped stations let you continue. Only rounds with every station completed count. Extra rounds are optional. Pause and resume from Train. Use Start work for an optional stopwatch. Stop copies the time into the form for review. Log explicitly. Rest uses a saved absolute deadline. Pause, extend or skip it as needed. Optional foreground vibration depends on browser support and does not promise background delivery.

## Development and verification

Use Node 24. Run `npm ci` then `npm run dev`. For the production PWA run `npm run build` then `npx vite preview` on localhost.

Run `npm run lint` and `npx playwright install chromium` followed by `npm test`. Alternatively set CHROMIUM_PATH to a local Chromium executable. The tests build the production bundle and run against Vite preview.

## Netlify deployment after approval

1. Import the GitHub repository into Netlify and select the approved branch. Leave the base directory at the repository root.
2. Use the checked-in netlify.toml settings with Node 24, build command `npm run build` and publish directory `dist`.
3. Verify on an HTTPS preview before publishing. Load online once, wait for service worker installation, then use Install app or Add to Home Screen where supported. Reload offline and check Train and History. Use the same origin and browser for ongoing tracking.

## Storage and limits

The app upgrades the existing IndexedDB state in place, retaining IDs, kilogram log entries, active sessions and records. New entries use pounds. Legacy record weights remain kilograms internally. See [SYNC.md](SYNC.md) for the migration, change metadata and proposed Google Sheets tables. The StorageAdapter interface remains local only. No account, Google authentication or live sync is configured.

Use one tab at a time. Clearing browser data, eviction or switching origins can make local history unavailable. Before an upgrade or restore, use **Settings → Export JSON**. The versioned backup includes notes, measurements, drafts and images. Keep it private. CSV is for completed workout analysis.

**Restore JSON backup** accepts the original unversioned v0.1.0 export and v0.1.1, v0.1.2, v0.1.3, v0.1.4, v0.1.5, v0.1.6 or v0.1.7 JSON. Check the record counts before confirming. Restore replaces the entire local snapshot in one IndexedDB transaction and reloads the app. Invalid references, duplicate IDs and unsupported versions are rejected. Repeated restores replace the same data without appending copies.

The free Netlify configuration is unchanged. SF-BUG-001 reserves space for detected external fixed Netlify badges and iPhone safe areas. Verify the real branding overlay and physical phone behavior on an approved preview.
