# English Pathway — 90-Day Learning Roadmap

A roadmap-first English learning application for an Indonesian beginner. The main experience is a visual 90-day path: three learning stages, 13 weekly milestones, and 90 clickable daily lessons. Supporting tools (AI conversation, vocabulary review, writing coach, and learning resources) are connected to the daily lesson flow rather than replacing the roadmap.

## Product structure

The application opens on the Learning Roadmap. Use it as the source of truth for what to study next. The roadmap is guided but not locked: future days can be previewed, while the next incomplete day is highlighted as the recommended step:

1. **Learning Roadmap** — overview of the full 90-day journey, stage progress, weekly milestones, and clickable daily nodes.
2. **Daily Lesson** — the selected day's goal, language focus, recommended study flow, and a checklist saved separately for each day in the current browser.
3. **Practice tools** — AI Conversation, Vocabulary Review, and Writing Coach. These are supporting practice spaces that reinforce the lesson you are following.
4. **Study Resources** — curated external materials for additional listening, pronunciation, and vocabulary input.

## What is included

- React + Vite + TypeScript frontend.
- Express + TypeScript API backend.
- Roadmap-first home screen with three stage cards, 13 weekly route cards, 90 day nodes, next-step highlight, and completion status.
- Three curriculum stages: Foundation (Days 1–28), Communication (Days 29–56), and Professional English (Days 57–90).
- Daily lesson workspace with lesson goals, grammar focus, vocabulary theme, four learning strands, practice shortcuts, and a completion checklist persisted per day in the browser.
- Progress tracking across completed days and phase milestones.
- Vocabulary flashcards with a simplified spaced-repetition schedule.
- Supporting AI conversation coach using a provider-independent OpenAI-compatible adapter. The default automatic route tries OpenRouter first, then Groq when the first provider is unavailable or rate-limited. OpenAI remains an optional premium provider.
- Free-first voice practice: prefer browser SpeechRecognition for voice input (no separate app API request), fall back to OpenRouter's free Fish Audio transcription endpoint when unavailable, then read the tutor reply with the browser's built-in SpeechSynthesis voice.
- Optional full-duplex OpenAI Realtime voice remains available when AI_PROVIDER=openai and an OpenAI API key is configured.
- Writing coach with corrections and explanations in Indonesian.
- Local JSON persistence for profile, progress, vocabulary, chat history, and writing feedback.
- Optional application password, tutor rate limiting, upload size limits, and server-side API key handling.

## Requirements

- Node.js 20.19+ (Node 22 or 24 is fine).
- npm (included with the standard Node.js installer).
- An OpenRouter API key for the recommended free-first setup. A Groq API key is optional and enables a second provider fallback. The learning plan, local progress, vocabulary cards, and browser text-to-speech can be explored without an AI key. Free model availability and quotas are controlled by each provider.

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

4. Add your provider API key to `.env`. For the recommended free-first setup:

   ```env
   AI_PROVIDER=auto
   AI_PROVIDER_ORDER=openrouter,groq
   OPENROUTER_API_KEY=your-openrouter-key
   GROQ_API_KEY=your-groq-key
   ```

   You can configure only `OPENROUTER_API_KEY`; Groq is optional. Create keys at [OpenRouter](https://openrouter.ai/keys) and [Groq](https://console.groq.com/keys).

5. Start frontend and backend together:

   **Windows PowerShell:** use `npm run dev` normally; if PowerShell blocks `npm.ps1`, use `npm.cmd run dev`.

   **CMD, Git Bash, macOS, or Linux:**

   ```bash
   npm run dev
   ```

6. Open <http://127.0.0.1:5173>.

The Vite development server proxies `/api` requests to the Express backend at `127.0.0.1:8787`.

## Environment variables

The default configuration is `AI_PROVIDER=auto` with `AI_PROVIDER_ORDER=openrouter,groq`. The server tries configured providers in order and moves to the next provider when a request fails. Only providers with an API key are used. To force one provider, set `AI_PROVIDER=openrouter`, `AI_PROVIDER=groq`, or `AI_PROVIDER=openai`.

| Variable | Default | Purpose |
|---|---|---|
| `AI_PROVIDER` | `auto` | `auto` for ordered fallback, or force `openrouter`, `groq`, or `openai`. |
| `AI_PROVIDER_ORDER` | `openrouter,groq` | Provider priority when using automatic mode. |
| `OPENROUTER_API_KEY` | empty | OpenRouter key for free-model text and optional audio transcription. |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | OpenRouter API base URL. |
| `OPENROUTER_TEXT_MODEL` | `openrouter/free` | Router chooses an available free text model. |
| `OPENROUTER_STT_MODEL` | `fish-audio/transcribe-2-pro:free` | OpenRouter transcription model. |
| `GROQ_API_KEY` | empty | Optional Groq key; enables the secondary text and audio-transcription provider. |
| `GROQ_BASE_URL` | `https://api.groq.com/openai/v1` | Groq's OpenAI-compatible API base URL. |
| `GROQ_TEXT_MODEL` | `openai/gpt-oss-20b` | Default Groq chat model; choose a model enabled for your account. |
| `GROQ_STT_MODEL` | `whisper-large-v3-turbo` | Groq speech-to-text model. |
| `OPENAI_API_KEY` | empty | Optional OpenAI key; full-duplex Realtime is available only when explicitly selecting OpenAI. |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Model used when `AI_PROVIDER=openai`. |
| `OPENAI_TRANSCRIBE_MODEL` | `gpt-4o-mini-transcribe` | Transcription model used when `AI_PROVIDER=openai`. |
| `OPENAI_REALTIME_MODEL` | `gpt-realtime` | Optional full-duplex Realtime model. |
| `OPENAI_REALTIME_VOICE` | `marin` | Realtime voice. |
| `PORT` | `8787` | Express API port. |
| `HOST` | `127.0.0.1` | Bind address. Keep localhost for personal use. |
| `APP_URL` | `http://localhost:5173` | Optional OpenRouter application attribution header. |
| `APP_ACCESS_PASSWORD` | empty | Optional password gate for API routes and app workspace. |
| `MAX_AUDIO_MB` | `20` | Maximum microphone upload size in MB. |

### Free usage notes

- OpenRouter free variants are limited to 20 requests per minute and 50 requests per day on accounts that have not purchased at least $10 in credits. Check the [OpenRouter rate-limit documentation](https://openrouter.ai/docs/faq) because limits can change.
- Groq offers a free tier with per-model request, token, and audio limits. Exact limits are account-specific and visible on the [Groq Limits page](https://console.groq.com/settings/limits). Check the model's current free-tier eligibility before relying on it; do not upgrade to a paid Developer plan if you want to avoid usage charges.
- Automatic fallback can use OpenRouter first and Groq second. It only falls back to a provider for which you have configured a key. Fallback improves availability but does not create unlimited free usage.
- When browser SpeechRecognition is available, one spoken turn normally uses one AI chat request. If browser recognition is unavailable, the app uploads audio and tries configured transcription providers in order.
- Browser speech recognition is not supported in every browser and some implementations process audio through an online service. Browser speech playback uses `SpeechSynthesis` and does not consume an AI API request.
- Free model availability, latency, quality, and quota are not guaranteed. If all configured providers are rate-limited, wait for the quota reset or use offline study activities.
- ChatGPT subscriptions and API billing are separate. API usage outside a provider's free allowance can be billed according to that provider's pricing.

To use OpenAI instead, set `AI_PROVIDER=openai` and configure `OPENAI_API_KEY`. This enables the optional full-duplex Realtime voice endpoint, which is billed according to OpenAI API pricing.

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

Profile, completed-day progress, vocabulary, tutor sessions, and writing feedback are written to `server/data/db.json` automatically. The folder is excluded from Git. Daily activity checklists are stored in the current browser's local storage under a per-day key. The Settings screen can download a full server-data JSON backup from `/api/backup`; browser checklist state is not included in that server backup.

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
  └── OpenAI-compatible SDK clients (provider keys stay on server)
        ├── Provider fallback chain → OpenRouter → Groq → optional OpenAI
        ├── Chat Completions → conversation + writing tutor
        ├── Audio transcription → provider fallback chain
        └── Optional OpenAI Realtime client-secret endpoint
              ↓
        Browser SpeechSynthesis → spoken tutor reply (free default)
```

## References

- OpenRouter quickstart: <https://openrouter.ai/docs/quickstart>
- OpenRouter rate limits: <https://openrouter.ai/docs/api-reference/limits>
- OpenRouter speech-to-text and text-to-speech announcement: <https://openrouter.ai/blog/announcements/announcing-audio-apis/>
- OpenAI Realtime API guide (optional premium mode): <https://developers.openai.com/api/docs/guides/realtime>
