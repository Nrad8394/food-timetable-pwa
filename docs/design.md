# Food Timetable — design

Written 9 Dec 2026. Personal app, one user.

## Why

The app is for staying in a calorie deficit. Calories tend to slip in from:

- eating whatever is around or offered (office snacks, soda when out),
- drinks that don't get counted, such as maziwa lala,
- weekend meals out that cancel the weekday deficit.

The app plans my meals as a weekly timetable and tells me, at any moment,
whether there is room for the thing I'm about to eat. Calories are rough
estimates, not exact counts. Close enough to steer by is the goal.

## Goals

- Plan every meal of the week ahead in a timetable: breakfast, lunch, supper,
  each with a set time.
- Log anything eaten or drunk in one or two taps from a list of local foods.
- Show room left today, after setting aside calories for meals still planned.
- Show the running total for the week, so a heavy weekend is visible.
- Track water each day, from plain water and other drinks.
- Work offline on my phone. Data stays on the phone unless I share a backup
  myself.

## Non-goals

- No reminders or notifications. Meal times are only for reference.
- No exact nutrition: no grams, no macros, no barcode scanning.
- No accounts, sync or server. One person per phone. The only sharing is
  sending a week's plan as a file (see "Sharing a week's plan").
- No exercise tracking.
- No weight-loss graphs or advice beyond the numbers. The app only needs the
  current weight to work out the target.

## Anti-goals (it fails if…)

- Logging takes long enough that I stop doing it. The common case (pick a food
  and size) must be about two taps.
- It scolds, nags or moralises. Show numbers in plain words, like "650 left"
  or "Over by 200".
- It loses my log. Clearing browser data must not be the only copy.

## Constraints

- Runs as an installable web app (PWA) on my phone, works fully offline after
  the first load, and stores data on the device.
- Plain HTML, CSS and JavaScript. No framework and no build step unless the
  builder has a strong reason.
- Hosted as static files on a free HTTPS host. GitHub Pages is the default.
  Only code is hosted, never data.
- Must work on a mid-range Android phone in Chrome. iPhone Safari is a bonus.

## Approaches considered

| Approach | Trade-off | Decision |
| --- | --- | --- |
| **A. Installable web app (PWA)** | On the phone, offline, small, cross-platform. Needs one-time load from an HTTPS address and a backup button. | **Picked.** It's the only option that's with me when the food is. |
| B. Native Android app (Flutter/Kotlin) | Fully native, but several times the work, Android only, and needs a build setup. Its main advantage, reminders, isn't needed. | Rejected |
| C. Laptop app, like the life dashboard (Python → HTML) | Simplest, and it matches existing tooling, but it isn't with me when I'm about to eat. | Rejected |

## How it works

### Setup (first run, editable later)

- Weight (kg), height (cm), age, sex, activity level (desk job plus a
  45-minute walking commute ≈ "lightly active").
- Daily target = estimated burn (Mifflin–St Jeor × activity factor) − 500 kcal
  by default. The deficit can be changed. The target never goes below
  1,500 kcal for men or 1,200 for women. Show it as a rounded number, and let me
  overwrite it directly.
- Weekly target = 7 × daily target.
- Default meal times: breakfast 7:00, lunch 13:00, supper 19:30.
- Work days: Mon–Fri by default.
- Usual work lunch estimate: 600 kcal by default.

### Foods and dishes

- **Foods** are single items with sizes. Each food has up to three sizes
  (small / normal / large) with rough kcal. The app ships with a starter list
  of local foods (below). I can add, edit and hide foods.
- **Dishes** are my own supper and breakfast meals, entered once with a name
  and rough kcal for a normal plate, like "Rice + ndengu, ~550". They're used
  in the timetable. A dish can also be logged like a food.
- A "Quick add" lets me enter a name and kcal for something not on the list.
  It offers to save it as a food.

Starter list (rough kcal, normal size unless stated):

| Food | Small | Normal | Large |
| --- | --- | --- | --- |
| Ugali | 250 | 400 | 550 |
| Rice, plain | 230 | 360 | 480 |
| Pilau | 350 | 500 | 650 |
| Chapati (each) | — | 250 | — |
| Mandazi (each) | 150 | 200 | 250 |
| Bread (slice) | — | 75 | — |
| Maziwa lala, plain (250 / 500 ml) | 165 | 330 | — |
| Maziwa lala, sweetened (250 / 500 ml) | 240 | 480 | — |
| Soda (300 / 500 ml) | 130 | 210 | — |
| Tea, no sugar / with milk + 1 tsp sugar | 5 | 60 | — |
| Egg, boiled (each) | — | 75 | — |
| Sukuma wiki | 60 | 100 | 150 |
| Beans / ndengu stew | 200 | 300 | 400 |
| Githeri | 300 | 450 | 600 |
| Chips | 300 | 450 | 650 |
| Samosa (each) | — | 250 | — |
| Banana / orange (each) | — | 100 | — |

**Use `docs/food-data.md` for the real starter data.** It has values checked
against the Kenya Food Composition Tables (2018) and product labels, with
portion weights, protein, carbs, fat and fibre, plus about 15 more foods. The
table above is the first rough guess and is kept only for reference.

### Weekly timetable (main planning screen)

- A grid of the current week: rows are days (Mon–Sun), columns are Breakfast,
  Lunch and Supper, with each column's time shown in the header.
- Each cell is one of:
  - a dish or food,
  - "none" (a no-breakfast or no-supper day),
  - empty (not planned yet),
  - for lunch on work days, "Work lunch ~600" by default. I can replace it with
    a specific expected meal.
- The bottom shows the week's planned total against the weekly target.
- Buttons for "Copy last week" and "Clear week".
- I can move to the next and previous weeks. Weeks run Monday to Sunday.

### Sharing a week's plan (with someone else)

We each have the app on our own phone, with our own targets and logs. Only
the plan is shared, and sharing is manual. There's no sync.

- **Send plan** on the timetable opens the share menu (Web Share API, so
  WhatsApp works) with a small file containing that week's plan. The file also
  includes the dishes the plan uses: name and kcal per normal plate. If the
  browser can't share files, fall back to a download.
- **Import plan** opens a picked file and shows a preview of the week. I choose
  which meals to take, with **supper only selected by default**, because
  breakfasts and work lunches are usually personal. Then I confirm. The chosen
  slots in that week are replaced, and other slots are left alone.
- Dishes in the file that I don't have yet are added. If I already have a dish
  with the same name, mine is kept with my kcal. Portion sizes differ between
  people, so the kcal should come from my own dish list *(design call)*.
- A plan file has its own format and must never be accepted as a full backup,
  or the other way round.

### Home screen: week strip, day plate, day timeline (chosen 9 Dec 2026)

The chosen mockup is "Layout 1" in
`.superpowers/brainstorm/1533-1796815413/content/combined-ac.html`. Match it
closely. Light mode only, with warm near-white background and terracotta
accent (#d9603b). From top to bottom:

1. **Week strip.** Seven small plate rings, Mon–Sun, with "This week: X under"
   above them.
   - Past days: a ring filled to how much of the target was eaten. Green if
     under target, terracotta if over. The ±kcal is shown below.
   - Today: highlighted card, with a ring split into eaten, saved and left.
   - Future days: faded rings filled by planned kcal, labelled "plan", or
     "N open" if slots are unplanned.
   - Tapping a day shows that day in the sections below. Past days can be
     viewed and edited there.
2. **Day plate.** A large ring with segments for eaten (terracotta), each
   saved meal (its own colour) and room left (empty). The number left is in
   the middle. A small legend sits beside it: eaten, lunch saved, supper
   saved, and the day's target.
3. **Water bar.** One line, like "💧 1.4 / 2.5 L". The darker part is plain
   water and the lighter part is from drinks.
4. **Day timeline.** Times on the left, a vertical line, and entries in time
   order. Logged items are solid cards. Planned meals are dashed cards with
   their tick and "Done" controls. A "NOW" marker shows the current time on
   today.
5. **Buttons.** A round **+** at the bottom right opens the quick log sheet.
   A **💧 glass** pill next to it adds 250 ml in one tap.

The full weekly timetable grid (see above) is a separate **Plan** screen,
opened from the week strip.

Numbers behind the home screen:

- "Saved for" lines list today's planned meals that aren't logged yet.
  Empty and "none" slots save nothing.
- **Room left** = target − eaten − saved. It can go negative: "Over by 200".
- **This week** = weekly target − (actual plus planned intake for the week).
  Show it as "X under" or "X over". For how future days and unplanned slots
  count, see "Left to the builder".
- Each planned meal has a tick that logs it as planned. Tapping the meal lets
  me log what I actually had instead.
- **Plan and actual are kept separate** *(builder-check call)*. Logging
  never changes the timetable. The Today screen shows what I actually had in
  place of the plan, but the timetable cell keeps the planned meal. "Copy last
  week" copies plans, never actuals, so a weekend out doesn't become next
  week's plan.
- **When a planned meal counts as eaten** *(builder-check call)*. A meal slot
  can hold several log entries (ugali, then sukuma, then a soda). While a
  slot has entries but isn't marked done, it saves the planned amount minus
  what's already logged to it (never below 0). The slot is done when I tick
  it, or when I tap "Done" on it after logging items. Items logged as "other"
  never affect a meal's saved amount. The slot default in the picker is
  "other" unless the time is within about an hour of a planned meal's time.
  That way, a tea at 11:00 doesn't eat into lunch's 600.
- The **+** button opens the food picker as a bottom sheet. It looks like the
  "Tap + → log on the spot" mockup in the same file: search, recent items as
  chips, size buttons with kcal, an "After this: …" box with a suggestion of
  something that would fit, slot and time chips, and a "Log X · kcal" button.

### Logging

- Food picker: search box, recent items first, then the full list. Tap a food,
  then tap a size, and it's logged in two taps. Items with only one size are
  logged in one tap.
- Each entry records the food, size, kcal, time and slot (breakfast, lunch,
  supper, or other). The slot defaults from the time of day, and I can change
  it.
- **Before logging** an "other" item, the picker shows what room would be left
  afterwards, like "After this: 100 left" or "After this: over by 110". That's
  the "is there space?" check. It's information only, and logging is never
  blocked.
- Today's log is listed on the Today screen, and I can delete or edit any
  entry.
- I can view and edit past days.

### Water

Track how much I drink each day, from plain water and other drinks.

- **Drinks have a volume.** Each drink in the food list (tea, lala, soda,
  juice, uji) records ml per size. Logging a drink adds both its kcal and its
  ml. Tea and coffee count fully. Ordinary amounts of caffeine don't cancel
  out the water.
- **Plain water** gets its own quick buttons, like **+ glass (250 ml)** and
  **+ bottle (500 ml)**. Water is 0 kcal, so it only adds to the water total.
- **Daily water target:** 2.5 L by default, with a hint of about 30 ml per kg
  of body weight. I can change it. It counts what I drink, not water in food.
- **Today shows** a water line, like "1.4 L of 2.5 L (800 ml from drinks)",
  so I can see how much came from plain water and how much from other drinks.
- Alcohol, if added later, counts for kcal but not water *(design call)*.

### Data and backup

- All data is stored on the device (IndexedDB or localStorage, builder's
  choice).
- Settings has two export buttons, both producing the same JSON file:
  - **Download backup** saves the file to the phone's Downloads folder.
  - **Share backup** opens the phone's share menu (Web Share API), so I can
    send the file to my own Google Drive or email. Hide this button if the
    browser doesn't support sharing files.
- **Import** restores from a backup file picked from the phone or Drive. It
  replaces current data after a confirmation.
- Ask the browser to keep the app's storage from being cleared automatically
  (`navigator.storage.persist`).
- Show a small "Last backup: 12 days ago" note in Settings.

## Left to the builder

- File layout, storage choice and service worker caching strategy.
- Styling of screens not mocked up (Plan, Settings, food list). Follow the
  home screen's look: light mode, warm palette, rounded cards and plate rings.
  The app should feel playful, not like a spreadsheet.
- How "This week" treats future days and unplanned slots. Suggested: past days
  use actual intake; today uses eaten plus saved; future days use the planned
  totals, and unplanned slots count as 0 with a note "N meals not planned".
- Exact wording of labels. Keep them short and plain.
