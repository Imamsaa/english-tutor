import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, AudioLines, BookOpen, BookmarkPlus, Brain,
  BriefcaseBusiness, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  Clock3, Code2, Download, ExternalLink, FileText, Flame, GraduationCap, Headphones,
  Keyboard, LayoutDashboard, LoaderCircle, LockKeyhole, LogOut, Menu, MessageCircle,
  Mic, MicOff, MoreHorizontal, Plus, RefreshCw, Send, Settings, Sparkles, Square,
  Target, Trash2, Trophy, Volume2, WandSparkles, X, Zap, Phone, PhoneOff,
} from 'lucide-react';
import { api, ApiError, jsonBody } from './lib/api';
import { curriculum, phaseInfo, type DayLesson } from './data/curriculum';

type Page = 'overview' | 'plan' | 'conversation' | 'vocabulary' | 'writing' | 'resources' | 'settings';
type Health = { ok: boolean; aiConfigured: boolean; model: string; provider?: 'openrouter' | 'groq' | 'openai'; providers?: Array<'openrouter' | 'groq' | 'openai'>; providerMode?: string; voiceMode?: 'turn-based' | 'realtime'; requiresPassword: boolean };
type Profile = { name: string; level: string; targetRole: string; dailyGoalMinutes: number; startDate: string; nativeLanguage: string };
type StudyLog = { day: number; completed: boolean; minutes: number; updatedAt: string };
type VocabItem = { id: string; term: string; meaning: string; example: string; note: string; interval: number; repetitions: number; ease: number; dueAt: string; lastReviewed: string | null; createdAt: string };
type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string };
type ChatSession = { id: string; title: string; mode: string; scenario: string; messages: ChatMessage[]; createdAt: string; updatedAt: string };
type SpeechRecognitionResultLike = { isFinal: boolean; 0: { transcript: string } };
type SpeechRecognitionEventLike = { resultIndex: number; results: ArrayLike<SpeechRecognitionResultLike> };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
type Bootstrap = { profile: Profile; studyLogs: StudyLog[]; vocabDue: number; vocabCount: number; completedDays: number; totalMinutes: number; sessions: Array<{ id: string; title: string; mode: string; updatedAt: string; messageCount: number }>; writingCount: number };

const navItems: Array<{ id: Page; label: string; icon: typeof LayoutDashboard; group: string }> = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, group: 'LEARN' },
  { id: 'plan', label: '90-Day Roadmap', icon: GraduationCap, group: 'LEARN' },
  { id: 'conversation', label: 'AI Conversation', icon: MessageCircle, group: 'PRACTICE' },
  { id: 'vocabulary', label: 'Vocabulary Lab', icon: Brain, group: 'PRACTICE' },
  { id: 'writing', label: 'Writing Coach', icon: FileText, group: 'PRACTICE' },
  { id: 'resources', label: 'Learning Resources', icon: BookOpen, group: 'LIBRARY' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'SYSTEM' },
];

const modeOptions = [
  { id: 'free', label: 'Free conversation', description: 'Casual conversation with a friendly tutor.' },
  { id: 'daily-standup', label: 'Daily stand-up', description: 'Yesterday, today, blockers, and team updates.' },
  { id: 'interview', label: 'Job interview', description: 'Junior developer interview simulation.' },
  { id: 'client-call', label: 'Client call', description: 'Discuss a website project with a client.' },
  { id: 'code-review', label: 'Code review', description: 'Discuss code, bugs, and suggestions.' },
  { id: 'async-update', label: 'Async work update', description: 'Write or say concise progress updates.' },
  { id: 'small-talk', label: 'Small talk', description: 'Build confidence in informal work chats.' },
];

function formatHours(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (!hours) return `${mins}m`;
  return mins ? `${hours}h ${mins}m` : `${hours}h`;
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(value));
}
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 11) return 'Good morning';
  if (hour < 15) return 'Good afternoon';
  if (hour < 19) return 'Good evening';
  return 'Good night';
}
function getDueWords(items: VocabItem[]) {
  return items.filter((item) => new Date(item.dueAt).getTime() <= Date.now());
}
function speakText(text: string) {
  if (!('speechSynthesis' in window) || !text.trim()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.88;
  utterance.pitch = 1;
  const voice = window.speechSynthesis.getVoices().find((item) => /^en(-|_)/i.test(item.lang));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

export default function App() {
  const [page, setPage] = useState<Page>('overview');
  const [health, setHealth] = useState<Health | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  const [vocab, setVocab] = useState<VocabItem[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [writingEntries, setWritingEntries] = useState<Array<{ id: string; original: string; goal: string; feedback: string; createdAt: string }>>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [selectedDay, setSelectedDay] = useState(1);
  const [showAllDays, setShowAllDays] = useState(false);
  const [minuteInput, setMinuteInput] = useState('30');
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerDuration, setTimerDuration] = useState(25);
  const [saving, setSaving] = useState(false);

  const refreshCore = useCallback(async () => {
    const [bootstrap, vocabulary, sessionResult, writing] = await Promise.all([
      api<Bootstrap>('/bootstrap'), api<{ items: VocabItem[] }>('/vocab'),
      api<{ sessions: ChatSession[] }>('/sessions'), api<{ entries: typeof writingEntries }>('/writing'),
    ]);
    setProfile(bootstrap.profile);
    setStudyLogs(bootstrap.studyLogs);
    setVocab(vocabulary.items);
    setSessions(sessionResult.sessions);
    setWritingEntries(writing.entries);
  }, []);

  useEffect(() => {
    let active = true;
    api<Health>('/health').then((data) => {
      if (!active) return;
      setHealth(data);
      if (!data.requiresPassword || sessionStorage.getItem('erb-app-password')) setAuthenticated(true);
      setLoading(false);
    }).catch((error) => {
      if (active) { setLoadError(error instanceof Error ? error.message : 'API tidak dapat dihubungi.'); setLoading(false); }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    setLoading(true);
    refreshCore().catch((error) => {
      if (active) setLoadError(error instanceof Error ? error.message : 'Gagal memuat data.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [authenticated, refreshCore]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!timerRunning) return;
    const timer = window.setInterval(() => setTimerSeconds((seconds) => {
      if (seconds <= 1) { setTimerRunning(false); setToast('Focus session complete. Log your study time!'); return 0; }
      return seconds - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [timerRunning]);

  const firstIncomplete = useMemo(() => {
    const completed = new Set(studyLogs.filter((log) => log.completed).map((log) => log.day));
    return curriculum.find((lesson) => !completed.has(lesson.day))?.day ?? 90;
  }, [studyLogs]);
  const currentLesson = curriculum.find((lesson) => lesson.day === selectedDay) || curriculum[0];
  const completedCount = studyLogs.filter((log) => log.completed).length;
  const totalMinutes = studyLogs.reduce((sum, log) => sum + log.minutes, 0);
  const dueVocab = getDueWords(vocab);
  const weekProgress = (week: number) => studyLogs.filter((log) => log.completed && Math.ceil(log.day / 7) === week).length;

  const movePage = (target: Page) => { setPage(target); setMobileMenuOpen(false); };

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setPasswordError('');
    try {
      await api('/access/verify', { method: 'POST', body: jsonBody({ password }) });
      sessionStorage.setItem('erb-app-password', password);
      setAuthenticated(true);
    } catch (error) { setPasswordError(error instanceof Error ? error.message : 'Password salah.'); }
  }

  async function saveStudyMinutes(minutes: number) {
    if (!Number.isFinite(minutes) || minutes <= 0) return;
    try {
      const response = await api<{ studyLogs: StudyLog[] }>('/progress/day', { method: 'POST', body: jsonBody({ day: firstIncomplete, minutes }) });
      setStudyLogs(response.studyLogs);
      setToast(`${minutes} study minutes saved.`);
    } catch (error) { setToast(error instanceof Error ? error.message : 'Could not save minutes.'); }
  }

  async function updateDay(day: number, completed: boolean) {
    try {
      const response = await api<{ studyLogs: StudyLog[] }>('/progress/day', { method: 'POST', body: jsonBody({ day, completed }) });
      setStudyLogs(response.studyLogs);
      setToast(completed ? `Day ${day} completed. Keep going!` : `Day ${day} reopened.`);
    } catch (error) { setToast(error instanceof Error ? error.message : 'Could not update progress.'); }
  }

  async function createSession(mode: string, scenario: string) {
    try {
      const result = await api<{ session: ChatSession }>('/sessions', { method: 'POST', body: jsonBody({ mode, scenario }) });
      setSessions((previous) => [result.session, ...previous]);
      movePage('conversation');
      return result.session;
    } catch (error) { setToast(error instanceof Error ? error.message : 'Could not create a session.'); return null; }
  }

  async function handleSaveProfile(updated: Partial<Profile>) {
    setSaving(true);
    try {
      const result = await api<{ profile: Profile }>('/profile', { method: 'PATCH', body: jsonBody(updated) });
      setProfile(result.profile);
      setToast('Profile saved.');
    } catch (error) { setToast(error instanceof Error ? error.message : 'Could not save profile.'); }
    finally { setSaving(false); }
  }

  const pageTitle = navItems.find((item) => item.id === page)?.label || 'Dashboard';

  if (loading && !health) return <div className="app-loading"><div className="brand-mark"><GraduationCap size={26}/></div><LoaderCircle className="spin" size={22}/><span>Preparing your learning space…</span></div>;
  if (loadError && !health) return <div className="center-state"><div className="empty-icon"><Activity/></div><h2>Cannot connect to the learning API</h2><p>{loadError}</p><p className="muted">Start the project with <code>npm run dev</code>.</p></div>;
  if (health?.requiresPassword && !authenticated) return <div className="auth-screen"><form className="auth-card" onSubmit={handleLogin}><div className="brand-mark large"><GraduationCap/></div><span className="eyebrow">PERSONAL LEARNING WORKSPACE</span><h1>Welcome back.</h1><p>Enter your app password to open your English bootcamp.</p><label>Application password<input type="password" autoFocus value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter password"/></label>{passwordError && <div className="error-text">{passwordError}</div>}<button className="btn primary full" type="submit"><LockKeyhole size={16}/> Unlock workspace</button></form></div>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><GraduationCap size={22}/></div><div><strong>English<span>Bootcamp</span></strong><small>REMOTE READY · 90 DAYS</small></div><button className="icon-button mobile-close" onClick={() => setMobileMenuOpen(false)}><X size={18}/></button></div>
      <div className="profile-mini"><div className="avatar">{(profile?.name || 'E').slice(0, 1).toUpperCase()}</div><div className="profile-copy"><strong>{profile?.name || 'English Learner'}</strong><span>{profile?.level || 'A1 Beginner'}</span></div><ChevronDown size={15}/></div>
      <nav className="main-nav">
        {['LEARN', 'PRACTICE', 'LIBRARY', 'SYSTEM'].map((group) => <div className="nav-group" key={group}><div className="nav-heading">{group}</div>{navItems.filter((item) => item.group === group).map((item) => <button key={item.id} className={`nav-link ${page === item.id ? 'active' : ''}`} onClick={() => movePage(item.id)}><item.icon size={17}/><span>{item.label}</span>{item.id === 'vocabulary' && dueVocab.length > 0 && <em>{dueVocab.length}</em>}</button>)}</div>)}
      </nav>
      <div className="sidebar-bottom"><div className="streak-card"><div className="streak-icon"><Flame size={17}/></div><div><strong>{completedCount} / 90 days</strong><span>Learning progress</span></div><div className="streak-line"><div style={{ width: `${completedCount / 90 * 100}%` }}/></div></div><div className="sidebar-footer"><span className="api-dot"/> {health?.aiConfigured ? 'AI tutor connected' : 'AI key not configured'}<button title="Open settings" onClick={() => movePage('settings')}><Settings size={15}/></button></div></div>
    </aside>
    {mobileMenuOpen && <button className="mobile-backdrop" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileMenuOpen(true)}><Menu size={20}/></button><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><strong>{pageTitle}</strong></div></div><div className="topbar-right"><span className="today-date">{new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date())}</span><div className="topbar-avatar">{(profile?.name || 'E').slice(0, 1).toUpperCase()}</div></div></header>
      <div className="page-content">
        {page === 'overview' && <Dashboard profile={profile} completedCount={completedCount} totalMinutes={totalMinutes} dueCount={dueVocab.length} writingCount={writingEntries.length} sessions={sessions} studyLogs={studyLogs} currentLesson={curriculum.find((lesson) => lesson.day === firstIncomplete) || curriculum[89]} firstIncomplete={firstIncomplete} onNavigate={movePage} onCreateSession={createSession} onComplete={() => updateDay(firstIncomplete, true)} onSaveMinutes={saveStudyMinutes} timerRunning={timerRunning} setTimerRunning={setTimerRunning} timerSeconds={timerSeconds} setTimerSeconds={setTimerSeconds} timerDuration={timerDuration} setTimerDuration={setTimerDuration} minuteInput={minuteInput} setMinuteInput={setMinuteInput}/>} 
        {page === 'plan' && <StudyPlan selectedDay={selectedDay} setSelectedDay={setSelectedDay} showAllDays={showAllDays} setShowAllDays={setShowAllDays} studyLogs={studyLogs} onComplete={updateDay} />}
        {page === 'conversation' && <ConversationPage sessions={sessions} profile={profile} health={health} onSessionsChange={setSessions} onCreateSession={createSession} onToast={setToast} />}
        {page === 'vocabulary' && <VocabularyPage items={vocab} onItemsChange={setVocab} onToast={setToast}/>} 
        {page === 'writing' && <WritingPage profile={profile} entries={writingEntries} onEntriesChange={setWritingEntries} onToast={setToast}/>} 
        {page === 'resources' && <ResourcesPage onNavigate={movePage}/>} 
        {page === 'settings' && <SettingsPage profile={profile} health={health} onSave={handleSaveProfile} saving={saving} onLogout={() => { sessionStorage.removeItem('erb-app-password'); setAuthenticated(false); setPassword(''); }}/>} 
      </div>
      <footer className="app-footer"><span>ENGLISH REMOTE BOOTCAMP</span><span>Build confidence through daily practice.</span><span>LOCAL LEARNING DATA</span></footer>
    </main>
    {toast && <div className="toast"><Check size={16}/>{toast}<button onClick={() => setToast('')}><X size={14}/></button></div>}
  </div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

function Dashboard(props: {
  profile: Profile | null; completedCount: number; totalMinutes: number; dueCount: number; writingCount: number;
  sessions: Array<{ id: string; title: string; mode: string; updatedAt: string; messageCount?: number; messages?: ChatMessage[] }>; studyLogs: StudyLog[]; currentLesson: DayLesson; firstIncomplete: number;
  onNavigate: (page: Page) => void; onCreateSession: (mode: string, scenario: string) => Promise<ChatSession | null>;
  onComplete: () => void; onSaveMinutes: (minutes: number) => void; timerRunning: boolean; setTimerRunning: (value: boolean) => void;
  timerSeconds: number; setTimerSeconds: (value: number) => void; timerDuration: number; setTimerDuration: (value: number) => void;
  minuteInput: string; setMinuteInput: (value: string) => void;
}) {
  const { profile, completedCount, totalMinutes, dueCount, writingCount, sessions, studyLogs, currentLesson } = props;
  const progress = completedCount / 90 * 100;
  const [showQuickLog, setShowQuickLog] = useState(false);
  const lastSeven = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (6 - index));
    const total = studyLogs.filter((log) => new Date(log.updatedAt).toDateString() === date.toDateString()).reduce((sum, log) => sum + log.minutes, 0);
    return { label: new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date), minutes: total };
  });
  const maxMinutes = Math.max(60, ...lastSeven.map((day) => day.minutes));
  const timerLabel = `${String(Math.floor(props.timerSeconds / 60)).padStart(2, '0')}:${String(props.timerSeconds % 60).padStart(2, '0')}`;

  return <>
    <PageHeading eyebrow="YOUR LEARNING OVERVIEW" title={`${getGreeting()}, ${profile?.name?.split(' ')[0] || 'learner'}.`} description="Small, consistent practice is how your English becomes work-ready." action={<button className="btn subtle" onClick={() => props.onNavigate('plan')}><CalendarIcon/> View learning plan</button>}/>
    <section className="hero-card"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={14}/> YOUR 90-DAY JOURNEY</div><h2>Build the confidence<br/>to work in English.</h2><p>From your first sentences to a remote-work conversation. One focused day at a time.</p><div className="hero-actions"><button className="btn light" onClick={() => props.onNavigate('plan')}>Continue Day {props.firstIncomplete} <ArrowRight size={16}/></button><button className="btn ghost-light" onClick={() => props.onCreateSession('free', 'A friendly beginner conversation about daily life and coding.')}>Practice with AI <MessageCircle size={15}/></button></div></div><div className="hero-visual"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-illustration"><div className="hero-illustration-top"><span/><span/><span/></div><div className="hero-illustration-screen"><div className="screen-line short"/><div className="screen-line"/><div className="screen-line medium"/><div className="screen-card"><AudioLines size={24}/><span>Speak with confidence</span></div></div></div><div className="floating-chip chip-a"><CheckCheck size={14}/> Daily practice</div><div className="floating-chip chip-b"><Zap size={14}/> Keep growing</div></div></section>
    <div className="stats-grid"><StatCard icon={<Trophy size={18}/>} label="Days completed" value={`${completedCount} / 90`} sub={`${Math.round(progress)}% of the roadmap`} color="blue"/><StatCard icon={<Clock3 size={18}/>} label="Study time" value={formatHours(totalMinutes)} sub="Logged learning time" color="violet"/><StatCard icon={<Brain size={18}/>} label="Words to review" value={String(dueCount)} sub="Spaced repetition queue" color="amber"/><StatCard icon={<FileText size={18}/>} label="Writing drafts" value={String(writingCount)} sub="Coach feedback saved" color="green"/></div>
    <div className="dashboard-grid"><div className="column-main"><section className="panel today-panel"><div className="panel-heading"><div><div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div><h3>Today's learning focus</h3></div><span className="day-pill">DAY {currentLesson.day}</span></div><div className="today-body"><div className="lesson-symbol"><GraduationCap size={26}/></div><div className="lesson-main"><div className="lesson-meta">WEEK {currentLesson.week} <span/> {currentLesson.phase}</div><h4>{currentLesson.title}</h4><p>{currentLesson.focus}</p><div className="lesson-detail-row"><span><BookOpen size={14}/> {currentLesson.grammar.split(',')[0]}</span><span><Target size={14}/> {currentLesson.outcome}</span></div><button className="btn primary" onClick={() => props.onNavigate('plan')}>Open today's lesson <ArrowRight size={15}/></button></div></div></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><div className="eyebrow">CONSISTENCY OVER INTENSITY</div><h3>Study activity</h3></div><span className="muted tiny">Last 7 days</span></div><div className="activity-chart">{lastSeven.map((day) => <div className="chart-day" key={day.label}><div className="chart-bar-wrap"><div className="chart-bar" style={{ height: `${Math.max(day.minutes ? 8 : 3, day.minutes / maxMinutes * 100)}%` }} title={`${day.minutes} minutes`}/></div><span>{day.label}</span></div>)}</div><div className="chart-legend"><span><i/> Study minutes logged</span><strong>{formatHours(totalMinutes)} total</strong></div></section>
      <section className="panel recent-panel"><div className="panel-heading"><div><div className="eyebrow">KEEP THE MOMENTUM</div><h3>Recent conversations</h3></div><button className="text-button" onClick={() => props.onNavigate('conversation')}>Open tutor <ArrowRight size={14}/></button></div>{sessions.length ? <div className="recent-list">{sessions.slice(0, 3).map((session) => <button key={session.id} className="recent-row" onClick={() => props.onNavigate('conversation')}><span className="recent-icon"><MessageCircle size={16}/></span><span className="recent-info"><strong>{session.title}</strong><small>{modeOptions.find((mode) => mode.id === session.mode)?.label || 'Conversation'} · {session.messageCount ?? session.messages?.length ?? 0} messages</small></span><span className="recent-date">{formatDate(session.updatedAt)}</span><ChevronRight size={15}/></button>)}</div> : <div className="empty-inline"><MessageCircle size={18}/><span>Your conversation history will appear here.</span><button className="text-button" onClick={() => props.onNavigate('conversation')}>Start one <ArrowRight size={13}/></button></div>}</section></div>
    <div className="column-side"><section className="panel timer-panel"><div className="panel-heading"><div><div className="eyebrow">FOCUS SESSION</div><h3>Study timer</h3></div><span className="timer-status"><i className={props.timerRunning ? 'live' : ''}/>{props.timerRunning ? 'RUNNING' : 'READY'}</span></div><div className="timer-circle"><div className="timer-inner"><strong>{timerLabel}</strong><span>FOCUS TIME</span></div></div><div className="timer-presets">{[15, 25, 45].map((duration) => <button key={duration} className={props.timerDuration === duration ? 'selected' : ''} disabled={props.timerRunning} onClick={() => { props.setTimerDuration(duration); props.setTimerSeconds(duration * 60); }}>{duration} min</button>)}</div><div className="timer-actions"><button className={`btn ${props.timerRunning ? 'danger-light' : 'primary'} full`} onClick={() => { if (props.timerRunning) { props.setTimerRunning(false); props.onSaveMinutes(Math.max(1, Math.floor((props.timerDuration * 60 - props.timerSeconds) / 60))); props.setTimerSeconds(props.timerDuration * 60); } else { if (props.timerSeconds === 0) props.setTimerSeconds(props.timerDuration * 60); props.setTimerRunning(true); } }}>{props.timerRunning ? <><Square size={15}/> Stop & log</> : <><Zap size={15}/> Start focus</>}</button><button className="icon-button timer-reset" title="Reset timer" onClick={() => { props.setTimerRunning(false); props.setTimerSeconds(props.timerDuration * 60); }}><RefreshCw size={15}/></button></div><button className="text-button centered" onClick={() => setShowQuickLog((value) => !value)}>Log time manually <ChevronDown size={14}/></button>{showQuickLog && <form className="quick-log" onSubmit={(event) => { event.preventDefault(); props.onSaveMinutes(Number(props.minuteInput)); setShowQuickLog(false); }}><input type="number" min="1" max="720" value={props.minuteInput} onChange={(event) => props.setMinuteInput(event.target.value)}/><span>minutes</span><button className="btn small primary" type="submit">Save</button></form>}</section>
      <section className="panel progress-panel"><div className="panel-heading"><div><div className="eyebrow">YOUR MILESTONE</div><h3>90-day progress</h3></div><strong className="progress-percent">{Math.round(progress)}%</strong></div><div className="progress-track"><div style={{ width: `${progress}%` }}/></div><div className="progress-caption"><span>{completedCount} days finished</span><span>90 days</span></div><div className="phase-mini-list">{phaseInfo.map((phase) => <div key={phase.name}><span className={`phase-dot ${phase.color}`}/><span>{phase.name}</span><strong>{studyLogs.filter((log) => log.completed && log.day >= phase.range[0] && log.day <= phase.range[1]).length}/{phase.range[1] - phase.range[0] + 1}</strong></div>)}</div></section>
      <section className="tip-card"><div className="tip-icon"><Sparkles size={16}/></div><div><strong>Today's reminder</strong><p>Don't wait until your English is perfect. Use the English you already know.</p></div></section></div></div>
  </>;
}

function CalendarIcon() { return <Clock3 size={15}/>; }
function StatCard({ icon, label, value, sub, color }: { icon: ReactNode; label: string; value: string; sub: string; color: string }) {
  return <div className="stat-card"><div className={`stat-icon ${color}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-sub">{sub}</div></div>;
}

function StudyPlan({ selectedDay, setSelectedDay, showAllDays, setShowAllDays, studyLogs, onComplete }: { selectedDay: number; setSelectedDay: (day: number) => void; showAllDays: boolean; setShowAllDays: (value: boolean) => void; studyLogs: StudyLog[]; onComplete: (day: number, completed: boolean) => void }) {
  const lesson = curriculum.find((item) => item.day === selectedDay)!;
  const completed = studyLogs.some((log) => log.day === selectedDay && log.completed);
  const [activeTab, setActiveTab] = useState<'lesson' | 'practice'>('lesson');
  const [checkedTasks, setCheckedTasks] = useState<string[]>([]);
  const dayLogs = new Map(studyLogs.map((log) => [log.day, log]));
  const select = (day: number) => { setSelectedDay(day); setCheckedTasks([]); setActiveTab('lesson'); };
  return <>
    <PageHeading eyebrow="YOUR PERSONAL CURRICULUM" title="90-day learning roadmap" description="A structured path from beginner foundations to practical remote-work English." action={<div className="roadmap-stat"><strong>{studyLogs.filter((log) => log.completed).length}/90</strong><span>days completed</span></div>}/>
    <div className="phase-overview">{phaseInfo.map((phase) => <div className="phase-card" key={phase.name}><div className={`phase-marker ${phase.color}`}/><div className="phase-card-body"><div className="phase-card-top"><strong>{phase.name}</strong><span>DAY {phase.days}</span></div><p>{phase.description}</p><div className="phase-progress"><div><i style={{ width: `${studyLogs.filter((log) => log.completed && log.day >= phase.range[0] && log.day <= phase.range[1]).length / (phase.range[1] - phase.range[0] + 1) * 100}%` }}/></div><small>{studyLogs.filter((log) => log.completed && log.day >= phase.range[0] && log.day <= phase.range[1]).length} completed</small></div></div></div>)}</div>
    <div className="plan-layout"><section className="panel day-picker-panel"><div className="panel-heading"><div><div className="eyebrow">PICK A DAY</div><h3>Daily lessons</h3></div><button className="icon-button" title={showAllDays ? 'Show current phase' : 'Show all days'} onClick={() => setShowAllDays(!showAllDays)}><MoreHorizontal size={18}/></button></div><div className="day-grid">{curriculum.filter((item) => showAllDays || item.phase === lesson.phase).map((item) => { const done = dayLogs.get(item.day)?.completed; return <button key={item.day} className={`day-cell ${selectedDay === item.day ? 'selected' : ''} ${done ? 'done' : ''}`} onClick={() => select(item.day)}><span>{String(item.day).padStart(2, '0')}</span>{done ? <Check size={11}/> : <i/>}</button>; })}</div><div className="day-legend"><span><i className="selected-dot"/> Selected</span><span><i className="done-dot"/> Completed</span><span><i className="pending-dot"/> Pending</span></div></section>
    <section className="panel lesson-panel"><div className="lesson-panel-top"><div><div className="eyebrow">DAY {String(lesson.day).padStart(2, '0')} · WEEK {lesson.week}</div><span className={`phase-label ${lesson.phase === 'Foundation' ? 'blue' : lesson.phase === 'Communication' ? 'violet' : 'amber'}`}>{lesson.phase}</span></div><div className="lesson-pager"><button className="icon-button" disabled={selectedDay === 1} onClick={() => select(Math.max(1, selectedDay - 1))}><ChevronLeft size={17}/></button><button className="icon-button" disabled={selectedDay === 90} onClick={() => select(Math.min(90, selectedDay + 1))}><ChevronRight size={17}/></button></div></div><h2>{lesson.title}</h2><p className="lesson-intro">{lesson.focus}</p><div className="lesson-tabs"><button className={activeTab === 'lesson' ? 'active' : ''} onClick={() => setActiveTab('lesson')}>Lesson brief</button><button className={activeTab === 'practice' ? 'active' : ''} onClick={() => setActiveTab('practice')}>Practice checklist</button></div>{activeTab === 'lesson' ? <div className="lesson-detail"><div className="detail-tile"><span><BookOpen size={15}/> Grammar & language</span><p>{lesson.grammar}</p></div><div className="detail-tile"><span><Brain size={15}/> Vocabulary theme</span><p>{lesson.vocabulary}</p></div><div className="outcome-box"><div className="outcome-icon"><Target size={17}/></div><div><strong>By the end of today</strong><p>{lesson.outcome}</p></div></div><div className="lesson-task-list"><strong>Recommended study flow</strong>{['Vocabulary + grammar review · 45 min','Listening or reading input · 45 min','Speaking / shadowing · 45 min','Writing + fluency practice · 45 min'].map((task) => <div key={task}><Check size={14}/>{task}</div>)}</div><div className="lesson-bottom-actions"><button className="btn outline" onClick={() => setActiveTab('practice')}>Open checklist <ArrowRight size={15}/></button><button className={`btn ${completed ? 'success' : 'primary'}`} onClick={() => onComplete(selectedDay, !completed)}>{completed ? <><Check size={15}/> Completed</> : <>Mark day complete <CheckCheck size={15}/></>}</button></div></div> : <div className="checklist-view"><p>Tick off each activity as you complete it. Your checklist resets when you switch days; day completion is saved to your learning history.</p>{lesson.tasks.map((task, index) => <label className={`check-task ${checkedTasks.includes(task) ? 'checked' : ''}`} key={task}><input type="checkbox" checked={checkedTasks.includes(task)} onChange={(event) => setCheckedTasks((items) => event.target.checked ? [...items, task] : items.filter((item) => item !== task))}/><span className="custom-check"><Check size={12}/></span><span><strong>Activity {index + 1}</strong><small>{task}</small></span></label>)}<div className="challenge-box"><Sparkles size={17}/><div><strong>Daily speaking challenge</strong><p>{lesson.challenge}</p></div></div><button className="btn primary full" onClick={() => onComplete(selectedDay, true)} disabled={checkedTasks.length < 2}>Finish this day <CheckCheck size={15}/></button></div>}</section></div>
  </>;
}

function ConversationPage({ sessions, profile, health, onSessionsChange, onCreateSession, onToast }: { sessions: ChatSession[]; profile: Profile | null; health: Health | null; onSessionsChange: (sessions: ChatSession[]) => void; onCreateSession: (mode: string, scenario: string) => Promise<ChatSession | null>; onToast: (text: string) => void }) {
  const [activeSessionId, setActiveSessionId] = useState('');
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showLiveVoice, setShowLiveVoice] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(true);
  const [liveState, setLiveState] = useState<'idle' | 'connecting' | 'connected'>('idle');
  const [liveError, setLiveError] = useState('');
  const [liveCaption, setLiveCaption] = useState('');
  const [showScenario, setShowScenario] = useState(false);
  const [newMode, setNewMode] = useState('free');
  const [scenario, setScenario] = useState('A friendly conversation about my day, coding, and work goals.');
  const [showHistory, setShowHistory] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const speechRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const livePeerRef = useRef<RTCPeerConnection | null>(null);
  const liveStreamRef = useRef<MediaStream | null>(null);
  const liveAudioRef = useRef<HTMLAudioElement | null>(null);
  const liveChannelRef = useRef<RTCDataChannel | null>(null);

  useEffect(() => {
    if (activeSessionId) {
      api<{ session: ChatSession }>(`/sessions/${activeSessionId}`).then((result) => setActiveSession(result.session)).catch((error) => onToast(error.message));
    } else if (sessions.length > 0) setActiveSessionId(sessions[0].id);
  }, [activeSessionId, sessions, onToast]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [activeSession?.messages.length, sending]);
  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()); liveStreamRef.current?.getTracks().forEach((track) => track.stop()); liveChannelRef.current?.close(); livePeerRef.current?.close(); }, []);

  async function startSession() {
    const created = await onCreateSession(newMode, scenario);
    if (created) { setActiveSessionId(created.id); setActiveSession(created); setShowScenario(false); }
  }

  async function sendMessage(textOverride?: string, readAloud = speakReplies) {
    const content = (textOverride ?? message).trim();
    if (!content || !activeSession || sending) return;
    setSending(true);
    setMessage('');
    const optimistic: ChatMessage = { id: `temp-${Date.now()}`, role: 'user', content, createdAt: new Date().toISOString() };
    setActiveSession((current) => current ? { ...current, messages: [...current.messages, optimistic] } : current);
    try {
      const result = await api<{ reply: ChatMessage; model: string }>('/tutor/chat', { method: 'POST', body: jsonBody({ sessionId: activeSession.id, message: content, level: profile?.level || 'A1 Beginner' }) });
      const updated = await api<{ session: ChatSession }>(`/sessions/${activeSession.id}`);
      setActiveSession(updated.session);
      onSessionsChange((items) => [updated.session, ...items.filter((item) => item.id !== updated.session.id)]);
      if (readAloud && result.reply.content) speakText(result.reply.content);
    } catch (error) {
      setActiveSession((current) => current ? { ...current, messages: current.messages.filter((item) => item.id !== optimistic.id) } : current);
      setMessage(content);
      onToast(error instanceof Error ? error.message : 'AI tutor failed to respond.');
    } finally { setSending(false); }
  }

  async function toggleRecording() {
    if (recording) {
      if (speechRecognitionRef.current) speechRecognitionRef.current.stop();
      else recorderRef.current?.stop();
      setRecording(false);
      return;
    }

    // Prefer browser-native speech recognition so a speaking turn costs only
    // one AI chat request. Chrome/Edge may use an online recognition service.
    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognitionAPI = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (SpeechRecognitionAPI) {
      try {
        const recognition = new SpeechRecognitionAPI();
        recognition.lang = 'en-US';
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = (event) => {
          let transcript = '';
          for (let index = event.resultIndex; index < event.results.length; index += 1) {
            const result = event.results[index];
            if (result?.isFinal) transcript += result[0]?.transcript || '';
          }
          const cleaned = transcript.trim();
          if (cleaned) setMessage((current) => current ? `${current} ${cleaned}` : cleaned);
        };
        recognition.onerror = (event) => {
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            onToast(`Browser speech recognition: ${event.error}. You can try recording again.`);
          }
        };
        recognition.onend = () => {
          speechRecognitionRef.current = null;
          setRecording(false);
        };
        speechRecognitionRef.current = recognition;
        recognition.start();
        setRecording(true);
        return;
      } catch (error) {
        speechRecognitionRef.current = null;
        onToast('Browser speech recognition could not start. Trying audio upload instead.');
      }
    }

    // Fallback for browsers without SpeechRecognition: use the OpenRouter
    // free transcription endpoint configured on the server.
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      onToast('This browser does not support speech recognition or audio recording. Try Chrome or Edge.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferred = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType: preferred });
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setTranscribing(true);
        try {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const form = new FormData(); form.append('audio', blob, 'english-practice.webm');
          const result = await api<{ text: string }>('/tutor/transcribe', { method: 'POST', body: form });
          if (!result.text.trim()) onToast('No speech detected. Please try again.');
          else setMessage((current) => current ? `${current} ${result.text}` : result.text);
        } catch (error) { onToast(error instanceof Error ? error.message : 'Audio transcription failed.'); }
        finally { setTranscribing(false); }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (error) { onToast(error instanceof Error ? error.message : 'Microphone permission was denied.'); }
  }

  function stopLiveVoice() {
    liveChannelRef.current?.close();
    livePeerRef.current?.close();
    liveStreamRef.current?.getTracks().forEach((track) => track.stop());
    if (speechRecognitionRef.current) speechRecognitionRef.current.abort();
    speechRecognitionRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setRecording(false);
    liveChannelRef.current = null;
    livePeerRef.current = null;
    liveStreamRef.current = null;
    if (liveAudioRef.current) liveAudioRef.current.srcObject = null;
    setLiveState('idle');
    setLiveCaption('');
  }

  async function startLiveVoice() {
    if (!activeSession || liveState === 'connecting' || liveState === 'connected') return;
    if (health?.provider !== 'openai') {
      setShowLiveVoice(true);
      setLiveError('');
      setLiveState('idle');
      setLiveCaption('Free voice practice is ready. Record one speaking turn, review the transcript, then send it. Your tutor reply will be read aloud by your browser.');
      return;
    }
    setShowLiveVoice(true);
    setLiveError('');
    setLiveState('connecting');
    setLiveCaption('Connecting to your English coach…');
    let peer: RTCPeerConnection | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
        throw new Error('Live voice requires a modern browser with microphone and WebRTC support. Use Chrome or Edge on localhost or HTTPS.');
      }
      const token = await api<{ value: string; expiresAt?: number }>('/tutor/realtime-token', { method: 'POST', body: jsonBody({ sessionId: activeSession.id }) });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      liveStreamRef.current = stream;
      const activePeer = new RTCPeerConnection();
      peer = activePeer;
      livePeerRef.current = activePeer;
      stream.getTracks().forEach((track) => activePeer.addTrack(track, stream));
      activePeer.ontrack = (event) => {
        if (liveAudioRef.current) {
          liveAudioRef.current.srcObject = event.streams[0];
          void liveAudioRef.current.play().catch(() => setLiveCaption('Audio connected. If you cannot hear the coach, check your browser audio output.'));
        }
      };
      activePeer.onconnectionstatechange = () => {
        if (activePeer.connectionState === 'connected') { setLiveState('connected'); setLiveCaption('Connected. Start speaking in English.'); }
        if (activePeer.connectionState === 'failed' || activePeer.connectionState === 'disconnected') { setLiveState('idle'); setLiveError('The realtime connection was interrupted. Try connecting again.'); }
      };
      const channel = activePeer.createDataChannel('oai-events');
      liveChannelRef.current = channel;
      channel.onopen = () => { setLiveState('connected'); setLiveCaption('Connected. Start speaking in English.'); };
      channel.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as { type?: string; delta?: string; transcript?: string; error?: { message?: string } };
          if (payload.type === 'response.created') setLiveCaption('');
          const delta = payload.delta;
          if (payload.type === 'response.output_audio_transcript.delta' && delta) setLiveCaption((current) => current + delta);
          if (payload.type === 'response.output_audio_transcript.done' && payload.transcript) setLiveCaption(payload.transcript);
          if (payload.type === 'error') setLiveError(payload.error?.message || 'Realtime conversation error.');
        } catch { /* Ignore non-JSON realtime events. */ }
      };
      const offer = await activePeer.createOffer();
      await activePeer.setLocalDescription(offer);
      if (activePeer.iceGatheringState !== 'complete') {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => {
            activePeer.removeEventListener('icegatheringstatechange', onIceState);
            reject(new Error('Timed out while preparing the secure audio connection. Please try again.'));
          }, 10000);
          function onIceState() {
            if (activePeer.iceGatheringState !== 'complete') return;
            window.clearTimeout(timeout);
            activePeer.removeEventListener('icegatheringstatechange', onIceState);
            resolve();
          }
          activePeer.addEventListener('icegatheringstatechange', onIceState);
          onIceState();
        });
      }
      const localSdp = activePeer.localDescription?.sdp;
      if (!localSdp) throw new Error('Could not prepare the local audio connection.');
      const sdpResponse = await fetch('https://api.openai.com/v1/realtime/calls', {
        method: 'POST',
        body: localSdp,
        headers: { Authorization: `Bearer ${token.value}`, 'Content-Type': 'application/sdp' },
      });
      if (!sdpResponse.ok) {
        const details = await sdpResponse.text().catch(() => '');
        throw new Error(`Realtime connection failed (${sdpResponse.status}). ${details.slice(0, 240)}`);
      }
      await activePeer.setRemoteDescription({ type: 'answer', sdp: await sdpResponse.text() });
    } catch (error) {
      peer?.close();
      livePeerRef.current = null;
      liveStreamRef.current?.getTracks().forEach((track) => track.stop());
      liveStreamRef.current = null;
      setLiveState('idle');
      setLiveError(error instanceof Error ? error.message : 'Could not start live voice.');
    }
  }

  async function deleteSession(id: string) {
    if (!window.confirm('Delete this conversation and its stored messages?')) return;
    try {
      await api(`/sessions/${id}`, { method: 'DELETE' });
      const next = sessions.filter((item) => item.id !== id);
      onSessionsChange(next);
      if (activeSessionId === id) { setActiveSessionId(next[0]?.id || ''); setActiveSession(null); }
      onToast('Conversation deleted.');
    } catch (error) { onToast(error instanceof Error ? error.message : 'Could not delete session.'); }
  }

  const modeLabel = modeOptions.find((option) => option.id === activeSession?.mode)?.label || 'Free conversation';
  return <>
    <PageHeading eyebrow="SPEAK WITHOUT FEAR" title="AI conversation room" description="Practice real conversations with a patient English tutor. Make mistakes, get corrections, and keep talking." action={<button className="btn primary" onClick={() => setShowScenario(true)}><Plus size={16}/> New conversation</button>}/>
    <div className={`conversation-layout ${showHistory ? '' : 'history-hidden'}`}>
      {showHistory && <aside className="conversation-history panel"><div className="history-heading"><strong>Conversations</strong><button className="icon-button" onClick={() => setShowHistory(false)} title="Hide history"><ArrowLeft size={15}/></button></div><button className="new-chat-row" onClick={() => setShowScenario(true)}><Plus size={15}/> Start new practice</button><div className="history-list">{sessions.map((item) => <div className={`history-item ${activeSessionId === item.id ? 'active' : ''}`} key={item.id}><button onClick={() => setActiveSessionId(item.id)}><span className="history-mode-icon"><MessageCircle size={15}/></span><span><strong>{item.title}</strong><small>{modeOptions.find((mode) => mode.id === item.mode)?.label || 'Conversation'}</small></span></button><button className="history-delete" title="Delete conversation" onClick={() => deleteSession(item.id)}><Trash2 size={13}/></button></div>)}</div><div className="history-note"><Sparkles size={14}/> Your chat history is stored locally on this server.</div></aside>}
      <section className="conversation-main panel"><div className="conversation-top"><div className="conversation-top-left">{!showHistory && <button className="icon-button" onClick={() => setShowHistory(true)}><Menu size={17}/></button>}<div className="tutor-avatar"><Sparkles size={20}/><i/></div><div><strong>English AI Coach</strong><span><i/> Always ready to practice</span></div></div>{activeSession && <div className="conversation-top-actions"><div className="conversation-mode"><span>{modeLabel}</span><ChevronDown size={13}/></div><button className={`btn ${liveState === 'connected' ? 'danger-soft' : 'primary'} live-voice-button`} onClick={() => liveState === 'connected' || liveState === 'connecting' ? stopLiveVoice() : void startLiveVoice()}>{liveState === 'connected' || liveState === 'connecting' ? <PhoneOff size={14}/> : <AudioLines size={14}/>} {health?.provider === 'openai' ? (liveState === 'connected' ? 'End live' : liveState === 'connecting' ? 'Connecting…' : 'Realtime voice') : 'Voice practice'}</button></div>}</div>
        {!activeSession ? <div className="conversation-welcome"><div className="welcome-art"><MessageCircle size={34}/><Sparkles size={19}/></div><div className="eyebrow">YOUR PERSONAL ENGLISH PARTNER</div><h2>Let's make English<br/>part of your day.</h2><p>Choose a scenario and start with one simple sentence. I'll help you along the way.</p><button className="btn primary" onClick={() => setShowScenario(true)}>Choose a practice scenario <ArrowRight size={15}/></button><div className="suggestion-chips">{['How was your day?','Tell me about your work','Practice a job interview'].map((text) => <button key={text} onClick={() => { setScenario(text); setShowScenario(true); }}>{text}</button>)}</div></div> : <><div className="chat-messages">{activeSession.messages.length === 0 && <div className="coach-greeting"><div className="coach-greeting-icon"><Sparkles size={17}/></div><div><strong>Hi! I'm your English coach.</strong><p>{activeSession.mode === 'free' ? 'Let’s start with a simple conversation. Tell me how your day is going.' : `Today we will practice: ${modeLabel}. I'll ask one question at a time. Ready?`}</p></div></div>}{activeSession.messages.map((item) => <div className={`message-row ${item.role}`} key={item.id}><div className={`message-avatar ${item.role}`}>{item.role === 'assistant' ? <Sparkles size={14}/> : (profile?.name || 'Y').slice(0, 1).toUpperCase()}</div><div className="message-content"><div className="message-meta"><strong>{item.role === 'assistant' ? 'English Coach' : 'You'}</strong><span>{new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(new Date(item.createdAt))}</span>{item.role === 'assistant' && <button type="button" className="text-button" title="Read this reply aloud" onClick={() => speakText(item.content)}><Volume2 size={13}/> Listen</button>}</div><div className="message-bubble">{item.content}</div></div></div>)}{sending && <div className="message-row assistant"><div className="message-avatar assistant"><Sparkles size={14}/></div><div className="typing-bubble"><i/><i/><i/></div></div>}<div ref={messagesEndRef}/></div><div className="chat-composer"><div className="composer-hint"><span><Keyboard size={12}/> Press Enter to send · Shift + Enter for a new line</span><button type="button" className="text-button" onClick={() => { setSpeakReplies((value) => !value); if (speakReplies && 'speechSynthesis' in window) window.speechSynthesis.cancel(); }}><Volume2 size={12}/> Read replies: {speakReplies ? 'on' : 'off'}</button></div><form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}><button type="button" className={`icon-button mic-button ${recording ? 'recording' : ''}`} disabled={transcribing || sending} title={recording ? 'Stop recording' : 'Record your voice'} onClick={toggleRecording}>{transcribing ? <LoaderCircle className="spin" size={18}/> : recording ? <Square size={16}/> : <Mic size={18}/>}</button><textarea rows={1} value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder={transcribing ? 'Transcribing your voice…' : 'Type in English… or use the microphone'} disabled={transcribing}/><button type="submit" className="send-button" disabled={!message.trim() || sending || transcribing}><Send size={17}/></button></form><div className="composer-foot"><span>{recording ? <><span className="recording-dot"/> Recording… click the mic to stop</> : 'Uses browser speech recognition when available; otherwise falls back to OpenRouter transcription.'}</span><span>AI can make mistakes. Use corrections as learning guidance.</span></div></div></>}
      </section>
    </div>
    {showLiveVoice && <Modal title={health?.provider === 'openai' ? 'Realtime voice conversation' : 'Free voice practice'} subtitle={health?.provider === 'openai' ? 'Full-duplex AI voice using your OpenAI API connection.' : 'Speak one turn at a time. Transcription uses OpenRouter; the browser reads the tutor reply aloud for free.'} onClose={() => { stopLiveVoice(); setShowLiveVoice(false); }}><div className="live-voice-panel"><div className={`live-orb ${recording ? 'connected' : liveState}`}><AudioLines size={34}/></div>{health?.provider === 'openai' ? <><div className="live-status"><span className={`live-status-dot ${liveState}`}/><strong>{liveState === 'connected' ? 'You are connected' : liveState === 'connecting' ? 'Connecting…' : 'Not connected'}</strong></div><p className="live-caption">{liveError || liveCaption || 'Start the call and speak in English. The tutor will respond with natural voice.'}</p><audio ref={liveAudioRef} autoPlay className="sr-audio"/><div className="live-voice-actions">{liveState === 'idle' ? <button className="btn primary" onClick={() => void startLiveVoice()}><Phone size={15}/> Start conversation</button> : <button className="btn danger-soft" onClick={stopLiveVoice}><PhoneOff size={15}/> End conversation</button>}</div><div className="live-privacy"><Mic size={14}/><span>OpenAI Realtime sends microphone audio directly to the realtime service using a short-lived token. API key remains on the server.</span></div>{liveError && <button className="btn outline full" onClick={() => void startLiveVoice()}>Try again <RefreshCw size={14}/></button>}</> : <><div className="live-status"><span className={`live-status-dot ${recording ? 'connected' : transcribing ? 'connecting' : 'idle'}`}/><strong>{recording ? 'Recording your turn' : transcribing ? 'Transcribing your speech…' : 'Ready for your speaking turn'}</strong></div><p className="live-caption">{liveError || liveCaption || 'Tap the microphone, speak in English, then stop recording. You can review the transcript before sending it to your tutor.'}</p><div className="live-voice-actions"><button className={`btn ${recording ? 'danger-soft' : 'primary'}`} disabled={transcribing || sending} onClick={() => void toggleRecording()}>{transcribing ? <LoaderCircle className="spin" size={15}/> : recording ? <Square size={15}/> : <Mic size={15}/>} {recording ? 'Stop recording' : transcribing ? 'Transcribing…' : 'Record my voice'}</button></div>{message.trim() && <div className="field-label">Transcript preview<textarea rows={3} value={message} onChange={(event) => setMessage(event.target.value)}/></div>}<div className="live-voice-actions"><button className="btn primary full" disabled={!message.trim() || transcribing || sending} onClick={() => { setShowLiveVoice(false); void sendMessage(message, true); }}><Send size={15}/> Send & hear tutor reply</button></div><div className="live-privacy"><Volume2 size={14}/><span>Speech recognition uses the OpenRouter transcription endpoint. Tutor replies are spoken using your browser's built-in English voice; no separate TTS API or extra API charge is needed. Use Chrome or Edge on localhost or HTTPS.</span></div></>}</div></Modal>}
    {showScenario && <Modal title="Start a conversation" subtitle="Choose what you want to practice today." onClose={() => setShowScenario(false)}><div className="scenario-grid">{modeOptions.map((option) => <button key={option.id} className={`scenario-option ${newMode === option.id ? 'selected' : ''}`} onClick={() => setNewMode(option.id)}><span className="scenario-icon"><MessageCircle size={16}/></span><span><strong>{option.label}</strong><small>{option.description}</small></span>{newMode === option.id && <Check size={16}/>}</button>)}</div><label className="field-label">Scenario or topic <textarea rows={3} value={scenario} onChange={(event) => setScenario(event.target.value)} placeholder="Example: Tell a client that the login page is delayed because of a bug."/></label><button className="btn primary full" onClick={startSession}>Start speaking <ArrowRight size={16}/></button></Modal>}
  </>;
}

function Modal({ title, subtitle, children, onClose }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="modal-card"><div className="modal-heading"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose}><X size={18}/></button></div>{children}</div></div>;
}

function VocabularyPage({ items, onItemsChange, onToast }: { items: VocabItem[]; onItemsChange: (items: VocabItem[]) => void; onToast: (text: string) => void }) {
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<'due' | 'all'>('due');
  const [form, setForm] = useState({ term: '', meaning: '', example: '', note: '' });
  const due = getDueWords(items);
  const deck = filter === 'due' ? due : items;
  const current = deck.length ? deck[index % deck.length] : null;

  async function review(rating: 'again' | 'hard' | 'good' | 'easy') {
    if (!current) return;
    try {
      const result = await api<{ item: VocabItem }>(`/vocab/${current.id}/review`, { method: 'PATCH', body: jsonBody({ rating }) });
      onItemsChange(items.map((item) => item.id === current.id ? result.item : item));
      setShowAnswer(false);
      setIndex((value) => {
        if (filter === 'due' && rating !== 'again') return Math.min(value, Math.max(0, deck.length - 2));
        return deck.length <= 1 ? 0 : (value + 1) % deck.length;
      });
    } catch (error) { onToast(error instanceof Error ? error.message : 'Could not save review.'); }
  }
  async function addWord(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await api<{ item: VocabItem }>('/vocab', { method: 'POST', body: jsonBody(form) });
      onItemsChange([result.item, ...items]); setForm({ term: '', meaning: '', example: '', note: '' }); setShowAdd(false); setFilter('all'); setIndex(0); onToast('Vocabulary added to your deck.');
    } catch (error) { onToast(error instanceof Error ? error.message : 'Could not add word.'); }
  }
  function nextCard() { setIndex((value) => (value + 1) % Math.max(1, deck.length)); setShowAnswer(false); }
  return <>
    <PageHeading eyebrow="REMEMBER WORDS THAT MATTER" title="Vocabulary lab" description="Build a useful vocabulary for everyday life and remote software work. Review a little, often." action={<button className="btn primary" onClick={() => setShowAdd(true)}><Plus size={16}/> Add a word</button>}/>
    <div className="vocab-stats"><div><span className="vocab-stat-icon blue"><Brain size={18}/></span><span><strong>{items.length}</strong><small>Total words</small></span></div><div><span className="vocab-stat-icon amber"><RefreshCw size={18}/></span><span><strong>{due.length}</strong><small>Due for review</small></span></div><div><span className="vocab-stat-icon green"><CheckCheck size={18}/></span><span><strong>{items.filter((item) => item.repetitions > 0).length}</strong><small>Reviewed words</small></span></div></div>
    <div className="vocab-layout"><section className="vocab-practice"><div className="vocab-controls"><div className="segmented"><button className={filter === 'due' ? 'active' : ''} onClick={() => { setFilter('due'); setIndex(0); setShowAnswer(false); }}>Due today ({due.length})</button><button className={filter === 'all' ? 'active' : ''} onClick={() => { setFilter('all'); setIndex(0); setShowAnswer(false); }}>All words ({items.length})</button></div><span className="muted tiny">Active recall · Spaced repetition</span></div>{current ? <div className="flashcard-wrap"><div className={`flashcard ${showAnswer ? 'flipped' : ''}`}><div className="flashcard-top"><span>FLASHCARD</span><span>{index + 1} / {deck.length}</span></div><div className="flashcard-center"><div className="flashcard-category"><Sparkles size={13}/> WORKPLACE ENGLISH</div><h2>{current.term}</h2>{showAnswer ? <div className="flashcard-answer"><strong>{current.meaning}</strong>{current.example && <p>“{current.example}”</p>}{current.note && <small>{current.note}</small>}</div> : <p className="flashcard-prompt">Think of the meaning, then reveal the answer.</p>}</div><div className="flashcard-bottom"><span>{current.repetitions ? `Reviewed ${current.repetitions} times` : 'New word'}</span><button className="reveal-btn" onClick={() => setShowAnswer((value) => !value)}>{showAnswer ? 'Hide answer' : 'Reveal answer'} <ArrowDown size={14}/></button></div></div>{showAnswer ? <div className="review-actions"><span>How well did you remember?</span><div><button className="review-btn again" onClick={() => review('again')}>Again<small>Didn't know</small></button><button className="review-btn hard" onClick={() => review('hard')}>Hard<small>With effort</small></button><button className="review-btn good" onClick={() => review('good')}>Good<small>Remembered</small></button><button className="review-btn easy" onClick={() => review('easy')}>Easy<small>Instantly</small></button></div></div> : <button className="btn outline full" onClick={nextCard}>Skip for now <ArrowRight size={15}/></button>}</div> : <div className="empty-vocab"><div className="empty-icon"><Trophy size={24}/></div><h3>{filter === 'due' ? 'You are all caught up!' : 'Your vocabulary deck is empty.'}</h3><p>{filter === 'due' ? 'No words are due for review. Switch to All words or add a new word.' : 'Add useful words from your daily learning and practice them here.'}</p><button className="btn primary" onClick={() => filter === 'due' ? setFilter('all') : setShowAdd(true)}>{filter === 'due' ? 'Browse all words' : 'Add your first word'} <ArrowRight size={14}/></button></div>}</section>
    <aside className="vocab-side"><section className="panel vocab-method"><div className="side-icon"><RefreshCw size={17}/></div><h3>How spaced repetition works</h3><p>Your review interval changes based on how well you remember each word.</p><div className="interval-list"><div><span className="interval-dot again"/> <span>Again</span><strong>Reset</strong></div><div><span className="interval-dot hard"/> <span>Hard</span><strong>Short interval</strong></div><div><span className="interval-dot good"/> <span>Good</span><strong>Longer interval</strong></div><div><span className="interval-dot easy"/> <span>Easy</span><strong>Longest interval</strong></div></div></section><section className="panel vocab-tip"><div className="eyebrow">MAKE IT STICK</div><h3>Use it in a sentence.</h3><p>After revealing a word, say one sentence about your actual work. Words become easier to remember when they connect to your life.</p></section></aside></div>
    {showAdd && <Modal title="Add vocabulary" subtitle="Save a word or phrase you want to remember." onClose={() => setShowAdd(false)}><form className="form-stack" onSubmit={addWord}><label className="field-label">Word or phrase<input required value={form.term} onChange={(event) => setForm({ ...form, term: event.target.value })} placeholder="e.g. troubleshoot"/></label><label className="field-label">Meaning in Indonesian<input required value={form.meaning} onChange={(event) => setForm({ ...form, meaning: event.target.value })} placeholder="e.g. mencari dan memperbaiki masalah"/></label><label className="field-label">Example sentence<textarea rows={2} value={form.example} onChange={(event) => setForm({ ...form, example: event.target.value })} placeholder="I need to troubleshoot the login issue."/></label><label className="field-label">Personal note<input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Optional"/></label><button className="btn primary full" type="submit">Save vocabulary <BookmarkPlus size={15}/></button></form></Modal>}
  </>;
}

function WritingPage({ profile, entries, onEntriesChange, onToast }: { profile: Profile | null; entries: Array<{ id: string; original: string; goal: string; feedback: string; createdAt: string }>; onEntriesChange: (entries: Array<{ id: string; original: string; goal: string; feedback: string; createdAt: string }>) => void; onToast: (text: string) => void }) {
  const [text, setText] = useState('');
  const [goal, setGoal] = useState('A professional Slack message to a project manager');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeEntry, setActiveEntry] = useState('');
  async function checkWriting(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true); setFeedback('');
    try {
      const result = await api<{ entry: { id: string; original: string; goal: string; feedback: string; createdAt: string } }>('/tutor/writing', { method: 'POST', body: jsonBody({ text, goal, level: profile?.level || 'A1 Beginner' }) });
      setFeedback(result.entry.feedback); setActiveEntry(result.entry.id); onEntriesChange([result.entry, ...entries]); onToast('Writing feedback is ready.');
    } catch (error) { onToast(error instanceof Error ? error.message : 'Writing coach failed.'); }
    finally { setSubmitting(false); }
  }
  const activeSaved = entries.find((entry) => entry.id === activeEntry);
  return <>
    <PageHeading eyebrow="WRITE CLEARLY AT WORK" title="Writing coach" description="Draft workplace messages, emails, and project updates. Get corrections with explanations in Indonesian."/>
    <div className="writing-layout"><section className="panel writing-editor"><div className="writing-panel-heading"><div><div className="eyebrow">YOUR WRITING DESK</div><h3>What would you like to write?</h3></div><span className="ai-tag"><Sparkles size={12}/> AI FEEDBACK</span></div><form onSubmit={checkWriting}><label className="field-label">Writing goal<select value={goal} onChange={(event) => setGoal(event.target.value)}><option>A professional Slack message to a project manager</option><option>A daily stand-up update</option><option>An email to a client</option><option>A bug report for a teammate</option><option>A job application message</option><option>A project handoff note</option><option>My own writing goal</option></select></label><label className="field-label">Your English draft<textarea className="writing-textarea" minLength={5} maxLength={5000} required value={text} onChange={(event) => setText(event.target.value)} placeholder={'Hi team,\n\nI finished the homepage yesterday. Today I will work on the login page. I have one problem with the API...'} /></label><div className="writing-tools"><span>{text.length} / 5,000 characters</span><button className="btn primary" disabled={submitting || text.trim().length < 5}>{submitting ? <><LoaderCircle className="spin" size={15}/> Reviewing…</> : <><WandSparkles size={15}/> Review my writing</>}</button></div></form>{feedback && <div className="feedback-result"><div className="feedback-title"><Sparkles size={16}/><strong>Coach feedback</strong><button className="text-button" onClick={() => navigator.clipboard.writeText(feedback).then(() => onToast('Feedback copied.'))}><Download size={13}/> Copy</button></div><pre>{feedback}</pre></div>}</section><aside className="writing-side"><section className="panel writing-guide"><div className="side-icon"><FileText size={17}/></div><h3>Simple workplace message formula</h3><div className="formula-steps"><div><span>01</span><div><strong>Context</strong><small>What are you talking about?</small></div></div><div><span>02</span><div><strong>Status</strong><small>What is done or in progress?</small></div></div><div><span>03</span><div><strong>Blocker</strong><small>What is stopping you?</small></div></div><div><span>04</span><div><strong>Next step</strong><small>What will happen next?</small></div></div></div></section><section className="panel writing-history"><div className="panel-heading"><h3>Recent drafts</h3><span className="muted tiny">{entries.length}</span></div>{entries.length ? entries.slice(0, 5).map((entry) => <button key={entry.id} className={`draft-item ${activeEntry === entry.id ? 'active' : ''}`} onClick={() => { setText(entry.original); setGoal(entry.goal); setFeedback(entry.feedback); setActiveEntry(entry.id); }}><span><FileText size={15}/></span><div><strong>{entry.goal}</strong><small>{formatDate(entry.createdAt)}</small></div><ChevronRight size={14}/></button>) : <p className="muted tiny">Your reviewed drafts will appear here.</p>}</section></aside></div>
  </>;
}

function ResourcesPage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const resourceCards = [
    { title: 'British Council LearnEnglish', tag: 'LISTENING · SPEAKING', description: 'Structured learning resources from A1 to B1, with activities and skill practice.', url: 'https://learnenglish.britishcouncil.org/', icon: <Headphones size={20}/>, color: 'blue' },
    { title: 'VOA Learning English', tag: 'LISTENING · PRONUNCIATION', description: 'Beginner-friendly video lessons, slow-paced English, transcripts, and worksheets.', url: 'https://learningenglish.voanews.com/', icon: <AudioLines size={20}/>, color: 'violet' },
    { title: 'YouGlish', tag: 'PRONUNCIATION', description: 'Hear how real speakers pronounce a word or phrase in context.', url: 'https://youglish.com/', icon: <Volume2 size={20}/>, color: 'amber' },
    { title: 'Anki', tag: 'VOCABULARY · MEMORY', description: 'Create flashcards and use spaced repetition to remember vocabulary.', url: 'https://apps.ankiweb.net/', icon: <Brain size={20}/>, color: 'green' },
  ];
  return <><PageHeading eyebrow="LEARN WITH TRUSTED MATERIALS" title="Learning resources" description="Use a small set of high-quality resources. Practice inside this workspace, then explore these sources for more input."/><div className="resource-callout"><div className="resource-callout-icon"><Target size={20}/></div><div><strong>Keep your input understandable.</strong><p>Choose beginner material where you can understand the main idea. Repeat it, shadow it, and reuse phrases in your own conversation.</p></div></div><div className="resource-grid">{resourceCards.map((item) => <div className="panel resource-card" key={item.title}><div className={`resource-icon ${item.color}`}>{item.icon}</div><span className="eyebrow">{item.tag}</span><h3>{item.title}</h3><p>{item.description}</p><a href={item.url} target="_blank" rel="noreferrer">Open resource <ExternalLink size={14}/></a></div>)}</div><section className="panel practice-routine"><div className="panel-heading"><div><div className="eyebrow">A SIMPLE DAILY ROUTINE</div><h3>Four focused sessions</h3></div><span className="routine-total">4 hours</span></div><div className="routine-grid">{[{n:'01',title:'Vocabulary & grammar',time:'45 min',desc:'Learn 8–12 useful phrases and one language pattern.',icon:<BookOpen/>},{n:'02',title:'Listening & reading',time:'45 min',desc:'Understand a short lesson, transcript, or dialogue.',icon:<Headphones/>},{n:'03',title:'Speaking & writing',time:'45 min',desc:'Shadow, record your voice, and write original sentences.',icon:<MessageCircle/>},{n:'04',title:'Fluency practice',time:'45 min',desc:'Talk about familiar subjects and review mistakes.',icon:<Zap/>}].map((item) => <div key={item.n} className="routine-item"><div className="routine-icon">{item.icon}</div><span>{item.n} · {item.time}</span><strong>{item.title}</strong><p>{item.desc}</p></div>)}</div><button className="btn primary" onClick={() => onNavigate('plan')}>Return to today's lesson <ArrowRight size={15}/></button></section></>;
}

function SettingsPage({ profile, health, onSave, saving, onLogout }: { profile: Profile | null; health: Health | null; onSave: (updated: Partial<Profile>) => void; saving: boolean; onLogout: () => void }) {
  const [form, setForm] = useState<Profile>(profile || { name: '', level: 'A1 Beginner', targetRole: 'Web Developer / Programmer', dailyGoalMinutes: 240, startDate: new Date().toISOString().slice(0, 10), nativeLanguage: 'Indonesian' });
  useEffect(() => { if (profile) setForm(profile); }, [profile]);
  const [showKeyHelp, setShowKeyHelp] = useState(false);
  async function exportBackup() {
    try {
      const headers = new Headers();
      const password = sessionStorage.getItem('erb-app-password'); if (password) headers.set('x-app-password', password);
      const response = await fetch('/api/backup', { headers });
      if (!response.ok) throw new Error('Could not download backup.');
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'english-remote-bootcamp-backup.json'; anchor.click(); URL.revokeObjectURL(url);
    } catch (error) { window.alert(error instanceof Error ? error.message : 'Backup failed.'); }
  }
  return <><PageHeading eyebrow="MAKE THIS WORKSPACE YOURS" title="Settings" description="Adjust your learning profile and review your local AI connection."/><div className="settings-layout"><section className="panel settings-panel"><div className="settings-section-heading"><div className="settings-section-icon"><Settings size={17}/></div><div><h3>Learning profile</h3><p>Used to personalize lesson suggestions and AI tutor responses.</p></div></div><div className="settings-form"><label className="field-label">Your name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/></label><label className="field-label">Current English level<select value={form.level} onChange={(event) => setForm({ ...form, level: event.target.value })}><option>A1 Beginner</option><option>A2 Elementary</option><option>B1 Intermediate</option><option>B2 Upper Intermediate</option></select></label><label className="field-label">Target role<input value={form.targetRole} onChange={(event) => setForm({ ...form, targetRole: event.target.value })}/></label><label className="field-label">Native language<select value={form.nativeLanguage} onChange={(event) => setForm({ ...form, nativeLanguage: event.target.value })}><option>Indonesian</option><option>English</option><option>Other</option></select></label><label className="field-label">Daily learning goal<select value={form.dailyGoalMinutes} onChange={(event) => setForm({ ...form, dailyGoalMinutes: Number(event.target.value) })}><option value={120}>2 hours</option><option value={180}>3 hours</option><option value={240}>4 hours</option><option value={300}>5 hours</option><option value={360}>6 hours</option><option value={480}>8 hours</option></select></label><button className="btn primary" disabled={saving} onClick={() => onSave(form)}>{saving ? <LoaderCircle className="spin" size={15}/> : <Check size={15}/>} Save profile</button></div></section><aside className="settings-side"><section className="panel settings-panel"><div className="settings-section-heading"><div className="settings-section-icon violet"><Activity size={17}/></div><div><h3>AI connection</h3><p>Server-side connection status.</p></div></div><div className="connection-row"><span className={`connection-dot ${health?.aiConfigured ? 'connected' : 'disconnected'}`}/><div><strong>{health?.aiConfigured ? `${health.provider === 'openrouter' ? 'OpenRouter' : health.provider === 'groq' ? 'Groq' : 'OpenAI'} connected` : 'AI keys not configured'}</strong><small>{health?.aiConfigured ? `Route: ${health.providers?.join(' → ') || health.provider} · Model: ${health.model} · ${health.voiceMode === 'turn-based' ? 'Free turn-based voice' : 'Realtime voice available'}` : 'Add OPENROUTER_API_KEY or GROQ_API_KEY to your server .env file.'}</small></div></div><button className="text-button" onClick={() => setShowKeyHelp((value) => !value)}>{showKeyHelp ? 'Hide setup instructions' : 'How do I connect the AI API?'} <ChevronDown size={13}/></button>{showKeyHelp && <div className="key-help"><ol><li>Copy <code>.env.example</code> to <code>.env</code> in the project root.</li><li>Set <code>AI_PROVIDER=auto</code>. Add <code>OPENROUTER_API_KEY</code> and optionally <code>GROQ_API_KEY</code>.</li><li>Set <code>AI_PROVIDER_ORDER=openrouter,groq</code> to use OpenRouter first and Groq if OpenRouter is unavailable or rate-limited.</li><li>Restart the development server.</li></ol><p>The keys must stay in the backend environment. Never put them in a Vite <code>VITE_*</code> variable or commit them to Git. Free-tier limits depend on each provider and account.</p><div className="key-help-links"><a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">OpenRouter API keys <ExternalLink size={12}/></a><a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq API keys <ExternalLink size={12}/></a></div></div>}</section><section className="panel settings-panel"><div className="settings-section-heading"><div className="settings-section-icon amber"><Download size={17}/></div><div><h3>Data & privacy</h3><p>Your personal learning data is stored on this server in JSON.</p></div></div><button className="settings-action" onClick={exportBackup}><Download size={16}/><span><strong>Export profile backup</strong><small>Download profile, progress, vocabulary, chats, and writing drafts</small></span><ChevronRight size={15}/></button><div className="privacy-note"><LockKeyhole size={15}/><span>Keep the server on localhost for personal use. Set APP_ACCESS_PASSWORD before exposing the app to a network.</span></div></section><section className="panel settings-panel"><div className="settings-section-heading"><div className="settings-section-icon red"><LogOut size={17}/></div><div><h3>Application access</h3><p>End your current password session.</p></div></div><button className="btn outline full" onClick={onLogout}><LogOut size={15}/> Lock workspace</button></section></aside></div></>;
}
