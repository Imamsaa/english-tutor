import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { toFile } from 'openai/uploads';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { z } from 'zod';
import { db, persist, type ChatMessage, type ChatSession, type VocabItem } from './db.js';
import { buildRealtimeTutorInstructions, createTutorReply, createWritingFeedback, getAIProviders, getAISettings, getOpenAI } from './tutor.js';

const app = express();
const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || '127.0.0.1';
const maxAudioMb = Math.max(2, Number(process.env.MAX_AUDIO_MB || 20));
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxAudioMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const allowed = /^(audio\/|video\/webm$)/i.test(file.mimetype);
    callback(allowed ? null : new Error('Format audio tidak didukung. Gunakan WebM, MP4, WAV, atau MP3.'), allowed);
  },
});

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: '2mb' }));

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function appPasswordGuard(req: Request, res: Response, next: NextFunction) {
  const configured = process.env.APP_ACCESS_PASSWORD;
  if (!configured) return next();
  const supplied = req.header('x-app-password') || '';
  if (!safeEqual(supplied, configured)) return res.status(401).json({ error: 'Akses ditolak. Masukkan password aplikasi pada layar masuk.' });
  next();
}

app.get('/api/health', (_req, res) => {
  const providers = getAIProviders();
  const settings = providers[0] || getAISettings();
  const isConfigured = providers.length > 0;
  res.json({
    ok: true,
    app: 'English Remote Bootcamp API',
    version: '2.2.0',
    provider: settings.provider,
    providers: providers.map((item) => item.provider),
    providerMode: process.env.AI_PROVIDER || 'auto',
    aiConfigured: isConfigured,
    model: settings.model,
    requiresPassword: Boolean(process.env.APP_ACCESS_PASSWORD),
    voiceConfigured: isConfigured,
    voiceMode: settings.provider === 'openai' ? 'realtime' : 'turn-based',
  });
});

app.post('/api/access/verify', (req, res) => {
  const configured = process.env.APP_ACCESS_PASSWORD;
  if (!configured) return res.json({ ok: true });
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!safeEqual(password, configured)) return res.status(401).json({ error: 'Password tidak cocok.' });
  return res.json({ ok: true });
});

app.use('/api', appPasswordGuard);

const tutorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 90,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak permintaan. Coba lagi beberapa menit.' },
});
app.use('/api/tutor', tutorLimiter);

app.get('/api/backup', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename=english-remote-bootcamp-backup.json');
  res.json({ exportedAt: new Date().toISOString(), ...db.data });
});

app.get('/api/bootstrap', (_req, res) => {
  const dueVocabulary = db.data.vocab.filter((item) => new Date(item.dueAt).getTime() <= Date.now()).length;
  const completedDays = db.data.studyLogs.filter((item) => item.completed).length;
  const totalMinutes = db.data.studyLogs.reduce((sum, item) => sum + item.minutes, 0);
  res.json({
    profile: db.data.profile,
    studyLogs: db.data.studyLogs,
    vocabDue: dueVocabulary,
    vocabCount: db.data.vocab.length,
    completedDays,
    totalMinutes,
    sessions: [...db.data.sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8).map((s) => ({
      id: s.id, title: s.title, mode: s.mode, scenario: s.scenario,
      updatedAt: s.updatedAt, messageCount: s.messages.length,
    })),
    writingCount: db.data.writing.length,
  });
});

app.patch('/api/profile', async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(1).max(80).optional(),
    level: z.string().trim().min(1).max(40).optional(),
    targetRole: z.string().trim().min(1).max(100).optional(),
    dailyGoalMinutes: z.number().int().min(30).max(720).optional(),
    nativeLanguage: z.string().trim().min(1).max(40).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Data profil tidak valid.', details: parsed.error.flatten() });
  db.data.profile = { ...db.data.profile, ...parsed.data };
  await persist();
  res.json({ profile: db.data.profile });
});

app.post('/api/progress/day', async (req, res) => {
  const parsed = z.object({ day: z.number().int().min(1).max(90), completed: z.boolean().optional(), minutes: z.number().int().min(0).max(1440).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Data progres tidak valid.' });
  const { day, completed, minutes } = parsed.data;
  const existing = db.data.studyLogs.find((item) => item.day === day);
  if (existing) {
    if (completed !== undefined) existing.completed = completed;
    if (minutes !== undefined) existing.minutes += minutes;
    existing.updatedAt = new Date().toISOString();
  } else {
    db.data.studyLogs.push({ day, completed: completed ?? false, minutes: minutes ?? 0, updatedAt: new Date().toISOString() });
  }
  await persist();
  res.json({ studyLogs: db.data.studyLogs });
});

app.get('/api/vocab', (req, res) => {
  const dueOnly = req.query.due === 'true';
  const items = dueOnly ? db.data.vocab.filter((item) => new Date(item.dueAt).getTime() <= Date.now()) : db.data.vocab;
  res.json({ items: [...items].sort((a, b) => a.dueAt.localeCompare(b.dueAt)) });
});

app.post('/api/vocab', async (req, res) => {
  const parsed = z.object({ term: z.string().trim().min(1).max(100), meaning: z.string().trim().min(1).max(200), example: z.string().trim().max(500).default(''), note: z.string().trim().max(300).default('') }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Kosakata tidak valid.' });
  const now = new Date().toISOString();
  const item: VocabItem = { id: randomUUID(), ...parsed.data, interval: 0, repetitions: 0, ease: 2.5, dueAt: now, lastReviewed: null, createdAt: now };
  db.data.vocab.unshift(item);
  await persist();
  res.status(201).json({ item });
});

app.patch('/api/vocab/:id/review', async (req, res) => {
  const parsed = z.object({ rating: z.enum(['again', 'hard', 'good', 'easy']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Rating tidak valid.' });
  const item = db.data.vocab.find((entry) => entry.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Kosakata tidak ditemukan.' });
  const rating = parsed.data.rating;
  if (rating === 'again') {
    item.repetitions = 0;
    item.interval = 0;
  } else if (rating === 'hard') {
    item.interval = Math.max(1, Math.round((item.interval || 1) * 1.2));
    item.repetitions += 1;
    item.ease = Math.max(1.3, item.ease - 0.15);
  } else if (rating === 'good') {
    item.interval = item.repetitions === 0 ? 1 : item.repetitions === 1 ? 3 : Math.max(1, Math.round(item.interval * item.ease));
    item.repetitions += 1;
  } else {
    item.interval = item.repetitions === 0 ? 2 : item.repetitions === 1 ? 5 : Math.max(2, Math.round(item.interval * item.ease * 1.3));
    item.ease = Math.min(3.0, item.ease + 0.15);
    item.repetitions += 1;
  }
  item.lastReviewed = new Date().toISOString();
  item.dueAt = new Date(Date.now() + item.interval * 24 * 60 * 60 * 1000).toISOString();
  await persist();
  res.json({ item });
});

app.delete('/api/vocab/:id', async (req, res) => {
  const before = db.data.vocab.length;
  db.data.vocab = db.data.vocab.filter((item) => item.id !== req.params.id);
  if (db.data.vocab.length === before) return res.status(404).json({ error: 'Kosakata tidak ditemukan.' });
  await persist();
  res.json({ ok: true });
});

app.get('/api/sessions', (_req, res) => {
  res.json({ sessions: [...db.data.sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) });
});

app.post('/api/sessions', async (req, res) => {
  const parsed = z.object({
    mode: z.string().trim().max(40).default('free'),
    scenario: z.string().trim().max(300).default('Everyday conversation'),
    title: z.string().trim().max(100).optional(),
  }).safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: 'Data sesi tidak valid.' });
  const now = new Date().toISOString();
  const session: ChatSession = {
    id: randomUUID(), mode: parsed.data.mode, scenario: parsed.data.scenario,
    title: parsed.data.title || 'New conversation', messages: [], createdAt: now, updatedAt: now,
  };
  db.data.sessions.unshift(session);
  await persist();
  res.status(201).json({ session });
});

app.get('/api/sessions/:id', (req, res) => {
  const session = db.data.sessions.find((item) => item.id === req.params.id);
  if (!session) return res.status(404).json({ error: 'Sesi tidak ditemukan.' });
  res.json({ session });
});

app.delete('/api/sessions/:id', async (req, res) => {
  db.data.sessions = db.data.sessions.filter((item) => item.id !== req.params.id);
  await persist();
  res.json({ ok: true });
});

app.post('/api/tutor/chat', async (req, res, next) => {
  const parsed = z.object({
    sessionId: z.string().uuid(),
    message: z.string().trim().min(1).max(4000),
    level: z.string().max(40).optional(),
    focus: z.string().max(300).optional(),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Pesan tidak valid.' });
  const session = db.data.sessions.find((item) => item.id === parsed.data.sessionId);
  if (!session) return res.status(404).json({ error: 'Sesi tidak ditemukan.' });
  try {
    const userMessage: ChatMessage = { id: randomUUID(), role: 'user', content: parsed.data.message, createdAt: new Date().toISOString() };
    const history = [...session.messages, userMessage].map(({ role, content }) => ({ role, content }));
    const result = await createTutorReply(history, {
      level: parsed.data.level || db.data.profile.level,
      mode: session.mode,
      scenario: session.scenario,
      focus: parsed.data.focus,
    });
    const assistantMessage: ChatMessage = { id: randomUUID(), role: 'assistant', content: result.text || 'I am sorry, I could not generate a reply. Please try again.', createdAt: new Date().toISOString() };
    session.messages.push(userMessage, assistantMessage);
    session.updatedAt = new Date().toISOString();
    if (session.messages.length === 2 && session.title === 'New conversation') session.title = parsed.data.message.slice(0, 42);
    await persist();
    res.json({ reply: assistantMessage, model: result.model, provider: result.provider });
  } catch (error) { next(error); }
});

app.post('/api/tutor/transcribe', upload.single('audio'), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ error: 'File audio tidak ditemukan.' });
  const providers = getAIProviders();
  if (!providers.length) {
    const settings = getAISettings();
    const variable = settings.provider === 'openrouter' ? 'OPENROUTER_API_KEY'
      : settings.provider === 'groq' ? 'GROQ_API_KEY' : 'OPENAI_API_KEY';
    return res.status(503).json({ error: `${variable} belum diatur. Isi API key di file .env.` });
  }

  const rawExtension = path.extname(req.file.originalname || 'speech.webm').slice(1).toLowerCase();
  const format = ['wav', 'mp3', 'm4a', 'flac', 'ogg', 'webm', 'aac'].includes(rawExtension) ? rawExtension : 'webm';
  const errors: string[] = [];

  for (const settings of providers) {
    try {
      if (settings.provider === 'openrouter') {
        // OpenRouter's audio endpoint accepts base64 JSON input_audio.
        const baseURL = (settings.baseURL || 'https://openrouter.ai/api/v1').replace(/\\/$/, '');
        const response = await fetch(`${baseURL}/audio/transcriptions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${settings.apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.APP_URL || 'http://localhost:5173',
            'X-OpenRouter-Title': 'English Remote Bootcamp',
          },
          body: JSON.stringify({
            model: settings.transcriptionModel,
            input_audio: { data: req.file.buffer.toString('base64'), format },
          }),
        });
        const payload = await response.json().catch(() => ({})) as { text?: string; error?: { message?: string } };
        if (!response.ok) {
          const error = new Error(payload.error?.message || 'OpenRouter transcription failed.') as Error & { status?: number };
          error.status = response.status >= 400 && response.status < 600 ? response.status : 502;
          throw error;
        }
        return res.json({ text: payload.text || '', provider: settings.provider, model: settings.transcriptionModel });
      }

      // Groq and OpenAI use the OpenAI-compatible multipart transcription API.
      const client = getOpenAI(settings);
      const audioFile = await toFile(req.file.buffer, req.file.originalname || 'speech.webm', { type: req.file.mimetype || 'audio/webm' });
      const result = await client.audio.transcriptions.create({
        file: audioFile,
        model: settings.transcriptionModel,
        prompt: 'Transcribe the learner speaking English. Keep the exact words and punctuation. Do not translate. The topic may include web development, JavaScript, HTML, CSS, APIs, bugs, and remote work.',
      });
      return res.json({ text: result.text, provider: settings.provider, model: settings.transcriptionModel });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${settings.provider}: ${message}`);
    }
  }

  const error = new Error(`All configured transcription providers failed: ${errors.join(' | ')}`) as Error & { status?: number };
  error.status = 502;
  next(error);
});

app.post('/api/tutor/realtime-token', async (req, res, next) => {
  if ((process.env.AI_PROVIDER || 'openrouter').toLowerCase() !== 'openai' || !process.env.OPENAI_API_KEY) {
    return res.status(409).json({ error: 'Live Realtime voice is an optional OpenAI feature. The default OpenRouter setup uses free turn-based voice practice with microphone transcription and browser speech.' });
  }
  const parsed = z.object({ sessionId: z.string().uuid() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Sesi percakapan tidak valid.' });
  const session = db.data.sessions.find((item) => item.id === parsed.data.sessionId);
  if (!session) return res.status(404).json({ error: 'Sesi percakapan tidak ditemukan.' });
  try {
    getOpenAI(); // Fail early with a useful message when the server key is missing.
    const response = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        expires_after: { anchor: 'created_at', seconds: 600 },
        session: {
          type: 'realtime',
          model: process.env.OPENAI_REALTIME_MODEL || 'gpt-realtime-2.1',
          instructions: buildRealtimeTutorInstructions({
            level: db.data.profile.level,
            mode: session.mode,
            scenario: session.scenario,
          }),
          audio: {
            input: { turn_detection: { type: 'semantic_vad' } },
            output: { voice: process.env.OPENAI_REALTIME_VOICE || 'marin' },
          },
        },
      }),
    });
    const payload = await response.json().catch(() => ({})) as { value?: string; expires_at?: number; error?: { message?: string } };
    if (!response.ok || !payload.value) {
      const error = new Error(payload.error?.message || 'Gagal membuat token percakapan realtime.') as Error & { status?: number };
      error.status = response.status >= 400 && response.status < 600 ? response.status : 502;
      throw error;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.json({ value: payload.value, expiresAt: payload.expires_at, model: process.env.OPENAI_REALTIME_MODEL || 'gpt-realtime-2.1' });
  } catch (error) { next(error); }
});

app.post('/api/tutor/writing', async (req, res, next) => {
  const parsed = z.object({ text: z.string().trim().min(5).max(5000), goal: z.string().trim().max(200).default('Professional workplace writing'), level: z.string().max(40).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Tulisan minimal 5 karakter dan maksimal 5.000 karakter.' });
  try {
    const feedback = await createWritingFeedback(parsed.data.text, parsed.data.goal, parsed.data.level || db.data.profile.level);
    const entry = { id: randomUUID(), original: parsed.data.text, goal: parsed.data.goal, feedback, createdAt: new Date().toISOString() };
    db.data.writing.unshift(entry);
    await persist();
    res.json({ entry });
  } catch (error) { next(error); }
});

app.get('/api/writing', (_req, res) => res.json({ entries: db.data.writing.slice(0, 30) }));

const distPath = path.resolve(process.cwd(), 'dist');
if (existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const err = error as Error & { status?: number; code?: string };
  console.error('[api-error]', err.message);
  if (err instanceof multer.MulterError) return res.status(400).json({ error: `Upload audio gagal: ${err.message}` });
  const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  const message = status === 500
    ? 'Terjadi kesalahan pada server atau layanan AI. Periksa konfigurasi API dan log terminal.'
    : err.message;
  res.status(status).json({ error: message });
});

app.listen(port, host, () => {
  console.log(`\nEnglish Remote Bootcamp API ready at http://${host}:${port}`);
  console.log(`OpenAI: ${process.env.OPENAI_API_KEY ? 'configured' : 'not configured (add OPENAI_API_KEY to .env)'}`);
});
