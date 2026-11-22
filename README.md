# GymTrack

A mobile-first, dark premium gym and habit tracker PWA.

## Features
- Daily habit checklist with custom habits and categories
- Habit completion history and current streak
- Workout logging with type, duration and notes
- Weekly workout summary
- Weekly habit chart and activity history
- Local persistence using browser storage
- Installable PWA with an offline app shell

## Run locally
Serve this directory using any static web server. For example:

```bash
npx serve .
```

Open the local URL in a modern browser. Service workers and PWA installation require HTTPS or localhost.

## Deploy
This repository is private. For a straightforward deployment, connect it to Cloudflare Pages and use:
- Framework preset: None
- Build command: (leave empty)
- Build output directory: /

GitHub Pages on a GitHub Free account requires a public repository. Publishing a Pages site makes it publicly accessible, so do not change this repository's visibility unless you intentionally want that.

## Data
MVP data is stored on this device/browser using localStorage. It does not sync between devices yet. Clearing browser site data can remove locally stored records.

## Stack
HTML, CSS and vanilla JavaScript. No build step. The only external resource is the Google Fonts stylesheet (DM Sans, Space Grotesk); offline, the app falls back to system fonts.
