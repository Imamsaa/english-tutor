import OpenAI, { type ChatCompletionMessageParam } from 'openai';

type ProviderName = 'openrouter' | 'openai';

export function getAISettings() {
  const provider = (process.env.AI_PROVIDER || 'openrouter').toLowerCase() as ProviderName;
  if (provider !== 'openrouter' && provider !== 'openai') {
    throw new Error('AI_PROVIDER harus bernilai openrouter atau openai.');
  }
  const apiKey = provider === 'openrouter'
    ? process.env.OPENROUTER_API_KEY
    : process.env.OPENAI_API_KEY;
  const baseURL = provider === 'openrouter'
    ? (process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1')
    : undefined;
  const model = provider === 'openrouter'
    ? (process.env.OPENROUTER_TEXT_MODEL || 'openrouter/free')
    : (process.env.OPENAI_MODEL || 'gpt-4.1-mini');
  const transcriptionModel = provider === 'openrouter'
    ? (process.env.OPENROUTER_STT_MODEL || 'fish-audio/transcribe-2-pro:free')
    : (process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe');

  return { provider, apiKey, baseURL, model, transcriptionModel };
}

let cachedClient: OpenAI | null = null;
let cachedClientKey = '';

export function getOpenAI() {
  const config = getAISettings();
  if (!config.apiKey) {
    const variable = config.provider === 'openrouter' ? 'OPENROUTER_API_KEY' : 'OPENAI_API_KEY';
    const error = new Error(`${variable} belum diatur. Salin .env.example menjadi .env lalu isi API key.`);
    (error as Error & { status?: number }).status = 503;
    throw error;
  }

  const cacheKey = `${config.provider}:${config.apiKey}:${config.baseURL || 'default'}`;
  if (!cachedClient || cachedClientKey !== cacheKey) {
    cachedClient = new OpenAI({
      apiKey: config.apiKey,
      ...(config.baseURL ? { baseURL: config.baseURL } : {}),
      ...(config.provider === 'openrouter' ? {
        defaultHeaders: {
          'HTTP-Referer': process.env.APP_URL || 'http://localhost:5173',
          'X-Title': 'English Remote Bootcamp',
        },
      } : {}),
    });
    cachedClientKey = cacheKey;
  }
  return cachedClient;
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

export async function createTutorReply(messages: Array<{ role: 'user' | 'assistant'; content: string }>, options: { level?: string; mode?: string; scenario?: string; focus?: string }) {
  const client = getOpenAI();
  const config = getAISettings();
  const input: ChatCompletionMessageParam[] = [
    { role: 'system', content: buildTutorInstructions(options) },
    ...messages.slice(-24).map((message) => ({ role: message.role, content: message.content } as ChatCompletionMessageParam)),
  ];

  const response = await client.chat.completions.create({
    model: config.model,
    messages: input,
    max_tokens: 450,
  });
  const content = response.choices[0]?.message?.content;
  const text = typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.map((part) => part.type === 'text' ? part.text : '').join('')
      : '';
  if (!text.trim()) throw new Error('AI provider returned an empty tutor response.');
  return { text, model: response.model || config.model };
}

export async function createWritingFeedback(text: string, goal: string, level: string) {
  const client = getOpenAI();
  const config = getAISettings();
  const response = await client.chat.completions.create({
    model: config.model,
    messages: [
      {
        role: 'system',
        content: `You are an English writing teacher for an Indonesian learner at ${level}. Give actionable corrections without rewriting away the learner's meaning. Respond in this exact order: 1) "Corrected version" with a polished but level-appropriate version; 2) "What to improve" with up to 3 concise bullet points in Indonesian; 3) "Useful phrase" with one alternative phrase. Be encouraging and explain why changes matter. The writing goal is: ${goal}.`,
      },
      { role: 'user', content: text },
    ],
    max_tokens: 650,
  });
  const content = response.choices[0]?.message?.content;
  const feedback = typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.map((part) => part.type === 'text' ? part.text : '').join('')
      : '';
  if (!feedback.trim()) throw new Error('AI provider returned empty writing feedback.');
  return feedback;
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
