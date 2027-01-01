# GymTrack

A mobile-first gym and habit tracker PWA. Plain HTML, CSS and JavaScript, no build step or server.

## Features
- Today: week strip, next planned workout, habit ring, streak, last workout
- Workouts: templates, per-set logging, rest timer, autosave and resume, editable history, records
- Habits: daily or weekday schedules, archive, streaks, month calendar
- Progress: 7 days to 1 year, frequency, habit rate, volume, exercise history, muscle map, records
- Coach: on-device weekly summary; optional AI chat with your own Google Gemini key
- JSON export and import, installable, works offline (except AI chat)

## Run locally
```bash
npx serve .
```
Open the local URL. Installing and offline use need HTTPS or localhost.

## Test
Needs Node.js 18 or newer.
```bash
node --test
```

## Deploy
Any static host works. On Cloudflare Pages: framework preset None, no build command, output directory `/`.

## Coach setup
Create a key in Google AI Studio and paste it in the Coach tab. Never commit it. In the EEA, UK or Switzerland the key needs billing turned on. Adults (18+) only.

## Data
Everything is stored in your browser (localStorage) and does not sync. Export a backup from Settings. Version 2 keeps an untouched copy of version 1 data before migrating. AI chat, if you turn it on, sends messages and a summary of workouts and habits to Google; its key is stored unencrypted in the browser and is not part of exports.

## Files
- `index.html`, `css/style.css`: shell and design tokens
- `js/store.js`: storage, migration, import and export
- `js/app.js`: Today, Habits, Settings
- `js/workouts.js`: templates, logging, history
- `js/progress.js`: charts, muscle map, records
- `js/coach.js`: summary and AI chat
- `js/icons.js`, `js/body-map.js`: icons and muscle diagram
- `service-worker.js`: offline cache (bump the version after changes)

## License
MIT, see [LICENSE](LICENSE). Fonts and icons keep their own licenses in `assets/`.
