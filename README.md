# StatForge v0.1.0

A mobile-first personal workout tracker built with React, Vite and TypeScript. The campaign follows the device's local Sunday–Saturday week.

## Start training

Select Sunday on Home to preview the eight-exercise chest and triceps session. Use Edit plan to change sets, reps, minutes or rest days. These are recurring templates. The 60-minute target includes transitions and rests. Mark confirmed equipment in Settings and replace unavailable exercises. The checklist is advisory.

Start workout copies the selected plan. Use kg **per dumbbell**, minutes and metric cardio units. The final cardio block defaults to treadmill with a Use StairMaster option. Log each set, undo mistakes before finishing and finish whenever ready. Fewer sets and extra rest days carry no penalty. Pause stops session time. The rest countdown uses wall time.

## Development and verification

Use Node 24. Run `npm ci` then `npm run dev`. For the production PWA run `npm run build` then `npx vite preview` on localhost.

Run `npm run lint` and `npx playwright install chromium` followed by `npm test`. Alternatively set CHROMIUM_PATH to a local Chromium executable. The tests build the production bundle and run against Vite preview.

## Netlify deployment after approval

1. Import the GitHub repository into Netlify and select the approved branch. Leave the base directory at the repository root.
2. Use the checked-in netlify.toml settings with Node 24, build command `npm run build` and publish directory `dist`.
3. Verify on an HTTPS preview before publishing. Load online once, wait for service worker installation, then use Install app or Add to Home Screen where supported. Reload offline and check Train and History. Use the same origin and browser for ongoing tracking.

## Storage and limits

IndexedDB holds separate entity collections in one atomic v1 snapshot behind the StorageAdapter interface in data.ts. IDs link session items, sets, cardio and weight records. Measurements have a reserved collection only. A future Sheets adapter needs authentication and conflict handling. No sync or account is configured.

Use one tab and one device at a time. Clearing browser data, eviction or switching origins can make local history unavailable. Settings exports completed workouts as CSV (session and detail rows) or all local data as JSON. Keep exports private. There is no import or completed-session editor. Personal records track maximum logged load per exercise. Equipment photos and advanced game mechanics are deferred.
