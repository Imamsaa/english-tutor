# English Pathway — 90-Day Learning Roadmap

A lightweight, frontend-only English learning roadmap for an Indonesian beginner preparing for remote work as a web developer/programmer.

## What the app includes

- **Interactive topic map:** a roadmap.sh-inspired hierarchy of 3 learning stages, 13 weekly topics, and 90 clickable daily lesson nodes. Connected lines show how the stages, weekly themes, and lessons relate to each other.
- **Progress states:** completed, current, and upcoming lesson nodes use distinct visual states; the overview shows overall, stage, and weekly completion.
- **Daily Lesson:** lesson goals, grammar and vocabulary focus, four learning strands, daily challenge, and a completion checklist.
- **Study Resources:** a small collection of external listening, reading, pronunciation, and vocabulary resources.
- **Local progress:** completed days and daily checklists are saved in the current browser using `localStorage`.

## Technology

- React
- Vite
- TypeScript
- Browser `localStorage`

There is no Express API, database, AI provider, API key, or backend process. The application runs as a static website.

## Run locally

Requirements: Node.js 20.19+ and npm.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite (normally <http://127.0.0.1:5173>).

## Build for deployment

```bash
npm run build
npm run preview
```

The production files are generated in `dist/`. They can be deployed to any static hosting service that supports a single-page Vite application.

## Progress and privacy

Progress is stored locally in the browser under `english-roadmap-progress-v1`; daily task checklists use `english-roadmap-checklists`. The data stays in that browser profile and is not synchronized between devices. Clearing browser site data will remove saved progress.
