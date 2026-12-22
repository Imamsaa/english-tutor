import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';

export type ChatRole = 'user' | 'assistant';
export interface ChatMessage { id: string; role: ChatRole; content: string; createdAt: string; }
export interface Profile {
  name: string;
  level: string;
  targetRole: string;
  dailyGoalMinutes: number;
  startDate: string;
  nativeLanguage: string;
}
export interface StudyLog { day: number; completed: boolean; minutes: number; updatedAt: string; }
export interface VocabItem {
  id: string; term: string; meaning: string; example: string; note: string;
  interval: number; repetitions: number; ease: number; dueAt: string;
  lastReviewed: string | null; createdAt: string;
}
export interface ChatSession {
  id: string; title: string; mode: string; scenario: string;
  messages: ChatMessage[]; createdAt: string; updatedAt: string;
}
export interface WritingEntry {
  id: string; original: string; goal: string; feedback: string; createdAt: string;
}
export interface Database {
  profile: Profile;
  studyLogs: StudyLog[];
  vocab: VocabItem[];
  sessions: ChatSession[];
  writing: WritingEntry[];
}

const starterWords: Array<Pick<VocabItem, 'term' | 'meaning' | 'example'>> = [
  { term: 'deadline', meaning: 'batas waktu', example: 'The deadline is Friday.' },
  { term: 'task', meaning: 'tugas', example: 'I have three tasks to finish today.' },
  { term: 'update', meaning: 'pembaruan / memberi kabar terbaru', example: 'I will send you an update this afternoon.' },
  { term: 'issue', meaning: 'masalah / kendala', example: 'I found an issue in the login feature.' },
  { term: 'fix', meaning: 'memperbaiki', example: 'I am trying to fix the bug.' },
  { term: 'available', meaning: 'tersedia / bisa dihubungi', example: 'Are you available for a quick call?' },
  { term: 'review', meaning: 'meninjau / memeriksa', example: 'Could you review my code?' },
  { term: 'requirement', meaning: 'persyaratan / kebutuhan', example: 'Let me check the project requirements.' },
  { term: 'feature', meaning: 'fitur', example: 'The search feature is ready.' },
  { term: 'improve', meaning: 'meningkatkan / memperbaiki', example: 'I want to improve my English.' },
  { term: 'schedule', meaning: 'jadwal / menjadwalkan', example: 'Can we schedule a meeting?' },
  { term: 'estimate', meaning: 'perkiraan / memperkirakan', example: 'I estimate it will take two hours.' },
  { term: 'feedback', meaning: 'umpan balik / masukan', example: 'Thank you for your feedback.' },
  { term: 'progress', meaning: 'kemajuan / perkembangan', example: 'Here is my progress on the project.' },
  { term: 'clarify', meaning: 'memperjelas', example: 'Could you clarify the last requirement?' },
  { term: 'deploy', meaning: 'menerapkan / merilis aplikasi', example: 'I plan to deploy the website tomorrow.' },
  { term: 'debug', meaning: 'mencari dan memperbaiki bug', example: 'I need to debug this function.' },
  { term: 'client', meaning: 'klien', example: 'The client requested a small change.' },
  { term: 'remote', meaning: 'jarak jauh', example: 'I am looking for a remote position.' },
  { term: 'collaborate', meaning: 'berkolaborasi', example: 'I enjoy collaborating with a small team.' },
];

const now = new Date().toISOString();
const initialData: Database = {
  profile: {
    name: 'English Learner', level: 'A1 Beginner', targetRole: 'Web Developer / Programmer',
    dailyGoalMinutes: 240, startDate: new Date().toISOString().slice(0, 10), nativeLanguage: 'Indonesian',
  },
  studyLogs: [],
  vocab: starterWords.map((item, index) => ({
    id: `starter-${index + 1}`, ...item, note: '', interval: 0, repetitions: 0, ease: 2.5,
    dueAt: now, lastReviewed: null, createdAt: now,
  })),
  sessions: [],
  writing: [],
};

const dataDir = path.resolve(process.cwd(), 'server/data');
const dbFile = path.join(dataDir, 'db.json');
await mkdir(dataDir, { recursive: true });
const adapter = new JSONFile<Database>(dbFile);
export const db = new Low<Database>(adapter, structuredClone(initialData));
await db.read();
if (!db.data) db.data = structuredClone(initialData);
if (!Array.isArray(db.data.vocab)) db.data.vocab = structuredClone(initialData.vocab);
if (!Array.isArray(db.data.studyLogs)) db.data.studyLogs = [];
if (!Array.isArray(db.data.sessions)) db.data.sessions = [];
if (!Array.isArray(db.data.writing)) db.data.writing = [];
await db.write();

export async function persist() { await db.write(); }
