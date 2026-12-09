# Meals, optional calories and walking time — design

Written 9 Dec 2026. This changes the Food Timetable app described in `docs/design.md`.

## Why

After a day of real use, the app showed three problems.

1. **Food and meals don't connect.** Ugali and beef stew eaten at a work lunch were logged as two separate cards at 16:33, the time they were typed in. The "Work lunch" card at 13:00 stayed dashed and said "840 logged so far", as if lunch hadn't happened. A real meal is several foods, but a plan slot holds only one food.
2. **It feels like a health app, not a timetable.** The first screen asks for weight, height, age and sex. Someone who only wants to plan meals, like a partner the plan is shared with, shouldn't have to give those.
3. **Activity is vague.** "Desk job plus a walk" doesn't say how much walking happens. The user's activity is mostly walking, such as a 30-minute or 1-hour commute.

The week header also showed "6,210 under" midweek, because days still to come counted as almost nothing eaten.

## Goals

- **One card per meal on Home.** It shows the meal's time, name, foods and total. Foods logged to a meal sit inside its card at the meal's time, not at the moment they were typed.
- **Tap a meal card to add food to that meal.** This is how food eaten at work gets added.
- **Plan slots hold several foods**, for example ugali, sukuma and beef stew for supper.
- **"Work lunch" is still a placeholder** for workday lunches with an estimate. Once food is logged to lunch, the real food replaces the estimate.
- **The timetable comes first. Calories are optional.** The app opens straight to the timetable. Calorie tracking is switched on in Settings, and that's where the personal questions are asked.
- **Activity is entered as minutes of walking a day.**
- **The week total counts only up to today.**

## Non-goals

- Meals don't get their own names, photos or notes beyond the slot (breakfast, lunch, supper).
- No new meal slots. Breakfast, lunch and supper stay, plus "other" for snacks and drinks between meals.
- No step counter, phone sensors or exercise log.
- No accounts or sync. Sharing stays as plan files.

## Anti-goals (a failure even if it works)

- Adding a full meal takes more taps than before.
- Data from the current version (log, plans, backups, plan files) is lost or won't import.
- With calories off, the app still mentions targets, "left", "over" or the personal details.

## Approaches considered

- **Chosen: flat log, grouped on screen.** Each log entry already has a `slot`. Home groups a slot's entries into its meal card, and a plan cell becomes a list of items. This is the smallest change to counts, backups and plan import, and old data converts simply.
- **Rejected: a separate meal record that owns its foods.** Every count, backup and import would need rewriting, with no gain the user would notice. It would only be worth it if meals had their own names or photos.
- **Rejected: log a whole meal as one item** ("Lunch 840"). It loses what was eaten, which breaks recents, the food list and plan sharing.

## Design

### Meal cards (Home timeline)

```
13:00 ● Work lunch                      840
        Ugali · normal              445
        Beef stew · normal          395
        + add food

16:10 ● Soda · 500 ml               210      (an "other" entry, its own small card)

19:30 ○ Supper · planned               ~830
        Ugali, sukuma, beef stew
        [✓ Ate as planned]  [+ add food]
```

- Each of breakfast, lunch and supper gets **one card at its meal time**, whether or not it's planned. If nothing is planned or logged, the card shows a short empty "+ add food" row so the meal can still be filled. The builder can make past empty meals smaller or hide them.
- **States:**
  - Planned with nothing logged: dashed, showing the plan's foods and estimate.
  - Something logged: solid, listing the logged foods and their total.
  - Nothing planned or logged: a light empty row.
  - A slot planned as "None" (skipped) shows as skipped and can still take food.
- **Tapping "+ add food"** on a card opens the log panel with that meal's slot already set.
- **Tapping a food row** opens it for editing, as now.
- **"✓ Ate as planned"** logs every planned item into the meal in one tap. For a work-lunch placeholder, it logs one "Work lunch" entry at the estimate, as now.
- **The "Done" button goes away.** A meal counts as eaten once it has any food logged. *(Builder's call: water doesn't count. Plain water always logs to "other", from the glass button and from the log panel, so a glass at 12:30 never closes lunch. Other drinks, like tea or soda, do count, since they're usually part of the meal.)* Its planned estimate stops being held back from "left" at that point, and the logged foods count instead. If all its food is removed, it goes back to planned. The `done` field is no longer needed. Old data that has it can be ignored.
- **Entry times:** a food logged into a meal gets the meal's time by default. The log panel still lets you change it. "Other" entries keep the time they were logged and show as their own cards in time order between the meal cards.
- **The + button** still opens the log panel. The meal it suggests still comes from the time of day, but it no longer skips meals that already have food (adding a drink to lunch is fine).

### Planning several foods per slot (Plan screen)

- **A plan cell is now a list of items.** Each item is a food, a size, and a snapshot of its name and kcal. The cell can also be "None" (skip) or "Work lunch".
- **The grid cell** shows the first food's name, with "+2" if there are more, and the total estimate.
- **The cell picker** shows the cell's current items, each with a remove (×) button, and a search to add more. Sizes work as now. "None", "Work lunch" and "Clear" stay.
- **Copy last week, Clear week, Send plan and Import plan** work as before, with lists.

### Calories optional

- **First run** asks nothing. It opens on Home with default meal times and work days (Mon–Fri).
- **Settings → "Track calories"** is a switch, off by default for new installs. Turning it on asks for weight, height, age, sex and walking time, using the same fields as the current setup.
- **Existing installs** that already have a profile start with it on.
- **When it's off:**
  - Home hides the plate ring, "left" and "over", and the week's under/over figure.
  - The week strip shows how many meals are planned or eaten per day instead of rings.
  - Meal cards and the Plan screen don't show kcal.
  - The log panel hides "After this" and the suggestion box.
  - The water bar stays, with a 2.5 L default that can be changed in Settings.
- **Turning it off keeps the profile.** Turning it back on restores it.
- *(Builder's call)* **With calories off, kcal is hidden everywhere.** That includes size buttons, food lists, the plan picker, the Foods editor and Settings' work lunch estimate. The kcal fields in Quick add and New dish become optional. A food or entry added without kcal stores `kcal: null` ("unknown") and counts as 0. If calories are switched on later, unknown entries and foods show "? kcal" so they can be filled in.

### Walking time instead of activity level

- The question becomes **"How much do you walk on a usual day?"**, with choices 0, 15, 30, 45, 60 and 90+ minutes. A second, optional question covers other exercise in minutes per week.
- **Target:**
  - Daily burn = BMR × 1.2 + walking kcal + exercise kcal.
  - Walking kcal = 2.5 × weight in kg × walking hours (net cost of brisk walking, about 3.5 METs).
  - Exercise kcal = the same formula at about 6 METs (5 × kg × hours), spread over the week.
  - Then subtract the deficit, round to 50, and apply the floor, as now.
- **Example:** 30 minutes a day at 80 kg adds about 100 kcal.
- **Old profiles keep their current target until walking time is set.** *(Builder's call, replacing a straight conversion.)* The new formula gives a lower burn than the old activity levels, so a silent conversion would cut targets by 200–600 kcal. An old profile keeps its activity factor. Settings shows the walking question with nothing picked and a one-line note that the target will be recalculated once it's set. Once it's set, the activity level is dropped.

### Week total up to today

- The header figure compares Monday through today with the target for those days. Past days with nothing logged (water doesn't count as logging) still count as on target. *(Builder's call: today counts what's eaten plus the estimates still held back for today's planned meals, as now. This way breakfast time doesn't show a huge "under".)*
- Days still to come aren't counted. The Plan screen's footer still shows the whole week's planned total against the weekly target.

### Data, files and compatibility

- **The stored state gets a version bump.** Loading old state converts:
  - Each food plan cell to a one-item list.
  - "work" and "none" cells unchanged.
  - Activity level to walking minutes.
  - `done` ignored.
- **Plan files** go to version 2 with item lists. Importing a version 1 file converts each single food to a one-item list, so plans shared from the old app still import. Food matching and kcal rules stay the same.
- **Backups** go to version 2. Restoring a version 1 backup runs the same conversion.

## Left to the builder

- Exact look of the cards, empty rows and the calories-off week strip, within the current light style.
- Whether past empty meals are hidden or just smaller.
- Wording of buttons and Settings labels, following the app's current plain style.
- How the log panel shows that it's adding to a particular meal (a heading like "Add to Lunch" is enough).
