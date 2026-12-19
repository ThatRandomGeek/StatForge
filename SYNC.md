# Offline schema and future Google Sheets design

StatForge 0.1.5 is local only. The StorageAdapter interface in data.ts separates the React application from the IndexedDB snapshot. It uses database statforge, store state and the existing v1 key. The snapshot version is independent of the IndexedDB version. No remote adapter, OAuth client, API key or upload is present.

## Migration

schema.ts parses unversioned 0.1.0, 0.1.1, 0.1.2, 0.1.3, 0.1.4 and 0.1.5 snapshots. The older seven routines stay first in their original order and the two Functional Forge weeks follow them. Catalog IDs are stable strings and user records use UUIDs. The installer matches existing named exercises and equipment before adding defaults. It associates the supplied inventory with Bartolo Forte. Legacy equipment availability flags are retained separately from the new profile assignments. Existing completed logs keep their original lb or kg strings. Old draft kg inputs convert to lb for continued entry. Historical loads without explicit mode are labelled in History and excluded from known-load volume. Editing such a set explicitly assigns a method. Old records remain separate from newly measured performance.

settings/local and table/id entries in the metadata map have createdAt, updatedAt (Unix milliseconds), status and optional deleted flag. Migration time is the first local tracking timestamp for old rows. Original session and measurement dates remain the event times. Deletions leave metadata tombstones. The current app uses local status only. A local restore replaces the whole snapshot, including metadata. Export a backup before restoring.

### Guided workouts in 0.1.3

Only unfinished sessions enter the guided flow on upgrade. The cursor points to the first unresolved item. Each missing planned round gets a stable ID and its own item IDs. Completion is derived from the item’s saved logs, including side balance. A skipped station allows navigation but does not earn a completed round. Completed pre-upgrade sessions keep their recorded round counts. Work uses accumulated milliseconds and a running timestamp. Rest uses a deadline or a paused remainder. The UI stores its place separately from effort values.

The equipment keys second, belt, shrug, step, ball and neck survive the inventory corrections. The former shrug entry now identifies the Ground Base Jammer. Its two exercises use added plates. Station two has a separate exercise and equipment ID. Unchanged factory medicine ball entries become a light farmer’s carry on Friday and low step-ups on Saturday. Edits to those targets are retained and unavailable equipment is filtered when starting a session. Exercise diagrams ship in code and never occupy owner image fields. Carry distances in older logs are already feet per trip. No doubling, scaling, reseeding or personal record rebuild occurs during migration.

### Bodyweight training in 0.1.4

The one-time migration reuses push-up, front plank and modified side plank IDs and adds six exercises. Future Functional Forge sessions use the updated plan. The migration skips existing movements, retains custom target values when adjusting volume, and converts numeric modified side plank targets in that campaign from minutes to seconds. In-progress copies and completed session logs retain their original units and counts.

New plank items carry a seconds flag. Efforts store duration sec and, for lateral holds, side. A mid-exercise substitution can specify independent left and right counts in sideTargets. CSV includes these effort values through Set details. JSON also stores the targets and record metadata. Bodyweight records have a performance object with amount, unit and optional side. Read this field first. The legacy weight column carries zero for these records. Existing minute-only holds lack a side or a per-hold seconds entry and stay in history without retroactive duration awards.

## Proposed worksheets

Each worksheet should include a stable text ID plus createdAt, updatedAt, deleted, source device ID and revision. Validate numbers, units and references before applying an import. Store text as literal values, never formulas. Use explicit ordering columns for ordered arrays.

| Sheet | Fields beyond common columns |
| --- | --- |
| Settings | active gym and campaign, rest seconds, automatic rest, vibration, increment, schema version |
| Gyms | name |
| Equipment | name, category, verification, excluded, disabled, image reference |
| GymEquipment | gym ID, equipment ID, assignment using a composite key |
| Exercises | name, primary and secondary muscles, equipment ID, required accessory IDs, tracking method, category, resistance mode, unilateral execution, cues, mistakes, safety, alternative, difficulty, image reference, archive flag |
| Routines | campaign, weekday, name, minutes, rest, circuit ID |
| RoutineExercises | routine ID, exercise ID, order, count, target, distance in feet, estimate flag, seconds, load, per-side, optional and circuit flags |
| Sessions | routine ID, gym ID, name, start, end, elapsed, running and rest timestamps, paused rest, guided cursor, notice and recovery item IDs, notes |
| SessionItems | session ID, exercise ID, order, copied targets, skip, round index, draft values, substitution links, work timer |
| Circuits | routine or session ID, target, completed, between-station and between-round rest seconds |
| Rounds | circuit ID, ordinal, completion |
| Sets | session, item, exercise, gym, equipment and round IDs, mode, method, implements, reps per side, original load and unit, stack selection, RIR, RPE, technique, notes |
| FunctionalEfforts | set ID, variation, added plates, optional empty sled, load per implement, implement count, side, feet per trip, estimate flag, trips, duration and rest seconds |
| Intervals | set ID, work seconds, recovery seconds, cycles |
| Cardio | session, item, exercise and equipment IDs, minutes, km, speed, incline, level, floors |
| Measurements | event date, original weight and unit, waist inches, notes |
| Records | exercise, equipment, gym, resistance mode, implement count, log ID, scope, raw maximum, performance amount, unit and side |
| Changes | table, record ID, device ID, revision, operation, timestamp, acknowledged revision |

Functional efforts currently share the set ID. Rounds and work intervals carry separate stable IDs. Derived totals are recomputed from logs. The future adapter should map catalog defaults explicitly and preserve unknown values as blank. Machine stack numbers are selection labels, never comparable to plate loads or another machine.

## Remote work still required

Before enabling any remote writes, obtain owner consent and implement a supported OAuth flow, scoped access, secure token handling and account disconnect. Keep image bytes local unless separately authorized for private Drive file storage. Queue offline operations with idempotent keys and last acknowledged revisions. Reconcile rows by table and ID, never spreadsheet row number. Detect parallel edits and deletion conflicts, present a review, and retain both versions until resolved. Apply validated changes transactionally and retry interrupted batches without duplicating logs. Current timestamps alone cannot resolve multi-device conflicts.

### Final v0.1.4 campaign revision

The optional snapshot field `forgeRevision: 1` distinguishes the reconciled plan from earlier 0.1.4 previews. The first upgrade corrects equipment availability and matches factory entries by ID and prescription before replacing them. Subsequent loads preserve local inventory changes. Active workout copies and past logs keep their existing values. New session entries may include `sourceId`, a reference to the original routine exercise for explicit recurring substitutions. Missing or unmatched references permit session-only changes. Unknown ball load remains absent and contributes no known pounds.

### Cable training in 0.1.5

The installer appends seven forge-hd routines with independent IDs and circuit state. Campaign selection, existing plans and session copies are retained. The existing dual station, handles, bar and rope keep their IDs. New attachment keys are longbar, ankle and vbar. The dedicated lat pulldown and row machines remain distinct from the HD1900.

The values map on drafts and logs holds station, attachment, pulley, position, setup, cables, unit and stack selection. CSV includes these in the logged values column. Comparison uses the actual gym, station, exercise, configuration and side. Each log can support a selection record plus distinct performance records for each side. Performance comparisons include the selected stack value. Earlier logs have no inferred setup.

The local conversion registry in cable.ts is empty. Add only verified machine, cable-count and unit profiles with a source and an exact lookup from selected value to total external pounds. A future verified log stores actual.lb and actual.source. Never interpolate, assume a ratio or revise historical selections. Imported actual loads must match an approved profile. There is no remote synchronization.

### Adventurers in 0.1.6

The local schema adds seven quest routines alongside the previous 21. Keep historical session snapshots intact. Recovery rows use their own ID, parent session and item, kind, start time, planned seconds, extensions, actual seconds and skip flag. A pending timer has no actual duration yet. Preserve the deferred cursor and paused milliseconds. Do not count recovery as exercise.

For chart-based sets retain stacks.first and optional stacks.second independently with pin, selected and approximate pounds, profile version, units and source. Keep attachment, cable count, side and pulley metadata with the effort. Chart estimates stay separate from verified total loads. Preserve index values verbatim. Band logs reference the specific color equipment ID. Settings include audio preferences, exclusions and anchor confirmation. No remote writes are enabled.
