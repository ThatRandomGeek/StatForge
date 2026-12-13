# StatForge v0.1.2

A mobile-first personal workout tracker built with React, Vite and TypeScript. The campaign follows the device's local Sunday–Saturday week.

## Start training

**The Functional Forge** is the default six-day campaign. Open Campaign to select the original week, change targets, add or substitute movements, or mark Wednesday as optional rest. Thursday is scheduled recovery. Aim for about an hour, moderate loads, controlled repetitions and 3–4 reps in reserve. Take extra breaks or finish early. Suggestions require a controlled set at the top of the rep range with at least three reps left. No resistance is increased automatically.

Settings → Gym profile manages Bartolo Forte and additional gyms. Assign and verify equipment before use. Disabled items are excluded from future sessions. Cable ropes are separate from sled attachments. Unverified platforms, sled pulls, backward drags and slams are excluded from the schedule. Slams need a suitable ball and gym permission. Add your own images via the equipment or exercise editor. PNG, WebP and JPEG files up to 16 MB are resized to at most 960 px and stored locally as JPEG. Replace or remove them there. Backups include images.

Train copies the plan. Check Form & equipment and the selected resistance mode before logging. A paired dumbbell press counts two implements, the overhead triceps extension one. Machine selections and assistance stay out of known-load volume. Plate-only volume uses added plates and excludes unknown base resistance. Personal records are grouped by gym, exercise, equipment, resistance method and implement count. Historic logs retain the original source values. Use History to review the summary, notes or set corrections.

The sled lane defaults to an estimated 30 ft in Bartolo Forte. Enter actual feet per trip and clear Estimated lane length when measured. Leave an unknown empty sled blank. Log each suitcase side separately. Distance is trip length × trips, independent of implement count. Longest carry means greatest total distance in one effort. Conditioning minutes use logged effort duration and complete work/recovery intervals. Cardio uses minutes and kilometres.

Saturday starts with two comfortable circuit rounds. Log or skip each station, then use Complete round. The next round copies the current station choices. Extra rounds are optional. Pause and resume from Train. Rest uses a saved absolute deadline. Optional foreground vibration depends on browser support and does not promise background delivery.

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

**Restore JSON backup** accepts the original unversioned v0.1.0 export and v0.1.1 or v0.1.2 JSON. Check the record counts before confirming. Restore replaces the entire local snapshot in one IndexedDB transaction and reloads the app. Invalid references, duplicate IDs and unsupported versions are rejected. Repeated restores replace the same data without appending copies.

The free Netlify configuration is unchanged. SF-BUG-001 reserves space for detected external fixed Netlify badges and iPhone safe areas. Verify the real branding overlay and physical phone behavior on an approved preview.
