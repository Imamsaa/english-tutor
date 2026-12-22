# English Pathway — 90-Day English Roadmap

A static, roadmap.sh-inspired English study map for an Indonesian beginner working toward confident English communication for remote developer work.

## What is included

- A roadmap.sh-inspired layout with a **dark navigation sidebar** and a spacious, light roadmap canvas.
- A connected vertical learning path with **3 stages, 13 weekly hubs, and 90 clickable daily lesson nodes** branching to both sides.
- Yellow topic nodes, curved blue-grey connectors, and distinct current/completed states.
- A topic detail panel with lesson focus, expected outcome, grammar, vocabulary, a daily checklist, and curated learning references.
- Status colors for completed, current, and upcoming lessons.
- Search across all lesson titles, weekly topics, grammar, and outcomes.
- Progress and checklists stored in the browser using `localStorage`.
- References from British Council LearnEnglish, VOA Learning English, Cambridge Dictionary, YouGlish, and MDN.

## No framework or build tools

This repository is plain **HTML, CSS, and vanilla JavaScript**. It does not use React, Vue, Angular, Vite, Node.js, npm, a database, or an API server.

Files used by the website:
- `index.html`
- `styles.css`
- `data.js`
- `app.js`

## Run locally

You can open `index.html` directly in a browser. For a local static server, use the editor's Live Server extension or Python's built-in server:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Publish with GitHub Pages

1. Push this repository to GitHub.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then save.
5. Open the GitHub Pages URL shown on that settings page. For this repository, the expected address is <https://imamsaa.github.io/english-tutor/> after publication completes.

No Actions workflow, build command, package installation, or environment variables are required. The relative file paths in `index.html` are compatible with a project site such as `https://username.github.io/repository-name/`.

## Progress storage

Completed lessons are saved under `english-roadmap-progress-v1` and each day's activity checklist under `english-roadmap-checklists`. The last selected lesson is stored separately. Data remains in the current browser profile and is not synchronized to another device or browser. Clearing browser site data removes the saved progress.

## Learning references

The links are recommendations attached to relevant lesson nodes. British Council provides level-organised grammar, vocabulary and skills practice; VOA's Let's Learn English Level 1 is a beginner course; MDN is included for web-development vocabulary and technical concepts. The external providers own and maintain their pages.
