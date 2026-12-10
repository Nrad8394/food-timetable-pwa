# Food Timetable

This is a small phone app for planning the week's meals and logging what was eaten and drunk. It works offline, and all data stays on the phone.

The app has four tabs: **Today** (what's next and your day as a timeline), **Week** (one card per day, to plan and send), **Foods** and **More** (settings and backups). The **+** button opens the plate: tap foods onto it, tap a food on the plate to change how much, then save the meal.

Calorie tracking is optional. Switch it on in **More → Track calories** to see how much room is left today and this week.

- Design: `docs/design.md`, `docs/superpowers/specs/2026-12-09-meals-design.md` for meals and optional calories, and `docs/superpowers/specs/2026-12-10-redesign-design.md` for the current look (mockups in `design/`)
- Food values: `docs/food-data.md`
- Build plan: `docs/superpowers/plans/2026-12-09-food-timetable.md`

## Run it on the laptop

```
py -m http.server 8080
```

Then open http://localhost:8080.

To check a set day, add `?today=2026-12-09&now=12:15` to the address.

## Run the tests

```
npm test
```

The tests use Node 22. Nothing needs installing.

## Put it online (GitHub Pages)

1. Create a GitHub repository, for example `food-timetable`.
2. Push the `main` branch to it.
3. In the repository, go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, then `main` and `/ (root)`.
4. After a minute, the app is at `https://<your-username>.github.io/food-timetable/`.

Only the code goes online. Your food log, plans and weight never leave your phone.

## Install it on Android

1. Open the GitHub Pages address in Chrome.
2. Tap **⋮ → Add to Home screen**, or tap **Install app** if Chrome offers it.
3. Open it from the home screen. It now works with no internet.

To share plans with someone, they install it the same way on their phone. You then send each other plans from the **Week** tab.

Amounts (like 2 chapatis or ½ a plate) are saved with each food. A phone on an older version reads them as one portion, so update both phones.

## Icons and font

The icons are Lucide (ISC licence), copied into `src/ui/icons.js` by `node scripts/fetch-icons.mjs`. To use a new icon, add its name to that script and run it. The heading font is Bricolage Grotesque (SIL Open Font License, `fonts/OFL.txt`).

## Updating the app

When you change any file, bump `CACHE` in `sw.js` (for example `ft-v3` → `ft-v4`). If you don't, phones keep the old version.

## Backups

Your data lives only on your phone. Clearing Chrome's site data or losing the phone would wipe it, so export a backup now and then from **More → Backup**. "Share backup" can send the file to your Google Drive or email.
