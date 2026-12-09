# Food Timetable Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a small offline phone web app (PWA) that plans the week's meals as a timetable, logs food, drinks and water, and shows how much room is left today and this week.

**Architecture:** Plain ES modules with no build step. The logic lives in `src/*.js` as pure functions over one `State` object. It is unit-tested with Node's built-in test runner and loaded unchanged by the browser. UI modules in `src/ui/` render with a small `h()` DOM helper. `src/app.js` holds the state, saves it to `localStorage` after every change, and re-renders. A service worker caches the app shell so it works offline.

**Tech Stack:** HTML, CSS, JavaScript (ES2022 modules), `node --test` (Node 22, no npm dependencies), `localStorage`, Service Worker, Web App Manifest, Web Share API. Dev server: `python -m http.server 8080`.

**Spec:** `docs/design.md` (design) and `docs/food-data.md` (starter food values). Executors read both. The home screen mockup is "Layout 1" and the log sheet mockup is "Tap + → log on the spot", both in `.superpowers/brainstorm/1533-1796815413/content/combined-ac.html`.

## Global Constraints

- No framework, no bundler, no npm runtime or dev dependencies. `package.json` exists only for `"type": "module"` and the `test` script.
- Every file under `src/` must load in both Chrome (as `<script type="module">`) and Node 22. Logic modules must not touch `window`, `document` or `localStorage` directly. Storage is passed in.
- Dates are **local** calendar dates as `'YYYY-MM-DD'` strings. Never use `toISOString()` for a date key. Kenya is UTC+3, so it gives yesterday's date between 00:00 and 03:00.
- Weeks run Monday to Sunday.
- Meal slots: `'breakfast' | 'lunch' | 'supper'`. A log entry can also have slot `'other'`.
- Defaults: deficit 500 kcal. Target floor 1,500 (male) or 1,200 (female). Meal times 07:00, 13:00, 19:30. Workdays Mon–Fri. Work lunch 600 kcal. Water target 2,500 ml. Water glass 250 ml, bottle 500 ml.
- Copy is plain and never scolds: "650 left", "Over by 200", "1,350 under", "1,350 over". Numbers use thousands separators (`toLocaleString('en-US')`).
- Look: light mode only. Background `#fffdf9`, text `#2a2420`, accent `#d9603b`, under/green `#3f8f5a`, lunch segment `#f4b26b`, supper segment `#8fb996`, breakfast segment `#e9a3a0`, empty ring `#f1ebe2`, plain water `#4a90d9`, drink water `#a8c8ee`. Rounded cards, system font. It should feel playful, not like a spreadsheet.
- No reminders, notifications, accounts, network calls or analytics.

## Review Focus

1. **Logging just after midnight.** An entry at 00:30 Nairobi time must land on the new day, not yesterday. → `dates.test.js: dateKey uses local date after midnight` (Task 1).
2. **A food edited, hidden or deleted after it was planned or logged.** Past log entries keep their kcal. Plans use the food's current kcal, or the saved snapshot if the food is gone. → `plan.test.js: cellKcal falls back to snapshot when food deleted` and `state.test.js: editing a food does not change past log entries` (Tasks 4, 5).
3. **Importing the wrong file.** A plan file chosen in "Import backup", a backup chosen in "Import plan", or random JSON or text must show a clear message and change nothing. → `backup.test.js: readBackup rejects plan file`, `readPlan rejects backup`, `both reject garbage` (Task 8).
4. **Going over target.** A negative room left shows "Over by N", the plate ring doesn't draw past 100%, and the week shows "N over". → `day.test.js: formatLeft negative`, `week.test.js: over week` (Tasks 6, 7). The ring clamp is checked in Task 10's browser checklist.
5. **Saving fails** (storage full or blocked, e.g. private mode). The app keeps running and shows a visible "Couldn't save — export a backup" banner instead of losing data silently. → `state.test.js: save returns false when storage throws` (Task 4). The banner is checked in Task 9's checklist.

---

## File structure

```
food-timetable/
  index.html              app shell, loads src/app.js
  styles.css              all styling
  manifest.webmanifest    PWA manifest
  sw.js                   service worker (cache-first app shell)
  icons/icon-192.png, icons/icon-512.png, icons/icon.svg
  scripts/make-icons.mjs  writes the PNG icons with node:zlib (run once)
  package.json            {"type":"module","scripts":{"test":"node --test"}}
  src/
    dates.js     date-key helpers
    target.js    calorie and water targets
    foods.js     STARTER_FOODS from docs/food-data.md
    state.js     State shape, defaults, load/save, mutations
    plan.js      timetable cells and planned totals
    day.js       one day's numbers, slot logic, previews
    week.js      week strip numbers
    backup.js    backup and plan files
    app.js       app object, router, save + re-render
    ui/dom.js, ui/files.js, ui/setup.js, ui/home.js, ui/logSheet.js,
    ui/plan.js, ui/settings.js, ui/foods.js
  tests/*.test.js
```

## Shared types (used by every task)

```js
// Size:  { name: string, kcal: number, ml?: number }   ml only on drinks
// Food:  { id: string, name: string, kind: 'food'|'drink'|'dish',
//          sizes: Size[], hidden?: boolean, builtin?: boolean, alcohol?: boolean }
// Cell (stored plan cell):
//        { type:'food', foodId, sizeIdx, name, kcal }  // name/kcal = snapshot
//      | { type:'none' } | { type:'work' } | { type:'empty' }
// LogEntry: { id, date, time:'HH:MM', slot:'breakfast'|'lunch'|'supper'|'other',
//             foodId: string|null, name, sizeName, kcal, ml }
// Profile: { weightKg, heightCm, age, sex:'male'|'female',
//            activity:'sedentary'|'light'|'moderate'|'active',
//            deficit, targetOverride: number|null, waterTargetMl }
// State: { version:1, profile: Profile|null,
//          settings: { mealTimes:{breakfast,lunch,supper}, workDays:number[] /*1=Mon..7=Sun*/,
//                      workLunchKcal, lastBackupAt: string|null },
//          foods: Food[], plans: { [date]: { [slot]: Cell } },
//          log: LogEntry[], done: { [date]: { [slot]: true } } }
```

---

### Task 1: Project setup and date helpers

**Files:**
- Create: `package.json`, `.gitignore` (contains `.superpowers/`), `src/dates.js`, `tests/dates.test.js`

**Interfaces:**
- Produces: `dateKey(d: Date): string`, `parseKey(key): Date` (local midnight), `addDays(key, n): string`, `weekStart(key): string` (that week's Monday), `weekdayIso(key): 1..7` (Mon=1), `nowTime(d: Date): 'HH:MM'`, `timeToMin('HH:MM'): number`.

- [ ] **Step 1:** In the project root, run `git init`. Create `package.json` and `.gitignore` as listed.
- [ ] **Step 2: Write the failing tests** in `tests/dates.test.js`:

```js
test('dateKey uses local date after midnight', () =>
  assert.equal(dateKey(new Date(2026, 11, 9, 0, 30)), '2026-12-09'));
test('addDays crosses month and year', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});
test('weekStart returns Monday, Sunday belongs to previous Monday', () => {
  assert.equal(weekStart('2026-12-09'), '2026-12-07'); // Wed
  assert.equal(weekStart('2026-12-13'), '2026-12-07'); // Sun
  assert.equal(weekStart('2026-12-07'), '2026-12-07'); // Mon
});
test('weekdayIso', () => { assert.equal(weekdayIso('2026-12-07'), 1); assert.equal(weekdayIso('2026-12-13'), 7); });
test('times', () => { assert.equal(timeToMin('19:30'), 1170); assert.equal(nowTime(new Date(2026,0,1,7,5)), '07:05'); });
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, because the module isn't found.
- [ ] **Step 4:** Implement `src/dates.js` using `getFullYear/getMonth/getDate` and `new Date(y, m-1, d)`. Don't do UTC math.
- [ ] **Step 5:** Run `npm test`. Expected: all pass.
- [ ] **Step 6:** Commit: `git add -A && git commit -m "chore: project setup and date helpers"`

### Task 2: Targets

**Files:** Create `src/target.js` and `tests/target.test.js`

**Interfaces:**
- Produces: `ACTIVITY = {sedentary:1.2, light:1.375, moderate:1.55, active:1.725}`, `bmr(profile): number` (Mifflin–St Jeor: `10w + 6.25h − 5a + (male ? 5 : −161)`), `dailyTarget(profile|null): number`, `weeklyTarget(profile|null): number` (`7 × daily`), `waterHintMl(weightKg): number` (30 ml/kg, rounded to nearest 100).

- [ ] **Step 1: Write the failing tests:**

```js
const p = { weightKg:82, heightCm:175, age:30, sex:'male', activity:'light', deficit:500, targetOverride:null, waterTargetMl:2500 };
test('daily target = bmr × activity − deficit, rounded to 50', () => assert.equal(dailyTarget(p), 1950));
test('override wins', () => assert.equal(dailyTarget({ ...p, targetOverride: 1800 }), 1800));
test('floor male 1500', () => assert.equal(dailyTarget({ ...p, deficit: 2000 }), 1500));
test('floor female 1200', () => assert.equal(dailyTarget({ ...p, sex:'female', weightKg:50, heightCm:155, deficit:1500 }), 1200));
test('no profile → 2000', () => assert.equal(dailyTarget(null), 2000));
test('weekly', () => assert.equal(weeklyTarget(p), 13650));
test('water hint', () => assert.equal(waterHintMl(82), 2500));
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/target.js`. Round with `Math.round(x / 50) * 50`, then apply the floor.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: calorie and water targets`

### Task 3: Starter foods

**Files:** Create `src/foods.js` and `tests/foods.test.js`

**Interfaces:**
- Produces: `STARTER_FOODS: Food[]` (all `builtin: true`), and `WATER_ID = 'water'`.

Build the list from `docs/food-data.md`, using one Food for each food in the "Starter list" and "Additions" tables, with the kcal values given there.
- Size names: `Small`, `Normal`, `Large` for S/N/L rows, `Each` for single "each" rows, `Slice` for bread, `Mug` for tea, and `'250 ml'`, `'500 ml'` and so on for drinks.
- Drinks (`kind:'drink'`) get `ml` on each size: lala, soda, the three teas (250), uji (300, 300, 500), juice (300, 500) and beer (500).
- Beer has `alcohol: true`. Its sizes still carry `ml`, but water totals ignore alcohol (Task 6).
- Also add `Chapati (home, thin)` with Each = 250, from the chapati note.
- Water: `{ id:'water', name:'Water', kind:'drink', builtin:true, sizes:[{name:'Glass',kcal:0,ml:250},{name:'Bottle',kcal:0,ml:500}] }`.
- Use readable slug ids, like `ugali` and `lala-plain`.

- [ ] **Step 1: Write the failing tests:**

```js
const f = id => STARTER_FOODS.find(x => x.id === id);
test('ids unique', () => assert.equal(new Set(STARTER_FOODS.map(x=>x.id)).size, STARTER_FOODS.length));
test('values from food-data.md', () => {
  assert.deepEqual(f('ugali').sizes.map(s=>s.kcal), [295,445,665]);
  assert.deepEqual(f('pilau').sizes.map(s=>s.kcal), [425,640,850]);
  assert.equal(f('chapati').sizes[0].kcal, 340);
  assert.deepEqual(f('lala-plain').sizes.map(s=>[s.kcal,s.ml]), [[165,250],[335,500]]);
  assert.deepEqual(f('soda').sizes.map(s=>[s.kcal,s.ml]), [[130,300],[215,500]]);
});
test('water is 0 kcal glass and bottle', () => assert.deepEqual(f(WATER_ID).sizes.map(s=>[s.kcal,s.ml]), [[0,250],[0,500]]));
test('every drink size has ml, every food size has kcal > 0 except water', () => { /* loop and assert */ });
test('at least 35 foods', () => assert.ok(STARTER_FOODS.length >= 35));
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Write `src/foods.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: starter Kenyan food list`

### Task 4: State, storage and mutations

**Files:** Create `src/state.js` and `tests/state.test.js`

**Interfaces:**
- Consumes: `STARTER_FOODS` (Task 3).
- Produces:
  - `SLOTS = ['breakfast','lunch','supper']` and `STORAGE_KEY = 'food-timetable:v1'`
  - `defaultState(): State` (profile `null`, settings defaults from Global Constraints, `foods` = deep copy of STARTER_FOODS, `plans:{}`, `log:[]`, `done:{}`)
  - `load(storage): State`. If the key is missing, return defaults. If the JSON is invalid, copy the raw text to `food-timetable:corrupt-<Date.now()>` and return defaults. Fill in missing top-level keys from defaults.
  - `save(state, storage): boolean`. Returns false if `setItem` throws.
  - `newId(): string`
  - Mutations (they change `state` in place):
    - `addLog(state, entryWithoutId): LogEntry`, `updateLog(state, id, patch)`, `deleteLog(state, id)`
    - `entriesFor(state, date): LogEntry[]`, sorted by time
    - `setCell(state, date, slot, cell|null)`. Passing null deletes the stored cell.
    - `setDone(state, date, slot, bool)`
    - `findFood(state, id): Food|undefined`, `upsertFood(state, food): Food` (adds an id if missing), `setFoodHidden(state, id, bool)`, `deleteFood(state, id)` (only for non-builtin foods)

- [ ] **Step 1: Write the failing tests:**
  - `load returns defaults when empty`: uses a fake storage `{getItem:()=>null, setItem(){}}`. Checks `profile === null` and that `settings.workLunchKcal === 600`.
  - `round trip`: save then load gives a deep-equal state.
  - `corrupt JSON is kept aside`: storage holds `'{bad'`. After `load`, a `food-timetable:corrupt-*` key holds `'{bad'`, and the result is the defaults.
  - `save returns false when storage throws`.
  - `editing a food does not change past log entries`: log ugali Normal (445), then `upsertFood` ugali with Normal = 500. The entry kcal stays 445.
  - `entriesFor sorts by time`.
  - `deleteFood refuses builtin`: ugali is still present afterwards.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/state.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: state, storage and mutations`

### Task 5: Timetable logic

**Files:** Create `src/plan.js` and `tests/plan.test.js`

**Interfaces:**
- Consumes: `dates.js`, `state.js`.
- Produces:
  - `effectiveCell(state, date, slot): Cell|null`. If a cell is stored, return it, except that `{type:'empty'}` gives `null`. If nothing is stored and the slot is lunch on a workday, return `{type:'work'}`. Otherwise return `null`.
  - `cellKcal(state, cell): number`. For food: the food's current `sizes[sizeIdx].kcal` if the food and size exist, otherwise `cell.kcal`. `work` gives `settings.workLunchKcal`. `none` and `null` give 0.
  - `dayPlannedKcal(state, date): number`
  - `openSlots(state, date): number` (slots where `effectiveCell` is null)
  - `copyWeek(state, fromWeekStart, toWeekStart)`. Copies the stored cells for the 7 days, overwriting the target week. Copies plans only, never the log.
  - `clearWeek(state, weekStart)`
  - `weekPlannedTotal(state, weekStart): number`

- [ ] **Step 1: Write the failing tests:**
  - `workday lunch defaults to work`: Wed 2026-12-09 lunch gives `{type:'work'}`, and Sat 2026-12-12 lunch gives null.
  - `explicit empty overrides work default`
  - `cellKcal falls back to snapshot when food deleted`: a cell `{type:'food', foodId:'gone', sizeIdx:1, name:'X', kcal:300}` gives 300.
  - `cellKcal follows edited food`
  - `copyWeek copies plans not log`: plan Mon supper githeri plus a log entry, then copy to the next week. The next Monday has the cell, and the log length is unchanged.
  - `weekPlannedTotal`: githeri Normal (550) on Mon supper and nothing else in the week of 2026-12-07 gives `550 + 5×600` = 3550.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/plan.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: timetable logic`

### Task 6: One day's numbers

**Files:** Create `src/day.js` and `tests/day.test.js`

**Interfaces:**
- Consumes: `plan.js`, `state.js`, `target.js`, `dates.js`, `WATER_ID`.
- Produces:
  - `slotStatus(state, date, slot, todayKey)` returns `{ cell, plannedKcal, loggedKcal, done, saved }`.
    - `saved = 0` if the date is before today, if `done`, or if there's no cell.
    - Otherwise `saved = max(0, plannedKcal − loggedKcal)`.
  - `daySummary(state, date, todayKey)` returns `{ target, eaten, saved:{breakfast,lunch,supper}, savedTotal, left, waterMl, plainWaterMl, waterTargetMl, entries }`.
    - `left = target − eaten − savedTotal`.
    - Water counts every entry's `ml` except alcohol foods. `plainWaterMl` counts entries with `foodId === WATER_ID`.
  - `defaultSlot(state, date, time): Slot|'other'`. Picks the slot whose meal time is nearest, within 60 minutes, and not done. Otherwise `'other'`.
  - `previewLeft(state, date, todayKey, {slot, kcal}): number`. This is `left` as if that entry had been added. It doesn't change state.
  - `suggestFit(state, left): {food, sizeIdx}|null`. If `left ≤ 0`, return null. Otherwise, among non-hidden foods of kind `food` or `drink` (excluding water), pick the size with the largest kcal that is ≤ left. Ties go to the first in list order.
  - `formatLeft(n): string`. Gives `'650 left'`, `'Over by 200'` or `'0 left'`.
  - `tickMeal(state, date, slot, time): LogEntry`. Logs the slot's planned cell (`work` logs `name:'Work lunch'` with `workLunchKcal`), marks the slot done, and returns the entry.

- [ ] **Step 1: Write the failing tests.** Use the profile from Task 2 (target 1950) and Wed 2026-12-09 as today, with supper planned as githeri Normal (550).
  - `nothing eaten`: `left = 1950 − 600 − 550 = 800`.
  - `logging to lunch shrinks lunch's saving`: log 400 to lunch, not done. Lunch saved is 200 and left stays 800.
  - `done releases the rest`: after `setDone` on lunch, saved is 0 and left is 1000.
  - `other items don't touch meal savings`: a 210 soda as other gives left 590 and lunch saved 600.
  - `past days save nothing`: a summary of 2026-12-08 with today 2026-12-09 gives `savedTotal` 0.
  - `defaultSlot`: 12:15 gives lunch, 11:00 gives other, 19:00 gives supper, and 12:15 after lunch is done gives other.
  - `water`: a water glass, lala 500 and beer 500 give `waterMl` 750 and `plainWaterMl` 250.
  - `previewLeft does not mutate`.
  - `suggestFit`: with left 100 it returns a food whose chosen size kcal is ≤ 100. With left 0 it returns null.
  - `formatLeft negative`: `formatLeft(-200) === 'Over by 200'` and `formatLeft(1350) === '1,350 left'`.
  - `tickMeal logs planned and marks done`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/day.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: day numbers`

### Task 7: Week strip numbers

**Files:** Create `src/week.js` and `tests/week.test.js`

**Interfaces:**
- Consumes: `day.js`, `plan.js`, `target.js`, `dates.js`.
- Produces: `weekSummary(state, weekStartKey, todayKey)` returns `{ days, weeklyTarget, under }`.
  - `days` holds 7 items of `{date, kind:'past'|'today'|'future', total, target, diff, openSlots}`.
    - Past: `total` = eaten.
    - Today: `total` = eaten + savedTotal.
    - Future: `total` = `dayPlannedKcal`.
    - `diff = target − total`.
  - `under = weeklyTarget − Σ total`. A negative value means over.

- [ ] **Step 1: Write the failing tests:**
  - `kinds`: for the week of 2026-12-07 with today 2026-12-09, the kinds are 2 past, 1 today and 4 future.
  - `future days use plan, open slots counted`: Sat with nothing planned has total 0 and openSlots 3. Thu with work lunch only has total 600 and openSlots 2.
  - `over week`: log 3000 on Mon. Mon diff is −1050, and `under` drops by 3000 compared with the same week without that log.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/week.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: week summary`

### Task 8: Backup and plan files

**Files:** Create `src/backup.js` and `tests/backup.test.js`

**Interfaces:**
- Consumes: `state.js`, `plan.js`, `dates.js`.
- Produces:
  - `makeBackup(state, now: Date): string`. JSON of `{type:'food-timetable-backup', version:1, exportedAt, state}`.
  - `readBackup(text): State`. Throws `Error('This is a plan file, not a backup.')` or `Error('This file is not a Food Timetable backup.')`.
  - `makePlan(state, weekStartKey): string`. JSON of `{type:'food-timetable-plan', version:1, weekStart, days: Array(7) of {breakfast,lunch,supper}, dishes}`.
    - Each day slot is `{type:'food', name, sizeName, kcal} | {type:'none'} | {type:'work'} | null`, taken from the stored cells, not the effective ones.
    - `dishes` is `[{name, kcal}]` for each `kind:'dish'` food used.
  - `readPlan(text): PlanFile`. Throws `Error('This is a backup, not a plan.')` or `Error('This file is not a Food Timetable plan.')`.
  - `applyPlan(state, planFile, slots: string[]): { added: number }`.
    - Applies only the given slots, to the file's `weekStart` week.
    - A `null` cell in the file leaves mine unchanged.
    - A food cell matches my food by trimmed, case-insensitive name. It uses the size with the same `sizeName`, else the `Normal` size, else index 0, and my kcal.
    - If there's no match, it adds a dish `{kind:'dish', sizes:[{name:'Plate', kcal}]}` using the file's dish kcal and counts it in `added`.

- [ ] **Step 1: Write the failing tests:**
  - `backup round trip`: `readBackup(makeBackup(s))` deep-equals `s`.
  - `readBackup rejects plan file`. `readPlan rejects backup`. `both reject garbage`: `'hello'`, `'{}'` and `'[]'` all throw, and the messages are as above.
  - `applyPlan supper only`: the source has Mon breakfast eggs and Mon supper "Rice + ndengu" (a dish of 550). Apply `['supper']` to a fresh state. Mon supper is set, breakfast is untouched, and `added === 1`.
  - `applyPlan keeps my kcal for a matching dish`: I have "rice + ndengu" at 480, and the file has 550. The cell uses my food id, and `cellKcal` is 480.
  - `null in file keeps mine`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `src/backup.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: backup and plan files`

### Task 9: App shell, styles and first-run setup

**Files:** Create `index.html`, `styles.css`, `src/app.js`, `src/ui/dom.js`, `src/ui/files.js` and `src/ui/setup.js`

**Interfaces:**
- Consumes: everything from Tasks 1–8.
- Produces:
  - `h(tag, props?, ...children): HTMLElement` in `ui/dom.js`. Props starting with `on` become listeners. `class`, `style` (string) and `dataset` are supported. Children can be strings, nodes, arrays, null or false.
  - In `ui/files.js`:
    - `shareOrDownload(filename, text, mode = 'auto'): Promise<'shared'|'downloaded'>`. With `'auto'`, it uses `navigator.share` if `navigator.canShare({files:[file]})` is true, else it falls back to an `<a download>` link. With `'download'`, it always downloads.
    - `canShareFiles(): boolean`
    - `pickFile(accept='.json'): Promise<string>`
  - The `app` object in `app.js`: `{ state, view:'home'|'plan'|'settings'|'foods'|'setup', selectedDate, today(): string, now(): 'HH:MM', commit(), go(view, opts?) }`.
    - `commit()` calls `save()` and re-renders. If `save()` returns false, it shows a fixed banner: "Couldn't save on this phone. Export a backup from Settings."
    - On start: `load(localStorage)`, then `navigator.storage?.persist?.()`, then register `sw.js` (Task 14). If `profile` is null, go to `setup`.
  - Each screen module exports `render<Screen>(app): HTMLElement`. `app.js` swaps it into `#app`.
  - Setup screen: weight, height, age, sex, activity (four buttons; "Desk job + walking commute" maps to `light`), and deficit (default 500). It shows the computed target and water hint live. A "Start" button saves the profile and goes home.

- [ ] **Step 1:** Write `index.html`. It includes a viewport meta tag, `theme-color #fffdf9`, a manifest link (the file arrives in Task 14), `<div id="app">` and `<script type="module" src="src/app.js">`.
- [ ] **Step 2:** Write `styles.css` with the palette from Global Constraints as CSS variables, base typography, `.card`, `.ring`, `.sheet`, `.btn` and `.fab`. Lift sizes and shapes from the mockup file.
- [ ] **Step 3:** Implement `ui/dom.js`, `ui/files.js`, `ui/setup.js` and `app.js`. For views not built yet, use a placeholder that renders the screen name.
- [ ] **Step 4:** Run `npm test`. Expected: all still pass.
- [ ] **Step 5: Browser check.** Run `python -m http.server 8080`, open `http://localhost:8080` in Chrome with mobile emulation (Pixel 7), and confirm:
  - (a) A fresh load shows setup.
  - (b) Entering 82 / 175 / 30 / male / desk job shows a target of 1,950 and water of 2,500 ml.
  - (c) Start leads to the home placeholder, and a reload stays on home.
  - (d) With `localStorage.setItem` stubbed to throw in DevTools, a change shows the save-failed banner.
- [ ] **Step 6:** Commit: `feat: app shell and setup`

### Task 10: Home screen

**Files:** Create `src/ui/home.js`. Modify `styles.css`.

**Interfaces:**
- Consumes: `weekSummary`, `daySummary`, `slotStatus`, `tickMeal`, `setDone`, `deleteLog`, `formatLeft`, `addLog`, `app`. It calls `openLogSheet(app, opts)` from Task 11, so until then wire **+** to a stub.

Match Layout 1 in the mockup, from top to bottom:
1. **Header.** "This week" with `under`, shown as "1,350 under" in green or "1,350 over" in accent. There's a small "Plan ›" link to the plan screen, and a ⚙ link to Settings.
2. **Week strip.** Seven mini rings (CSS `conic-gradient`).
   - Past days fill to `min(total/target,1)`, green if `diff ≥ 0` and accent if not, with the signed diff below (like "−230" or "+120").
   - Today is the highlighted card with eaten, saved and left segments, and the left number below.
   - Future days are faded rings filled by planned total, labelled "plan", or "N open" when `openSlots > 0`.
   - Tapping a day sets `app.selectedDate`.
3. **Day plate.** A 92 px ring with an eaten segment (accent), then breakfast, lunch and supper saved segments (their colours), and the rest empty. Clamp so the segments never pass 100%. If over, the whole ring is accent. The centre shows the absolute left number with "left" or "over" under it. The legend lists eaten, each non-zero saved slot ("Lunch saved 600") and "Wed · target 1,950".
4. **Water bar.** "💧 1.4 / 2.5 L". The plain water part is `#4a90d9` and the drinks part is `#a8c8ee`, clamped to 100%.
5. **Timeline.** The selected day's log entries and its planned meals that are not done, merged and sorted by time. Planned meals use the meal time from settings.
   - Logged items are solid cards (name, size, kcal). Tapping one opens the log sheet to edit it, with a Delete option.
   - Planned meals not yet done are dashed cards showing name and `~kcal`, a ✓ button (`tickMeal`), and, if the slot has entries, a "Done" button (`setDone`). Tapping the card opens the log sheet with that slot preselected.
   - On today, a "● NOW HH:MM" marker sits at the right point in the list.
6. **Buttons.** A **+** FAB at bottom right opens the log sheet for the selected date. A "+ 💧 glass" pill next to it logs water Glass (250 ml) to slot `other` in one tap.

- [ ] **Step 1:** Implement `renderHome(app)`.
- [ ] **Step 2:** Run `npm test`. Expected: PASS.
- [ ] **Step 3: Browser check** (seed data: Mon and Tue logs, Wed supper planned, Wed lunch from the workday default):
  - (a) It looks like Layout 1 side by side with the mockup.
  - (b) ✓ on lunch logs "Work lunch 600" and the plate updates.
  - (c) The 💧 button raises water by 0.25 L.
  - (d) Logging 3,000 kcal on a day shows "Over by …" and a fully accent ring that doesn't overflow.
  - (e) Tapping Monday in the strip shows Monday's timeline with no NOW marker.
  - (f) Planned meals on a past day show no saved amount.
- [ ] **Step 4:** Commit: `feat: home screen`

### Task 11: Quick log sheet

**Files:** Create `src/ui/logSheet.js`. Modify `src/ui/home.js` to replace the stub, and `styles.css`.

**Interfaces:**
- Consumes: `defaultSlot`, `previewLeft`, `suggestFit`, `formatLeft`, `addLog`, `updateLog`, `deleteLog`, `upsertFood`.
- Produces: `openLogSheet(app, { date, slot?, entryId? })`.

This is a bottom sheet over the home screen, matching the "Tap + → log on the spot" mockup.
- **Search box**, with recent foods as chips (the last 8 distinct `foodId`s from the log), then the full non-hidden list filtered by the search, with dishes first.
- **One-size foods log on tap** (one tap). Multi-size foods show size buttons with kcal, and tapping a size logs it (two taps total). A "Log X · kcal" confirm button is also shown for the selected size, so the "After this" box can be read first.
  - **Two-tap rule:** tapping a size logs immediately. The preview box updates when you tap a food (using its Normal size) and while hovering or focusing a size.
- **"After this" box.** Uses `previewLeft` with the chosen size's kcal and slot. It shows "After this: 650 left" or "After this: over by 150". Only when the result is over, add a line like "An orange (65) would fit", using `suggestFit(state, currentLeft)`. If there's no suggestion, leave the line out. Hide the box for water.
- **Water is always the first recent chip,** with Glass and Bottle sizes. That covers the "+ bottle (500 ml)" quick button. The glass has its own one-tap pill on home.
- **Slot chip** (defaults to `defaultSlot` or `opts.slot`) and **time chip** (defaults to now, editable). Both can be changed with a tap.
- **Quick add.** When the search has no match, show a "Quick add" form with a name and kcal (ml is optional, and a "drink" checkbox reveals it). It logs immediately, then offers "Save to my foods" (which calls `upsertFood` as kind `food`, or `drink` when ml is given).
- **Edit mode** (`entryId`): prefilled, and "Log" becomes "Save". It also has Delete.
- The sheet closes after logging and calls `app.commit()`.

- [ ] **Step 1:** Implement `openLogSheet`.
- [ ] **Step 2: Browser check:**
  - (a) Mandazi → Normal logs in 2 taps. Soda logs on 1 tap of the size.
  - (b) With 100 left, tapping mandazi shows "After this: over by 150" plus a fitting suggestion.
  - (c) At 12:15, the slot chip defaults to Lunch. At 11:00 it defaults to Other.
  - (d) Quick add "Smokie mayai" at 280 kcal logs it and can be saved to foods.
  - (e) Editing an entry's kcal updates the plate. Delete removes it.
- [ ] **Step 3:** Commit: `feat: quick log sheet`

### Task 12: Plan screen and plan sharing

**Files:** Create `src/ui/plan.js`. Modify `styles.css`.

**Interfaces:**
- Consumes: `effectiveCell`, `cellKcal`, `setCell`, `copyWeek`, `clearWeek`, `weekPlannedTotal`, `weeklyTarget`, `makePlan`, `readPlan`, `applyPlan`, `shareOrDownload`, `pickFile`, `upsertFood`.

What the screen does:
- **Week navigation:** ‹ "7–13 Dec" ›.
- **Grid.** Rows are Mon–Sun, and columns are Breakfast, Lunch and Supper with their times in the header. Each cell shows the food or dish name and `~kcal`, "—" for none, "Work ~600" for work, or "+" for empty.
- **Planned total.** The footer shows "Planned 11,800 / 13,650".
- **Editing a cell** opens a picker:
  - Search your foods and dishes, then pick a size (it stores a Cell with a snapshot name and kcal).
  - **None**.
  - **Work lunch** (lunch column only).
  - **Clear**. On a workday lunch it stores `{type:'empty'}`. Otherwise it stores null.
  - **New dish**, with a name and kcal per normal plate. It creates `kind:'dish'` with a single `Plate` size and sets the cell.
- **Copy last week** (confirm if the week isn't empty) and **Clear week** (confirm).
- **Send plan.** Calls `shareOrDownload('plan-YYYY-MM-DD.json', makePlan(...))`.
- **Import plan.** Uses `pickFile` then `readPlan`. If there's an error, it shows the error's message and changes nothing. Otherwise it shows a preview of the file's week as a grid, with checkboxes for Breakfast, Lunch and Supper (only Supper ticked), and an Import button. Import runs `applyPlan`, shows "Imported. N new dishes added.", then jumps to that week.

- [ ] **Step 1:** Implement `renderPlan(app)`.
- [ ] **Step 2: Browser check:**
  - (a) Plan githeri on Mon supper, and the home strip's future ring for that day changes.
  - (b) Copy last week works, and the log is untouched.
  - (c) Send plan downloads a file on desktop.
  - (d) Importing that file in a fresh profile (a second Chrome profile or incognito) with Supper only sets suppers and leaves breakfasts alone.
  - (e) Importing a backup file here shows "This is a backup, not a plan." and changes nothing.
- [ ] **Step 3:** Commit: `feat: plan screen and plan sharing`

### Task 13: Settings and food list

**Files:** Create `src/ui/settings.js` and `src/ui/foods.js`. Modify `styles.css`.

**Interfaces:**
- Consumes: `dailyTarget`, `waterHintMl`, `makeBackup`, `readBackup`, `shareOrDownload`, `canShareFiles`, `pickFile`, `upsertFood`, `setFoodHidden`, `deleteFood`.

Settings covers:
- **Profile fields**, as in setup.
- **Deficit, and the target override.** If the override field is empty, the computed target is shown.
- **Water target**, with a "Suggested: 2,500 ml" hint.
- **Meal times.**
- **Workdays**, as 7 toggles.
- **Work lunch kcal.**
- **Backup:**
  - "Download backup" calls `shareOrDownload(name, text, 'download')`.
  - "Share backup" is shown only if `canShareFiles()`.
  - Both set `settings.lastBackupAt`.
  - "Last backup: N days ago" or "Never".
  - "Import backup": pick a file, read it with `readBackup`, ask for confirmation ("Replace everything on this phone?"), then replace the state. Errors show the error's message, and nothing changes.
- **A "Foods" link** to the food list.

The food list covers:
- Searchable foods and dishes, with tabs for All, Dishes and Drinks.
- **Edit** a food's name, size kcal and ml.
- **Add** a food, drink or dish.
- **Hide/show** builtin foods.
- **Delete** your own foods. A past log keeps its snapshot.

- [ ] **Step 1:** Implement both screens.
- [ ] **Step 2:** Run `npm test`. Expected: PASS.
- [ ] **Step 3: Browser check:**
  - (a) Changing the deficit to 300 raises the home target.
  - (b) Download backup, clear site data, import, and everything is back.
  - (c) Importing a plan file into Backup shows "This is a plan file, not a backup."
  - (d) Hiding Chips removes it from the log sheet.
  - (e) Editing Ugali Normal to 500 changes future plan totals but not past entries.
- [ ] **Step 4:** Commit: `feat: settings, backups and food list`

### Task 14: Offline install (PWA)

**Files:** Create `manifest.webmanifest`, `sw.js`, `icons/icon.svg`, `scripts/make-icons.mjs`, `icons/icon-192.png` and `icons/icon-512.png` (generated). Modify `src/app.js` (the register call is already there).

- **Manifest:**
  - `name: "Food Timetable"`, `short_name: "Food"`, `start_url: "./"`, `scope: "./"`, `display: "standalone"`
  - `background_color` and `theme_color` are `#fffdf9`
  - Icons are the two PNGs (`purpose: "any maskable"`) plus the SVG.
- **Icon:** a terracotta plate ring on `#fffdf9`, with a green segment. `make-icons.mjs` draws the ring pixel by pixel and writes PNGs with `node:zlib` (deflate plus CRC32, no dependencies).
- **`sw.js`:**
  - `const CACHE = 'ft-v1'`. On install, precache every app-shell file: `./`, `index.html`, `styles.css`, the manifest, the icons and every `src/**/*.js`, listed explicitly.
  - Fetch is cache-first, falling back to the network.
  - On activate, delete other caches.
  - A comment tells future edits to bump `CACHE` when any file changes.

- [ ] **Step 1:** Write the files and run `node scripts/make-icons.mjs`.
- [ ] **Step 2: Browser check:**
  - (a) In DevTools → Application, the manifest is valid with no errors, and the service worker is activated.
  - (b) With DevTools Network set to Offline, a reload still loads the app with data.
  - (c) Lighthouse "Installable" passes.
- [ ] **Step 3:** Commit: `feat: offline install`

### Task 15: README and hosting (needs the user)

**Files:** Create `README.md`.

- [ ] **Step 1:** Write `README.md`:
  - How to run locally (`python -m http.server 8080`) and test (`npm test`).
  - How to publish on GitHub Pages: create a repo, push `main`, then go to Settings → Pages → Deploy from branch `main` / root.
  - How to install on Android: open the URL in Chrome, then use ⋮ → Add to Home screen.
  - "Bump `CACHE` in `sw.js` on every release."
  - "Your data lives only on your phone; export backups from Settings."
- [ ] **Step 2:** Commit: `docs: readme`
- [ ] **Step 3: Stop and ask the user** before creating a GitHub repo or pushing anything. Publishing needs their GitHub account and their go-ahead.
