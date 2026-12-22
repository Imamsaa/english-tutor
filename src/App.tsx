import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowRight, AudioLines, BookOpen, Brain, Check, CheckCheck, CheckCircle2,
  ChevronLeft, ChevronRight, ExternalLink, Flag, Flame, GraduationCap,
  Headphones, Menu, MessageCircle, MoreHorizontal, RefreshCw, Route,
  Sparkles, Target, Volume2, Zap, X,
} from 'lucide-react';
import { curriculum, phaseInfo } from './data/curriculum';

type Page = 'overview' | 'plan' | 'resources';
type StudyLog = { day: number; completed: boolean; minutes: number; updatedAt: string };
type Profile = { targetRole: string };

const PROGRESS_KEY = 'english-roadmap-progress-v1';
const profile: Profile = { targetRole: 'Web Developer / Programmer' };

const navItems: Array<{ id: Page; label: string; icon: typeof GraduationCap; group: string }> = [
  { id: 'overview', label: 'Learning Roadmap', icon: GraduationCap, group: 'LEARNING PATH' },
  { id: 'plan', label: 'Daily Lesson', icon: BookOpen, group: 'LEARNING PATH' },
  { id: 'resources', label: 'Study Resources', icon: Headphones, group: 'TOOLS' },
];

function readProgress(): StudyLog[] {
  try {
    const saved = localStorage.getItem(PROGRESS_KEY);
    return saved ? JSON.parse(saved) as StudyLog[] : [];
  } catch {
    return [];
  }
}

function getFirstIncomplete(logs: StudyLog[]) {
  const completed = new Set(logs.filter((log) => log.completed).map((log) => log.day));
  return curriculum.find((lesson) => !completed.has(lesson.day))?.day ?? 90;
}

export default function App() {
  const [page, setPage] = useState<Page>('overview');
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>(readProgress);
  const [selectedDay, setSelectedDay] = useState<number>(() => getFirstIncomplete(readProgress()));
  const [showAllDays, setShowAllDays] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(studyLogs));
    } catch {
      setToast('Browser storage is unavailable. Progress may not be saved.');
    }
  }, [studyLogs]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const firstIncomplete = useMemo(() => getFirstIncomplete(studyLogs), [studyLogs]);
  const completedCount = studyLogs.filter((log) => log.completed).length;
  const pageTitle = navItems.find((item) => item.id === page)?.label || 'Learning Roadmap';

  const movePage = (target: Page) => {
    setPage(target);
    setMobileMenuOpen(false);
  };

  function updateDay(day: number, completed: boolean) {
    setStudyLogs((current) => {
      const now = new Date().toISOString();
      const existing = current.find((log) => log.day === day);
      if (existing) {
        return current.map((log) => log.day === day ? { ...log, completed, updatedAt: now } : log);
      }
      return [...current, { day, completed, minutes: 0, updatedAt: now }].sort((a, b) => a.day - b.day);
    });
    if (completed) setSelectedDay(Math.min(day + 1, 90));
    setToast(completed ? `Day ${day} completed. Keep going!` : `Day ${day} reopened.`);
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
      <div className="brand">
        <div className="brand-mark"><GraduationCap size={22}/></div>
        <div><strong>English<span>Pathway</span></strong><small>YOUR 90-DAY LEARNING MAP</small></div>
        <button className="icon-button mobile-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu"><X size={18}/></button>
      </div>
      <div className="profile-mini">
        <div className="avatar">E</div>
        <div className="profile-copy"><strong>English Learner</strong><span>A1 Beginner</span></div>
      </div>
      <nav className="main-nav">
        {['LEARNING PATH', 'TOOLS'].map((group) => <div className="nav-group" key={group}>
          <div className="nav-heading">{group}</div>
          {navItems.filter((item) => item.group === group).map((item) => <button key={item.id} className={`nav-link ${page === item.id ? 'active' : ''}`} onClick={() => movePage(item.id)}>
            <item.icon size={17}/><span>{item.label}</span>
          </button>)}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="streak-card">
          <div className="streak-icon"><Flame size={17}/></div>
          <div><strong>{completedCount} / 90 days</strong><span>Roadmap progress</span></div>
          <div className="streak-line"><div style={{ width: `${completedCount / 90 * 100}%` }}/></div>
        </div>
        <div className="sidebar-footer"><span className="api-dot"/> Progress saved in this browser</div>
      </div>
    </aside>
    {mobileMenuOpen && <button className="mobile-backdrop" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}/>}
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-button mobile-menu" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu"><Menu size={20}/></button>
          <div className="breadcrumb"><span>Learning path</span><ChevronRight size={14}/><strong>{pageTitle}</strong></div>
        </div>
        <div className="topbar-right">
          <span className="today-date">{new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date())}</span>
          <div className="topbar-avatar">E</div>
        </div>
      </header>
      <div className="page-content">
        {page === 'overview' && <RoadmapHome profile={profile} completedCount={completedCount} studyLogs={studyLogs} firstIncomplete={firstIncomplete} onOpenDay={(day) => { setSelectedDay(day); movePage('plan'); }}/>}
        {page === 'plan' && <StudyPlan selectedDay={selectedDay} setSelectedDay={setSelectedDay} showAllDays={showAllDays} setShowAllDays={setShowAllDays} studyLogs={studyLogs} onComplete={updateDay}/>}
        {page === 'resources' && <ResourcesPage onNavigate={movePage}/>}
      </div>
      <footer className="app-footer"><span>ENGLISH LEARNING ROADMAP</span><span>Follow the path. Practice every day. Track your progress.</span><span>LOCAL BROWSER DATA</span></footer>
    </main>
    {toast && <div className="toast"><Check size={16}/>{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={14}/></button></div>}
  </div>;
}


function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

function RoadmapHome(props: {
  profile: Profile | null;
  completedCount: number;
  studyLogs: StudyLog[];
  firstIncomplete: number;
  onOpenDay: (day: number) => void;
}) {
  const { profile, completedCount, studyLogs, firstIncomplete, onOpenDay } = props;
  const progress = Math.round(completedCount / 90 * 100);
  const allCompleted = completedCount >= 90;
  const currentLesson = curriculum.find((lesson) => lesson.day === firstIncomplete) || curriculum[89];
  const completed = new Set(studyLogs.filter((log) => log.completed).map((log) => log.day));
  const weeks = Array.from({ length: 13 }, (_, index) => {
    const week = index + 1;
    const days = curriculum.filter((lesson) => lesson.week === week);
    const done = days.filter((lesson) => completed.has(lesson.day)).length;
    return { week, days, done, complete: days.length > 0 && done === days.length, current: !allCompleted && days.some((lesson) => lesson.day === firstIncomplete) };
  });

  return <>
    <div className="roadmap-welcome">
      <div className="roadmap-welcome-copy">
        <div className="eyebrow"><Route size={13}/> YOUR PERSONAL ENGLISH LEARNING PATH</div>
        <h1>One clear path.<br/><span>Build English for real work.</span></h1>
        <p>Start with the essentials, build real communication skills, then practice the English you need for remote work. Follow one step at a time.</p><div className="roadmap-target-role">YOUR TARGET <strong>{profile?.targetRole || 'Confident everyday and remote-work English'}</strong></div>
        <div className="roadmap-next-step"><span>NEXT STEP · DAY {String(currentLesson.day).padStart(2, '0')}</span><strong>{currentLesson.title}</strong></div>
        <div className="roadmap-welcome-actions">
          <button className="btn primary" onClick={() => onOpenDay(firstIncomplete)}>
            {allCompleted ? 'Review Day 90' : completedCount === 0 ? 'Start Day 1' : `Continue Day ${firstIncomplete}`} <ArrowRight size={16}/>
          </button>
        </div>
      </div>
      <div className="roadmap-progress-card">
        <div className="roadmap-progress-top"><span>YOUR JOURNEY</span><strong>{progress}%</strong></div>
        <div className="roadmap-progress-ring" style={{ '--progress': `${progress * 3.6}deg` } as CSSProperties & { '--progress': string }}>
          <div><strong>{completedCount}<small>/90</small></strong><span>DAYS DONE</span></div>
        </div>
        <div className="roadmap-progress-foot"><span><i className="roadmap-dot complete"/> Completed</span><span><i className="roadmap-dot next"/> Next step</span></div>
      </div>
    </div>

    <section className="roadmap-phase-section">
      <div className="roadmap-section-heading"><div><div className="eyebrow">THE BIG PICTURE</div><h2>Three stages of your journey</h2></div><span>90 DAYS · 13 WEEKS</span></div>
      <div className="roadmap-phase-grid">
        {phaseInfo.map((phase, index) => {
          const phaseDone = studyLogs.filter((log) => log.completed && log.day >= phase.range[0] && log.day <= phase.range[1]).length;
          const phaseTotal = phase.range[1] - phase.range[0] + 1;
          const phasePct = Math.round(phaseDone / phaseTotal * 100);
          const stageTag = index === 0 ? 'BUILD THE BASE' : index === 1 ? 'SPEAK WITH PURPOSE' : 'GET WORK-READY';
          return <article className={`roadmap-phase-card ${phase.color} ${!allCompleted && firstIncomplete >= phase.range[0] && firstIncomplete <= phase.range[1] ? 'active' : ''}`} key={phase.name}>
            <div className="roadmap-phase-number">0{index + 1}</div>
            <div className="roadmap-phase-tag">{stageTag}</div>
            <h3>{phase.name}</h3>
            <p>{phase.description}</p>
            <div className="roadmap-phase-days">DAYS {phase.days}</div>
            <div className="roadmap-phase-track"><i style={{ width: `${phasePct}%` }}/></div>
            <div className="roadmap-phase-foot"><span>{phaseDone} of {phaseTotal} days complete</span><strong>{phasePct}%</strong></div>
          </article>;
        })}
      </div>
    </section>

    <section className="roadmap-route-section">
      <div className="roadmap-section-heading"><div><div className="eyebrow">YOUR STEP-BY-STEP ROUTE</div><h2>The 90-day roadmap</h2><p>Open any day to see its lesson, expected outcome, and practice checklist.</p></div><div className="roadmap-route-key"><span><i className="complete"/> Done</span><span><i className="current"/> Current</span><span><i className="upcoming"/> Upcoming</span></div></div>

      {phaseInfo.map((phase, phaseIndex) => {
        const phaseWeeks = weeks.filter((week) => week.days.length && week.days[0].day >= phase.range[0] && week.days[0].day <= phase.range[1]);
        const phaseDone = studyLogs.filter((log) => log.completed && log.day >= phase.range[0] && log.day <= phase.range[1]).length;
        const phaseTotal = phase.range[1] - phase.range[0] + 1;
        return <div className={`roadmap-route-phase ${phase.color}`} key={phase.name}>
          <div className="roadmap-route-phase-heading">
            <div className="roadmap-route-phase-index">0{phaseIndex + 1}</div>
            <div className="roadmap-route-phase-copy"><span>STAGE {phaseIndex + 1} · DAYS {phase.days}</span><h3>{phase.name}</h3><p>{phase.description}</p></div>
            <div className="roadmap-route-phase-count"><strong>{phaseDone}/{phaseTotal}</strong><span>completed</span></div>
          </div>
          <div className="roadmap-week-list">
            {phaseWeeks.map((week) => {
              const first = week.days[0];
              const last = week.days[week.days.length - 1];
              return <article className={`roadmap-week-card ${week.current ? 'current' : ''} ${week.complete ? 'complete' : ''}`} key={week.week}>
                <div className="roadmap-week-marker"><span>{week.complete ? <Check size={14}/> : week.current ? <Target size={14}/> : String(week.week).padStart(2, '0')}</span></div>
                <div className="roadmap-week-content">
                  <div className="roadmap-week-heading">
                    <div><span className="roadmap-week-kicker">WEEK {String(week.week).padStart(2, '0')} · DAY {first.day}–{last.day}</span><h4>{first.vocabulary}</h4></div>
                    <div className="roadmap-week-status">{week.complete ? <><CheckCircle2 size={14}/> Completed</> : week.current ? <><span className="pulse-dot"/> In progress</> : <>{week.done}/{week.days.length} done</>}</div>
                  </div>
                  <p className="roadmap-week-goal">{last.outcome}</p>
                  <div className="roadmap-day-nodes">
                    {week.days.map((lesson) => {
                      const isDone = completed.has(lesson.day);
                      const isCurrent = !allCompleted && lesson.day === firstIncomplete;
                      return <button type="button" key={lesson.day} className={`roadmap-day-node ${isDone ? 'done' : isCurrent ? 'current' : 'upcoming'}`} onClick={() => onOpenDay(lesson.day)} title={lesson.title}>
                        <span className="roadmap-day-number">{isDone ? <Check size={13}/> : String(lesson.day).padStart(2, '0')}</span>
                        <span className="roadmap-day-title">{lesson.title}</span>
                      </button>;
                    })}
                  </div>
                  {last.day % 7 === 0 || last.day === 90 ? <div className="roadmap-checkpoint"><Flag size={13}/><span>WEEKLY CHECKPOINT</span><strong>{last.challenge}</strong></div> : null}
                </div>
              </article>;
            })}
          </div>
        </div>;
      })}
    </section>
    <div className="roadmap-bottom-note"><Sparkles size={17}/><div><strong>Progress, not perfection.</strong><span>Finish the day’s core activities before moving on. You can revisit any completed lesson whenever you need a refresh.</span></div></div>
  </>;
}

function StudyPlan({ selectedDay, setSelectedDay, showAllDays, setShowAllDays, studyLogs, onComplete }: { selectedDay: number; setSelectedDay: (day: number) => void; showAllDays: boolean; setShowAllDays: (value: boolean) => void; studyLogs: StudyLog[]; onComplete: (day: number, completed: boolean) => void }) {
  const lesson = curriculum.find((item) => item.day === selectedDay)!;
  const completed = studyLogs.some((log) => log.day === selectedDay && log.completed);
  const [activeTab, setActiveTab] = useState<'lesson' | 'practice'>('lesson');
  const [checkedByDay, setCheckedByDay] = useState<Record<number, string[]>>(() => {
    try {
      const saved = localStorage.getItem('english-roadmap-checklists');
      return saved ? JSON.parse(saved) as Record<number, string[]> : {};
    } catch { return {}; }
  });
  const checkedTasks = checkedByDay[selectedDay] || [];
  useEffect(() => {
    try { localStorage.setItem('english-roadmap-checklists', JSON.stringify(checkedByDay)); } catch { /* storage may be disabled */ }
  }, [checkedByDay]);
  const dayLogs = new Map(studyLogs.map((log) => [log.day, log]));
  const select = (day: number) => { setSelectedDay(day); setActiveTab('lesson'); };
  const toggleTask = (task: string, checked: boolean) => {
    setCheckedByDay((current) => {
      const existing = current[selectedDay] || [];
      const next = checked ? [...new Set([...existing, task])] : existing.filter((item) => item !== task);
      return { ...current, [selectedDay]: next };
    });
  };
  return <>
    <PageHeading eyebrow={`ROADMAP · DAY ${String(lesson.day).padStart(2, '0')}`} title={lesson.title} description="Your daily lesson workspace. Learn the pattern, practice it in context, and mark the day complete when you can use it." action={<div className="roadmap-stat"><strong>{studyLogs.filter((log) => log.completed).length}/90</strong><span>days completed</span></div>}/>
    <div className="plan-layout"><section className="panel day-picker-panel"><div className="panel-heading"><div><div className="eyebrow">PICK A DAY</div><h3>Daily lessons</h3></div><button className="icon-button" title={showAllDays ? 'Show current phase' : 'Show all days'} onClick={() => setShowAllDays(!showAllDays)}><MoreHorizontal size={18}/></button></div><div className="day-grid">{curriculum.filter((item) => showAllDays || item.phase === lesson.phase).map((item) => { const done = dayLogs.get(item.day)?.completed; return <button key={item.day} className={`day-cell ${selectedDay === item.day ? 'selected' : ''} ${done ? 'done' : ''}`} onClick={() => select(item.day)}><span>{String(item.day).padStart(2, '0')}</span>{done ? <Check size={11}/> : <i/>}</button>; })}</div><div className="day-legend"><span><i className="selected-dot"/> Selected</span><span><i className="done-dot"/> Completed</span><span><i className="pending-dot"/> Pending</span></div></section>
    <section className="panel lesson-panel"><div className="lesson-panel-top"><div><div className="eyebrow">DAY {String(lesson.day).padStart(2, '0')} · WEEK {lesson.week}</div><span className={`phase-label ${lesson.phase === 'Foundation' ? 'blue' : lesson.phase === 'Communication' ? 'violet' : 'amber'}`}>{lesson.phase}</span></div><div className="lesson-pager"><button className="icon-button" disabled={selectedDay === 1} onClick={() => select(Math.max(1, selectedDay - 1))}><ChevronLeft size={17}/></button><button className="icon-button" disabled={selectedDay === 90} onClick={() => select(Math.min(90, selectedDay + 1))}><ChevronRight size={17}/></button></div></div><h2>{lesson.title}</h2><p className="lesson-intro">{lesson.focus}</p><div className="lesson-tabs"><button className={activeTab === 'lesson' ? 'active' : ''} onClick={() => setActiveTab('lesson')}>Lesson brief</button><button className={activeTab === 'practice' ? 'active' : ''} onClick={() => setActiveTab('practice')}>Practice checklist</button></div>{activeTab === 'lesson' ? <div className="lesson-detail"><div className="detail-tile"><span><BookOpen size={15}/> Grammar & language</span><p>{lesson.grammar}</p></div><div className="detail-tile"><span><Brain size={15}/> Vocabulary theme</span><p>{lesson.vocabulary}</p></div><div className="outcome-box"><div className="outcome-icon"><Target size={17}/></div><div><strong>By the end of today</strong><p>{lesson.outcome}</p></div></div><div className="lesson-task-list"><strong>Today's four learning strands</strong>{[{name:'Vocabulary + language pattern',time:'45 min',detail:'Learn 8–12 useful phrases and notice the grammar pattern.'},{name:'Listening + reading input',time:'45 min',detail:'Understand a short, level-appropriate lesson or dialogue.'},{name:'Speaking + pronunciation',time:'45 min',detail:'Shadow a model, then speak in your own words.'},{name:'Writing + fluency review',time:'45 min',detail:'Write original sentences and repeat familiar language smoothly.'}].map((task) => <div className="lesson-flow-item" key={task.name}><Check size={14}/><span><strong>{task.name}</strong><small>{task.detail}</small></span><em>{task.time}</em></div>)}</div><div className="lesson-bottom-actions"><button className="btn outline" onClick={() => setActiveTab('practice')}>Open checklist <ArrowRight size={15}/></button>{completed ? <button className="btn success" onClick={() => onComplete(selectedDay, false)}>Reopen this day <RefreshCw size={14}/></button> : <button className="btn primary" onClick={() => setActiveTab('practice')}>Complete daily activities <CheckCheck size={15}/></button>}</div></div> : <div className="checklist-view"><p>Complete all core activities before marking this day finished. Your checklist is saved separately for every day in this browser, so you can pause and return later.</p>{lesson.tasks.map((task, index) => <label className={`check-task ${checkedTasks.includes(task) ? 'checked' : ''}`} key={task}><input type="checkbox" checked={checkedTasks.includes(task)} onChange={(event) => toggleTask(task, event.target.checked)}/><span className="custom-check"><Check size={12}/></span><span><strong>Activity {index + 1}</strong><small>{task}</small></span></label>)}<div className="challenge-box"><Sparkles size={17}/><div><strong>Daily speaking challenge</strong><p>{lesson.challenge}</p></div></div><button className="btn primary full" onClick={() => onComplete(selectedDay, true)} disabled={checkedTasks.length < lesson.tasks.length}>Finish this day <CheckCheck size={15}/></button></div>}</section></div>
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
