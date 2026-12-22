# English Remote Bootcamp Pro

A personal 90-day English learning workspace focused on practical communication for remote work, especially web development and software teams.

## What is included

- React + Vite + TypeScript frontend.
- Express + TypeScript API backend.
- 90-day curriculum in three phases: Foundation, Communication, Professional English.
- Daily lesson view, progress tracking, study-time logger, and focus timer.
- Vocabulary flashcards with a simplified spaced-repetition schedule.
- AI conversation coach using an OpenAI-compatible Chat Completions adapter. OpenRouter is the free-first default; OpenAI is optional.
- Free-first voice practice: prefer browser SpeechRecognition for voice input (no separate app API request), fall back to OpenRouter's free Fish Audio transcription endpoint when unavailable, then read the tutor reply with the browser's built-in SpeechSynthesis voice.
- Optional full-duplex OpenAI Realtime voice remains available when AI_PROVIDER=openai and an OpenAI API key is configured.
- Writing coach with corrections and explanations in Indonesian.
- Local JSON persistence for profile, progress, vocabulary, chat history, and writing feedback.
- Optional application password, tutor rate limiting, upload size limits, and server-side API key handling.

## Requirements

- Node.js 20.19+ (Node 22 or 24 is fine).
- npm (included with the standard Node.js installer).
- An OpenRouter API key for the recommended free-first AI tutor and transcription setup. The learning plan, local progress, vocabulary cards, and browser text-to-speech can be explored without a key. Free model availability and quotas are controlled by OpenRouter.

## Run locally on Windows, macOS, or Linux

1. Extract the ZIP and open a terminal in the project folder.
2. Install dependencies:

   **Windows PowerShell:** use `npm install` normally. Only if PowerShell blocks `npm.ps1` with an Execution Policy error, use `npm.cmd install` instead. They run the same npm CLI; `npm.cmd` is only a Windows command-wrapper workaround.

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

   **Windows PowerShell:** use `npm run dev` normally; if PowerShell blocks `npm.ps1`, use `npm.cmd run dev`.

   **CMD, Git Bash, macOS, or Linux:**

   ```bash
   npm run dev
   ```

6. Open <http://127.0.0.1:5173>.

The Vite development server proxies `/api` requests to the Express backend at `127.0.0.1:8787`.

## Environment variables

The default setup uses OpenRouter, so one `OPENROUTER_API_KEY` is used for free text models and speech transcription. Keep all keys in the server-side `.env` file; never use `VITE_*` for secrets.

| Variable | Default | Purpose |
|---|---|---|
| `AI_PROVIDER` | `openrouter` | Active provider: `openrouter` or optional `openai`. |
| `OPENROUTER_API_KEY` | empty | OpenRouter key for text tutor and transcription. |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | OpenRouter-compatible API base URL. |
| `OPENROUTER_TEXT_MODEL` | `openrouter/free` | Router selects an available free text model. You may set a specific model slug. |
| `OPENROUTER_STT_MODEL` | `fish-audio/transcribe-2-pro:free` | Free speech-to-text model. |
| `OPENAI_API_KEY` | empty | Optional OpenAI key. |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Model used when `AI_PROVIDER=openai`. |
| `OPENAI_TRANSCRIBE_MODEL` | `gpt-4o-mini-transcribe` | Transcription model used when `AI_PROVIDER=openai`. |
| `OPENAI_REALTIME_MODEL` | `gpt-realtime` | Optional full-duplex Realtime model when OpenAI is selected. |
| `OPENAI_REALTIME_VOICE` | `marin` | Realtime voice. |
| `PORT` | `8787` | Express API port. |
| `HOST` | `127.0.0.1` | Bind address. Keep localhost for personal use. |
| `APP_URL` | `http://localhost:5173` | Optional OpenRouter application attribution header. |
| `APP_ACCESS_PASSWORD` | empty | Optional password gate for API routes and app workspace. |
| `MAX_AUDIO_MB` | `20` | Maximum microphone upload size in MB. |

### Free usage notes

- OpenRouter's free model tier is currently limited to 20 requests per minute and 50 free-model requests per day for accounts that have not purchased the required credits. Limits can change; check the current [OpenRouter rate-limit documentation](https://openrouter.ai/docs/api-reference/limits).
- When browser SpeechRecognition is available, one spoken turn normally uses one free AI request (the tutor response). If the browser fallback uploads audio to OpenRouter, that turn uses an extra free transcription request.
- Browser speech recognition is preferred when supported. MDN marks SpeechRecognition as limited availability; some browsers process audio through an online recognition service, so it may require internet and send audio to that service. Browser speech playback uses `SpeechSynthesis` and does not consume an AI API request. Voice availability and quality depend on the operating system and installed browser voices.
- Free model availability, latency, and quality are not guaranteed. If a free model is unavailable, try again later or select another model in `.env`.
- ChatGPT subscriptions and API billing are separate. OpenRouter usage beyond free model allowances may require credits.

To use OpenAI instead, set `AI_PROVIDER=openai` and configure `OPENAI_API_KEY`. This also enables the existing full-duplex Realtime voice endpoint, which is billed according to OpenAI API pricing.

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

- The selected provider API key (OpenRouter or OpenAI) is read only by the Express server. It is never included in the browser bundle or sent to the frontend.
- The default host is `127.0.0.1`; the app is intended for personal local use.
- Set a long `APP_ACCESS_PASSWORD` before binding the app to a LAN or public interface. Do not expose an unauthenticated personal tutor API to the public internet.
- `APP_ACCESS_PASSWORD` is a simple personal-app gate, not a complete multi-user identity system. For a public deployment, add proper authentication, HTTPS, per-user data isolation, stronger abuse controls, and persistent database storage.
- Do not commit `.env` or `server/data/db.json`.

## Voice mode notes

The default OpenRouter mode uses turn-based voice practice: browser SpeechRecognition is tried first, the learner reviews the recognized text, the tutor responds through the configured free text model, and browser SpeechSynthesis reads the reply aloud. If SpeechRecognition is unavailable, the app falls back to recording and OpenRouter speech-to-text. Some browser recognition implementations use a server-side recognition service and are not offline; check browser behavior and permissions. Browser microphone access requires permission and localhost or HTTPS. Optional full-duplex WebRTC voice remains available only with AI_PROVIDER=openai and an OpenAI API key; it is a paid feature and is not required for the 90-day learning plan.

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
        ├── Chat Completions → conversation + writing tutor
        ├── Audio transcription → OpenRouter free STT model (default)
        └── Optional OpenAI Realtime client-secret endpoint
              ↓
        Browser SpeechSynthesis → spoken tutor reply (free default)
```

## References

- OpenRouter quickstart: <https://openrouter.ai/docs/quickstart>
- OpenRouter rate limits: <https://openrouter.ai/docs/api-reference/limits>
- OpenRouter speech-to-text and text-to-speech announcement: <https://openrouter.ai/blog/announcements/announcing-audio-apis/>
- OpenAI Realtime API guide (optional premium mode): <https://developers.openai.com/api/docs/guides/realtime>
