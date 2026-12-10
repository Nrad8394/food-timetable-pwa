# UI redesign — "your day as a timetable"

Date: 2026-12-10. Status: approved mockups, this doc written from them.

## Why

The app works, but it still looks and feels like a health tracker: plate rings, numbers first, small header links. The owner and their girlfriend use it to plan and log meals and share week plans on WhatsApp. They want it to feel like **a timetable for the day and week**, and adding food should feel playful, not like filling in a form. The owner didn't come in with a design; two rounds of mockups led to one they called "better by a big margin", and an add-food screen they called "perfect".

## Source of truth

`design/redesign.pen` (open in pen.dev). Screens:

| Frame | What it is |
|---|---|
| `Today` | Home screen |
| `Week` | Week plan (replaces the Plan grid) |
| `Build Plate` | Add food (replaces the log sheet) |
| `Portion Picker` | Sheet over Build Plate when you tap a food on the plate |
| `Add Food` | Old sheet idea, **rejected**: kept only for comparison |

PNG exports are in `design/exports/` (see "Calls made after the builder check" for which file is which). Match the mockups for layout, spacing, colour and type; where this doc and the mockups disagree, this doc wins.

## Goals

- Today reads as a timeline: what's next, what's done, where "now" is.
- The week is a list of days you can read at a glance and send.
- Adding food = building a plate: tap tiles, see them land, adjust portions visually, save once.
- Calories stay optional and quiet. With calories off there is no number anywhere.
- Everything that works today keeps working: logging, planning, work lunch, water, plan send/import, backups, foods editing, settings.

## Non-goals

- No change to how targets, weeks or the stats are calculated.
- No accounts, sync or server. Still an offline PWA with no build step.
- No dark mode this round.

## Anti-goals (would make it a failure even if it works)

- It looks like a fitness app again: rings, red/green scoring, calorie numbers up front.
- Adding a usual meal takes more taps than today. "As planned" must stay one tap from Today, and two taps (open plate → As planned → Add) at most from the plate.
- Data loss or a plan file the other phone can't read.

## Look

Design tokens (from the .pen file):

| Token | Value | Use |
|---|---|---|
| bg | `#F3F3F1` | screen background |
| surface | `#FFFFFF` | cards, tiles, tab bar |
| ink / ink-2 / ink-3 | `#16140F` / `#5E5B55` / `#9C9890` | text, strong to faint |
| line | `#E4E2DD` | borders, timeline rail |
| accent / accent-soft | `#F0532D` / `#FDE3DA` | primary buttons, now line, today letter |
| ok | `#2E9B62` | done ticks |
| water / water-soft | `#3D8BEA` / `#DCEBFC` | water |
| bkfst / lunch / supper | `#FFE7A8` / `#FFD3C2` / `#CDEBD8` | meal bubble tints |
| dot-bkfst / dot-lunch / dot-supper | `#E8A93A` / `#F07A55` / `#3FA36B` | small meal dots on Week |

- Headings: **Bricolage Grotesque** 700, tight letter spacing. Body: system UI font (Roboto on Android). Inter in the mockups stands in for system UI.
- Icons: **Lucide** line icons, as in the mockups.
- Rounded but not bubbly: cards 20–26 px radius, buttons 16–18 px, pills fully round.
- Floating white tab bar with a shadow, the only shadowed element besides plate stickers.

## Screens

### Tab bar (all main screens)

Today · Week · **+** (accent circle) · Foods · More. Replaces the header links. **+** opens Build Plate for the current default meal. More holds what Settings holds today.

### Today

Top to bottom, as in `Today`:

1. Date line + big "Today" title (or the weekday name for another day) + settings button (goes to More).
2. Week strip: 7 days, letter + date circle. Today filled black, past days outlined, selected day filled. Under each, 3 small marks: green = eaten, grey = planned, faint = nothing. Tapping a day shows that day. Swiping the strip moves a week (builder may use arrows instead).
3. **Next up card** (dark): next meal that isn't eaten yet today: its badge, "Next up · Supper", time pill, countdown ("in 1 h 50 min", or "now" within ±30 min, or "late · 20 min" after), planned foods, **Ate as planned** (accent) and **Change** (opens Build Plate on that meal). If the next meal has no plan: "Nothing planned" and the main button becomes **Add food**. Hidden on other days and once all three meals are eaten.
4. "Your day" heading + "2 of 3 meals eaten".
5. **Timeline**: time column, rail with icon bubbles, body.
   - Meals: big tinted bubble (coffee / briefcase for work lunch / soup), title, foods joined with " · ", green tick when eaten, "Planned" label and dashed bubble when only planned, "+ Add food" link on eaten meals.
   - Water and snacks/drinks logged to Other: small bubble, one line ("Glass of water", "Soda · 300 ml").
   - Work lunch shows an "At work" tag.
   - NOW marker: red time, red dot on the rail, red line. Only on today.
   - Tapping a meal opens Build Plate on it (log mode). Tapping a small row opens it for editing.
   - Skipped meals: faded row "Supper · skipped". Empty past meals stay hidden, as now.
6. **Water card**: "Water 1.0 of 2.5 L", 10 glass segments filling up (from settings target), "+ Glass" button. Drinks with ml fill a lighter share, as today.

### Week

As in `Week`: title "This week" with range, ‹ › buttons. One card per day: day name + big date, three meal lines each with a coloured dot (blue dot for work lunch). Today's card is dark. Past days are faded with a green tick when all meals were eaten. Empty meals show a dashed "+ Plan supper" pill. Below: **Send this week** (accent), **Copy last week**, **Import**. Clear week moves into a ⋯ menu or a long press on the title (builder's call).

- Tapping a meal line opens Build Plate in **plan mode** for that day and meal (title "Plan supper · Thu 11", save button "Save plan"). On today or past days the same tap opens log mode, like Today.
- Plan mode adds an **At work** toggle for lunch on work days.
- Tapping the day number opens Today on that day.

### Build Plate (add food)

As in `Build Plate`. Full screen (not a half sheet).

- Top: close ✕, title = meal name, subtitle "Today · 19:30" (date and time), clock button to change the time.
- Meal pills: Breakfast · Lunch · Supper · Snack (Snack = the `other` slot). Switching keeps the plate.
- **Plate**: selected foods sit on it as round stickers (tinted disc with the food's icon, name tag). Quantity badge "×2" when qty > 1. Up to ~6 stickers arranged around the plate; beyond that, a "+3" sticker. Tapping a sticker opens Portion Picker.
- Hint under the plate: "Tap a food on the plate to change how much" (only when something is on it).
- **Quick fills** (up to two cards, hidden if empty):
  - **As planned**: puts this meal's plan on the plate.
  - **Same as last <weekday>**: what was logged for this meal on the same weekday last week; if nothing, **Yesterday**'s same meal.
- Search field ("Search or add a food") and a **+** button to create a new food (today's quick add / new dish flow).
- Category tabs: **Usual** (most logged for this meal, up to 8), Starches, Veg & fruit, Meat & fish, Drinks, Snacks.
- Food tiles in a 4-wide grid: tinted disc + icon + short name. Tap adds one (default size), tap again adds another. Selected tiles get a dark border and a tick or count badge.
- Save bar: overlapping mini discs of what's on the plate + **Add to supper** (log mode) or **Save plan** (plan mode). With calories on, the button also shows the total ("Add to supper · 780").
- Editing an existing meal opens with its foods already on the plate; saving replaces that meal's entries.

### Portion Picker

As in `Portion Picker`: sheet over the plate. Food disc, name, "How much did you have?". Size switch from the food's own sizes (Small/Normal/Large, Each, Mug, 300 ml… — the mockup's Ladle/Bowl/Plate are placeholders). Amount cards ½ · 1 · 2 · 3 with little bars. "Exact amount" stepper in ½ steps (½ to 10). **Take off** and **Done**. With calories on, a small kcal line under the title.

### Foods and More

Not mocked. Restyle the current Foods and Settings screens in the same language: big Bricolage title, white rounded groups on the grey background, Lucide icons, accent only for primary buttons. Foods gets a field for each food's category (icon comes from the category unless a built-in has its own).

### Calories on

Quiet additions only: a "1,240 left" pill under the Today title, kcal right-aligned and faint on timeline rows, day totals on Week cards, totals in Build Plate and Portion Picker. No rings. Off by default for new users, as now.

## Interaction and motion

- Tile tap: tile pops (scale 0.92 → 1), its icon flies onto the plate (~250 ms), stickers re-arrange.
- Quick fill: all its foods drop onto the plate one after another.
- Short vibration (`navigator.vibrate(10)`) on add where supported.
- Ate as planned: the bubble fills and the tick draws in.
- Respect `prefers-reduced-motion`: no flying, just appear.

## Data changes

- **Quantity**: log entries and plan meal items gain an optional `qty` (number, default 1, ½ steps, 0.5–10). kcal and ml multiply by qty. Old data without qty = 1. Plan files and backups write qty only when it isn't 1, so the format stays version 2; an older app reading a qty it doesn't know just counts one portion (acceptable — update both phones, as already advised).
- **Category and icon**: built-in foods get a `cat` (starch, veg, protein, drink, snack) and an `icon` (Lucide name). Custom foods get `cat` chosen on create (default by kind: drinks → drink, else starch) and use the category's icon.
- Everything else in state stays as it is.

## Constraints

- Plain ES modules, no build step, works offline. Fonts and icons must be bundled: a latin-subset Bricolage Grotesque woff2 in the repo, and only the Lucide icons used, inlined as SVG strings in one module (ISC licence note). Add both to the service worker precache and bump the cache name.
- Existing logic modules (`state`, `plan`, `day`, `week`, `target`, `backup`) keep their tests; new logic (qty, quick fills, usual foods) gets tests.
- Phone-first, 360–430 px wide; nothing should break up to tablet width.

## Approaches considered

1. **Restyle in place**: new CSS, tweak each view's markup. Cheapest, but the old structure (header links, log sheet, plan grid) would fight the new screens.
2. **Rewrite the UI layer, keep the logic** (chosen): new `src/ui/*` views built to the mockups, reusing the existing state/plan/day/week/backup modules untouched except for qty and categories. Clean result without risking data.
3. **Adopt a UI framework** (Preact, Lit): nicer components and animation, but adds a build step or CDN dependency to an offline app that has done fine without one. Rejected.

## Calls made after the builder check

These were settled by Claude, not the owner; they keep current behaviour wherever possible.

1. **Mockup exports**: all four screens are in `design/exports/` (`D0bZC` Today, `C8s49x` Week, `O5yoj` Build Plate, `Kqp7I` Portion Picker). There is no calories-on mockup; follow "Calories on" above.
2. **What "replace the meal" means**: Build Plate edits a set of entry ids, never a whole slot by name.
   - Breakfast, Lunch, Supper: opening an eaten meal loads that meal's non-water entries; saving replaces exactly those entries.
   - Snack (`other`): Build Plate always **adds** new entries. It never loads or replaces existing snack entries.
   - Tapping a small timeline row (one snack, drink or water) opens a **simple entry sheet** in the Portion Picker style for that one entry: size, amount, time, kcal (calories on), delete. Water rows use the same sheet. Nothing else is touched.
3. **Manual kcal/ml and foodless entries stay.**
   - The plate holds full entry snapshots (foodId, sizeIdx, sizeName, name, kcal, ml, qty), not just a food id.
   - Foodless entries (quick adds, "Work lunch") show as a sticker with the `utensils` icon (`briefcase` for Work lunch) and their name.
   - Portion Picker shows an editable kcal field when calories are on; editing it marks the item as hand-set, and qty changes then scale that value.
   - Foodless items hide the size switch, and their amount stepper scales their snapshot kcal/ml.
4. **Work lunch and skip.**
   - **Log mode:** when lunch is planned as work, "As planned" reads "At work" and puts a Work lunch sticker on the plate. That's the same entry `eatAsPlanned` logs today. Opening a logged Work lunch shows that sticker.
   - **Plan mode:** a row under the meal pills offers **At work** (lunch only, any day), **Skip** (plan "None") and **Clear**, as the old picker did. Work lunch kcal stays a setting.
5. **Next up rules.**
   - The candidates are today's Breakfast, Lunch and Supper that aren't eaten and aren't planned as skipped.
   - A meal is Next up from the moment the previous meal's time has passed until the next meal's time arrives. After that it counts as missed and the next meal takes over. The last meal stays Next up until 3 hours after its time.
   - Countdown text: "in X" before the meal's time, "now" from 15 minutes before to 30 minutes after, and "late · X" after that.
   - When there are no candidates, the card hides. This is pure logic in `day.js`, with tests.
6. **Future days on Today.** Tapping a meal on a future day opens Build Plate in **plan mode**, as Week does. Future days have no Next up card and no "Ate as planned" button. Today and past days open log mode.

## Left to the builder

- Exact sticker layout on the plate for 1–6 foods.
- How the week strip moves between weeks (swipe or arrows).
- Where Clear week lives.
- Icon choice for each built-in food.
- Restyle details for Foods and More.
- Order of work, as long as the app stays usable after each step.
