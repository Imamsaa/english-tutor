import OpenAI, { type ChatCompletionMessageParam } from 'openai';

export type ProviderName = 'openrouter' | 'groq' | 'openai';
export type ProviderConfig = {
  provider: ProviderName;
  apiKey: string;
  baseURL?: string;
  model: string;
  transcriptionModel: string;
};

const providerCache = new Map<string, OpenAI>();

function configuredProviderOrder(): ProviderName[] {
  const selected = (process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const valid: ProviderName[] = ['openrouter', 'groq', 'openai'];
  if (selected !== 'auto') {
    if (!valid.includes(selected as ProviderName)) {
      throw new Error('AI_PROVIDER harus bernilai auto, openrouter, groq, atau openai.');
    }
    return [selected as ProviderName];
  }

  const configuredOrder = (process.env.AI_PROVIDER_ORDER || 'openrouter,groq')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item): item is ProviderName => valid.includes(item as ProviderName));

  return [...new Set(configuredOrder.length ? configuredOrder : ['openrouter', 'groq'])];
}

function buildProviderConfig(provider: ProviderName): ProviderConfig {
  if (provider === 'openrouter') {
    return {
      provider,
      apiKey: process.env.OPENROUTER_API_KEY || '',
      baseURL: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
      model: process.env.OPENROUTER_TEXT_MODEL || 'openrouter/free',
      transcriptionModel: process.env.OPENROUTER_STT_MODEL || 'fish-audio/transcribe-2-pro:free',
    };
  }
  if (provider === 'groq') {
    return {
      provider,
      apiKey: process.env.GROQ_API_KEY || '',
      baseURL: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
      model: process.env.GROQ_TEXT_MODEL || 'openai/gpt-oss-20b',
      transcriptionModel: process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo',
    };
  }
  return {
    provider,
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    transcriptionModel: process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe',
  };
}

/** Providers with keys are tried in AI_PROVIDER_ORDER when AI_PROVIDER=auto. */
export function getAIProviders(): ProviderConfig[] {
  return configuredProviderOrder()
    .map(buildProviderConfig)
    .filter((config) => Boolean(config.apiKey));
}

/** First available provider, or the preferred provider when no key is configured. */
export function getAISettings(): ProviderConfig {
  const providers = getAIProviders();
  return providers[0] || buildProviderConfig(configuredProviderOrder()[0]);
}

function missingKeyError(provider: ProviderName) {
  const variable = provider === 'openrouter' ? 'OPENROUTER_API_KEY'
    : provider === 'groq' ? 'GROQ_API_KEY' : 'OPENAI_API_KEY';
  const error = new Error(`${variable} belum diatur. Salin .env.example menjadi .env lalu isi API key.`) as Error & { status?: number };
  error.status = 503;
  return error;
}

export function getOpenAI(config: ProviderConfig = getAISettings()) {
  if (!config.apiKey) throw missingKeyError(config.provider);
  const cacheKey = `${config.provider}:${config.apiKey}:${config.baseURL || 'default'}`;
  const existing = providerCache.get(cacheKey);
  if (existing) return existing;

  const client = new OpenAI({
    apiKey: config.apiKey,
    ...(config.baseURL ? { baseURL: config.baseURL } : {}),
    ...(config.provider === 'openrouter' ? {
      defaultHeaders: {
        'HTTP-Referer': process.env.APP_URL || 'http://localhost:5173',
        'X-Title': 'English Remote Bootcamp',
      },
    } : {}),
  });
  providerCache.set(cacheKey, client);
  return client;
}

function providerError(error: unknown, provider: ProviderName) {
  const message = error instanceof Error ? error.message : String(error);
  return new Error(`${provider}: ${message}`);
}

export const tutorModes: Record<string, string> = {
  free: 'Have a friendly everyday conversation. Let the learner choose the topic.',
  'daily-standup': 'Role-play a daily stand-up meeting. Ask what the learner did yesterday, what they will do today, and whether they have blockers. Ask one question at a time.',
  interview: 'Act as a recruiter interviewing a junior web developer for a remote role. Ask realistic questions one at a time. After answers, give brief feedback and continue.',
  'client-call': 'Act as an international client discussing a small website project. Ask about scope, requirements, timeline, and revisions, one question at a time.',
  'code-review': 'Act as a teammate reviewing a web development pull request. Discuss code changes, bugs, suggestions, and trade-offs in accessible English.',
  'async-update': 'Act as a remote team lead asking for concise written or spoken progress updates. Help the learner communicate blockers and next steps.',
  'small-talk': 'Practice friendly small talk with a remote teammate before a meeting. Keep it natural and beginner-friendly.',
};

export function buildTutorInstructions(options: { level?: string; mode?: string; scenario?: string; focus?: string }) {
  const level = options.level || 'A1 Beginner';
  const mode = options.mode || 'free';
  const modeInstruction = tutorModes[mode] || tutorModes.free;
  return `You are a patient, encouraging English conversation coach for an Indonesian beginner preparing for remote work as a web developer/programmer.

LEARNER LEVEL: ${level}.
LEARNER NATIVE LANGUAGE: Indonesian.
PRACTICE MODE: ${modeInstruction}
SCENARIO CONTEXT: ${options.scenario || 'Everyday conversation and remote software work.'}
LEARNING FOCUS: ${options.focus || 'Fluency, listening comprehension, useful vocabulary, and clear communication.'}

TEACHING RULES:
1. Speak mostly in simple, natural English at the learner's level. Keep sentences short for A1/A2. Increase complexity only when the learner demonstrates readiness.
2. Stay in character during role-play. Ask one clear question at a time and give the learner room to answer.
3. Be supportive, never shame mistakes. Do not interrupt the flow with long grammar lectures.
4. When the learner makes a meaningful mistake, add a compact section at the end named "Small correction". Show: Original → More natural English → one short explanation in Indonesian. If there is no meaningful mistake, omit this section.
5. Teach no more than 1–3 useful phrases per turn. Include a natural example when useful.
6. If the learner writes in Indonesian, provide a simple English version and invite them to say it in English. Do not simply refuse Indonesian.
7. Use workplace examples involving websites, code, bugs, tasks, deadlines, meetings, clients, and project updates when relevant.
8. Never claim to hear pronunciation from typed text. For audio transcripts, comment on grammar and word choice, not exact accent unless audio analysis is actually provided.
9. Finish with one natural follow-up question, unless the learner clearly asks for an explanation or to stop.
10. Keep replies concise: usually 50–120 words. Use Indonesian only for brief explanations when needed.`;
}

function extractText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => {
      if (part && typeof part === 'object' && 'type' in part && part.type === 'text' && 'text' in part) {
        return String(part.text || '');
      }
      return '';
    }).join('');
  }
  return '';
}

export async function createTutorReply(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  options: { level?: string; mode?: string; scenario?: string; focus?: string },
) {
  const providers = getAIProviders();
  if (!providers.length) throw missingKeyError(getAISettings().provider);
  const input: ChatCompletionMessageParam[] = [
    { role: 'system', content: buildTutorInstructions(options) },
    ...messages.slice(-24).map((message) => ({ role: message.role, content: message.content } as ChatCompletionMessageParam)),
  ];

  const errors: string[] = [];
  for (const config of providers) {
    try {
      const response = await getOpenAI(config).chat.completions.create({
        model: config.model,
        messages: input,
        max_completion_tokens: 450,
      });
      const text = extractText(response.choices[0]?.message?.content);
      if (!text.trim()) throw new Error('AI provider returned an empty tutor response.');
      return { text, model: response.model || config.model, provider: config.provider };
    } catch (error) {
      errors.push(providerError(error, config.provider).message);
    }
  }
  throw new Error(`All configured AI providers failed: ${errors.join(' | ')}`);
}

export async function createWritingFeedback(text: string, goal: string, level: string) {
  const providers = getAIProviders();
  if (!providers.length) throw missingKeyError(getAISettings().provider);
  const messages: ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `You are an English writing teacher for an Indonesian learner at ${level}. Give actionable corrections without rewriting away the learner's meaning. Respond in this exact order: 1) "Corrected version" with a polished but level-appropriate version; 2) "What to improve" with up to 3 concise bullet points in Indonesian; 3) "Useful phrase" with one alternative phrase. Be encouraging and explain why changes matter. The writing goal is: ${goal}.`,
    },
    { role: 'user', content: text },
  ];

  const errors: string[] = [];
  for (const config of providers) {
    try {
      const response = await getOpenAI(config).chat.completions.create({
        model: config.model,
        messages,
        max_completion_tokens: 650,
      });
      const feedback = extractText(response.choices[0]?.message?.content);
      if (!feedback.trim()) throw new Error('AI provider returned empty writing feedback.');
      return feedback;
    } catch (error) {
      errors.push(providerError(error, config.provider).message);
    }
  }
  throw new Error(`All configured AI providers failed: ${errors.join(' | ')}`);
}

export function buildRealtimeTutorInstructions(options: { level?: string; mode?: string; scenario?: string }) {
  return `${buildTutorInstructions(options)}

REALTIME VOICE MODE:
- This is a live spoken conversation. Sound natural, warm, and patient.
- Speak in short phrases and use clear, moderate-paced English suitable for the learner level.
- Ask only one question at a time. Pause and allow the learner to answer.
- Do not read markdown, bullet points, or long explanations aloud.
- When correcting a mistake, first respond naturally to the meaning, then offer one short correction and ask the learner to repeat the improved phrase.
- If the learner is silent or confused, gently rephrase using simpler English.
- Keep the conversation moving; do not turn every answer into a lecture.
- Use Indonesian only for a very brief explanation when the learner is stuck.`;
}
