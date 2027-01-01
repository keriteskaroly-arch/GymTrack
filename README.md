# GymTrack

A mobile-first gym and habit tracker PWA. Plain HTML, CSS and JavaScript, no build step or server.

## Features
- Habits: daily checklist, streaks, month calendar
- Workouts: exercises with sets, reps and weight, rest timer, repeat last
- Progress: muscle diagram, personal records, weekly charts
- Coach: AI chat using your own Google Gemini API key
- Installable, works offline (except Coach)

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
Everything is stored in your browser (localStorage) and does not sync. Clearing site data removes it. Coach sends your messages and a summary of workouts and habits to Google.

## Files
- `index.html`, `css/style.css`: screens and styling
- `js/app.js`: data, habits, workouts
- `js/features.js`: exercises, timer, calendar, records
- `js/coach.js`: AI chat
- `js/body-map.js`: muscle diagram
- `service-worker.js`: offline cache (bump the version after changes)

## License
MIT, see [LICENSE](LICENSE). Fonts and icons keep their own licenses in `assets/`.
