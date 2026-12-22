# English Remote Bootcamp Pro

A personal 90-day English learning workspace focused on practical communication for remote work, especially web development and software teams.

## What is included

- React + Vite + TypeScript frontend.
- Express + TypeScript API backend.
- 90-day curriculum in three phases: Foundation, Communication, Professional English.
- Daily lesson view, progress tracking, study-time logger, and focus timer.
- Vocabulary flashcards with a simplified spaced-repetition schedule.
- AI conversation coach using the OpenAI Responses API, with role-play modes for free conversation, daily stand-up, job interview, client call, code review, async update, and small talk.
- Voice practice: microphone dictation using speech transcription, plus full-duplex realtime voice conversations over WebRTC with a short-lived ephemeral token. The tutor speaks back naturally; the main API key never reaches the browser.
- Writing coach with corrections and explanations in Indonesian.
- Local JSON persistence for profile, progress, vocabulary, chat history, and writing feedback.
- Optional application password, tutor rate limiting, upload size limits, and server-side API key handling.

## Requirements

- Node.js 20.19+ (Node 22 or 24 is fine).
- npm (included with the standard Node.js installer).
- An OpenAI API key for AI and voice functions. The learning plan, local progress, and vocabulary cards can be explored without a key.

## Run locally on Windows, macOS, or Linux

1. Extract the ZIP and open a terminal in the project folder.
2. Install dependencies:

   **Windows PowerShell:** use `npm install` if it works. If PowerShell blocks `npm.ps1` with an Execution Policy error, use `npm.cmd install` instead. They run the same npm CLI; `npm.cmd` is a Windows command-wrapper workaround, not another package manager.

   **Command Prompt (CMD), Git Bash, macOS, or Linux:**

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env`.

   PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   macOS / Linux:

   ```bash
   cp .env.example .env
   ```

4. Add your API key to `.env`:

   ```env
   OPENAI_API_KEY=sk-your-real-key
   ```

5. Start frontend and backend together:

   **Windows PowerShell:** use `npm run dev` if it works; if PowerShell blocks `npm.ps1`, use `npm.cmd run dev`.

   **CMD, Git Bash, macOS, or Linux:**

   ```bash
   npm run dev
   ```

6. Open <http://127.0.0.1:5173>.

The Vite development server proxies `/api` requests to the Express backend at `127.0.0.1:8787`.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `OPENAI_API_KEY` | empty | Server-only API key. Never put this in a `VITE_*` variable. |
| `OPENAI_MODEL` | `gpt-6-luna` | Model used for tutor and writing feedback. Change to a model enabled in your OpenAI API project. |
| `OPENAI_TRANSCRIBE_MODEL` | `gpt-transcribe` | Model used to transcribe recorded practice audio. |
| `OPENAI_REALTIME_MODEL` | `gpt-realtime-2.1` | Realtime speech-to-speech model. |
| `OPENAI_REALTIME_VOICE` | `marin` | AI voice used in live conversations. |
| `PORT` | `8787` | Express API port. |
| `HOST` | `127.0.0.1` | Bind address. Keep localhost for personal use. |
| `APP_ACCESS_PASSWORD` | empty | Optional password gate for API routes and app workspace. |
| `MAX_AUDIO_MB` | `20` | Maximum microphone upload size in MB. |

If a model is unavailable for your API project, change its environment variable to a model your project can use. ChatGPT subscriptions and API billing are separate; API requests are billed to the OpenAI API account.

## Production build

Windows PowerShell:

```powershell
npm.cmd run build
npm.cmd start
```

macOS / Linux:

```bash
npm run build
npm start
```

The Express server serves the built `dist` frontend and the API on the configured `PORT`.

## API overview

All endpoints are served from `/api`. The project includes [`openapi.yaml`](./openapi.yaml) for Swagger Editor, Swagger UI, or client generation.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | API status, AI configuration status, selected model, password requirement. |
| `POST` | `/access/verify` | Verify `APP_ACCESS_PASSWORD` when configured. |
| `GET` | `/bootstrap` | Profile, progress, due vocabulary count, recent sessions and summary stats. |
| `GET` | `/backup` | Download all local app data as JSON. |
| `PATCH` | `/profile` | Update learning profile and daily goal. |
| `POST` | `/progress/day` | Update completion or add study minutes for a day. |
| `GET` | `/vocab` | List vocabulary; use `?due=true` for due cards only. |
| `POST` | `/vocab` | Add a vocabulary item. |
| `PATCH` | `/vocab/:id/review` | Submit `again`, `hard`, `good`, or `easy` review rating. |
| `DELETE` | `/vocab/:id` | Delete a vocabulary item. |
| `GET` | `/sessions` | List conversation sessions. |
| `POST` | `/sessions` | Create a conversation session. |
| `GET` | `/sessions/:id` | Read a session and its messages. |
| `DELETE` | `/sessions/:id` | Delete a conversation session. |
| `POST` | `/tutor/chat` | Send a message to the AI English tutor. |
| `POST` | `/tutor/transcribe` | Multipart audio upload; return English transcript. |
| `POST` | `/tutor/realtime-token` | Create a short-lived ephemeral token for a browser WebRTC voice session. The server API key is never returned. |
| `POST` | `/tutor/writing` | Review and correct an English draft. |
| `GET` | `/writing` | List recent writing feedback. |

### Example: create session and send a message

```bash
curl -X POST http://127.0.0.1:8787/api/sessions \
  -H "Content-Type: application/json" \
  -d '{"mode":"daily-standup","scenario":"Practice a stand-up for a website project."}'
```

Use the returned `session.id` in the tutor request:

```bash
curl -X POST http://127.0.0.1:8787/api/tutor/chat \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"YOUR_SESSION_UUID","message":"Yesterday I finished the homepage."}'
```

If `APP_ACCESS_PASSWORD` is enabled, include `-H "x-app-password: YOUR_PASSWORD"` on protected API calls.

## Data storage and backup

App data is written to `server/data/db.json` automatically. The folder is excluded from Git. The Settings screen can download a full JSON backup from `/api/backup`.

To restore a backup, stop the server, preserve a copy of the current `server/data/db.json`, replace it with the backup's database object (the keys `profile`, `studyLogs`, `vocab`, `sessions`, and `writing`), then restart the server.

## Security notes

- The OpenAI API key is read only by the Express server. It is never included in the browser bundle or sent to the frontend.
- The default host is `127.0.0.1`; the app is intended for personal local use.
- Set a long `APP_ACCESS_PASSWORD` before binding the app to a LAN or public interface. Do not expose an unauthenticated personal tutor API to the public internet.
- `APP_ACCESS_PASSWORD` is a simple personal-app gate, not a complete multi-user identity system. For a public deployment, add proper authentication, HTTPS, per-user data isolation, stronger abuse controls, and persistent database storage.
- Do not commit `.env` or `server/data/db.json`.

## Voice mode notes

Live voice uses WebRTC and the OpenAI Realtime API. The Express server creates a short-lived client secret; the browser uses that ephemeral token to establish the media connection directly. The long-lived OPENAI_API_KEY remains server-only. The live voice session is full-duplex and allows natural interruption. The app shows assistant audio transcript captions when the Realtime model emits them, but does not yet archive the live voice call as a complete text transcript. The separate microphone button supports record → transcribe → edit → send and stores that as a regular text message when you send it. Browser microphone access requires permission and localhost or HTTPS. The voice is AI-generated, and the app discloses this in the live conversation panel.

## Architecture

```text
Browser (React + Vite)
  ├── Study roadmap / flashcards / writing desk
  ├── Microphone capture (MediaRecorder)
  └── /api requests
        ↓
Express API (Node.js)
  ├── JSON database (lowdb)
  ├── Request validation + rate limiting
  └── OpenAI SDK (server-only key)
        ├── Responses API → conversation + writing tutor
        ├── Audio transcription → speech-to-text
        └── Realtime client-secret endpoint → ephemeral token
              ↓
        Browser WebRTC → OpenAI Realtime API (live speech-to-speech)
```

## References

- OpenAI API quickstart: <https://platform.openai.com/docs/overview>
- Responses API migration guide: <https://developers.openai.com/api/docs/guides/migrate-to-responses>
- Speech-to-text guide: <https://developers.openai.com/api/docs/guides/speech-to-text>
- Realtime API guide: <https://developers.openai.com/api/docs/guides/realtime>
