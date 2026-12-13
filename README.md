# StatForge v0.1.1

A mobile-first personal workout tracker built with React, Vite and TypeScript. The campaign follows the device's local Sunday–Saturday week.

## Start training

Select Sunday on Home to preview the eight-exercise chest and triceps session. Use Edit plan to change sets, reps, minutes or rest days. These are recurring templates. The 60-minute target includes transitions and rests. Mark confirmed equipment in Settings and replace unavailable exercises. The checklist is advisory.

Start workout copies the selected plan. Expand **Form & equipment** during training for cues. Settings includes exercise search, filters, custom exercise creation, guidance editing and local PNG, JPEG or WebP references up to 1 MB each. Archived movements are hidden from pickers and remain in saved plans and history. Replace a movement before logging it, or add another exercise to continue after logging sets.

Enter pounds **per dumbbell**. Use the − and + buttons or type directly. The next set starts with the previous values. Leave external load blank or enter zero for bodyweight. Logging settings controls the weight step (5 lb initially), automatic rest and timer presets. Rest uses a persisted deadline and refreshes on return from background. Optional vibration requires browser support and a visible app. No lock-screen alerts are guaranteed.

Finish at any time. History opens the new summary, where notes and set corrections are saved locally. Volume sums external pounds × reps × implements. A paired press uses two dumbbells, a goblet squat uses one, and rows add the reps from both sides. Mark custom paired lifts at creation. Cardio uses minutes and kilometres. Personal records use the heaviest individual load per exercise. Stats shows the Character Sheet with distinct training days over the last 28 days and optional measurement changes since the first reading.

## Development and verification

Use Node 24. Run `npm ci` then `npm run dev`. For the production PWA run `npm run build` then `npx vite preview` on localhost.

Run `npm run lint` and `npx playwright install chromium` followed by `npm test`. Alternatively set CHROMIUM_PATH to a local Chromium executable. The tests build the production bundle and run against Vite preview.

## Netlify deployment after approval

1. Import the GitHub repository into Netlify and select the approved branch. Leave the base directory at the repository root.
2. Use the checked-in netlify.toml settings with Node 24, build command `npm run build` and publish directory `dist`.
3. Verify on an HTTPS preview before publishing. Load online once, wait for service worker installation, then use Install app or Add to Home Screen where supported. Reload offline and check Train and History. Use the same origin and browser for ongoing tracking.

## Storage and limits

The app upgrades the existing IndexedDB state in place, retaining IDs, kilogram log entries, active sessions and records. New entries use pounds. Record weights remain kilograms internally. The StorageAdapter interface remains local only. No account, Google authentication or live sync is configured.

Use one tab at a time. Clearing browser data, eviction or switching origins can make local history unavailable. Before an upgrade or restore, use **Settings → Export JSON**. The versioned backup includes notes, measurements, drafts and images. Keep it private. CSV is for completed workout analysis.

**Restore JSON backup** accepts the original unversioned v0.1.0 export and v0.1.1 JSON. Check the record counts before confirming. Restore replaces the entire local snapshot in one IndexedDB transaction and reloads the app. Invalid references, duplicate IDs and unsupported versions are rejected. Repeated restores replace the same data without appending copies.

The free Netlify configuration is unchanged. SF-BUG-001 reserves space for detected external fixed Netlify badges and iPhone safe areas. Verify the real branding overlay and physical phone behavior on an approved preview.
