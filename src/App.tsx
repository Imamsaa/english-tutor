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
  const progress = Math.round((completedCount / 90) * 100);
  const allCompleted = completedCount >= 90;
  const completed = new Set(studyLogs.filter((log) => log.completed).map((log) => log.day));
  const currentLesson = curriculum.find((lesson) => lesson.day === firstIncomplete) || curriculum[89];

  const stages = phaseInfo.map((phase, phaseIndex) => {
    const weeks = Array.from({ length: 13 }, (_, index) => index + 1)
      .map((week) => {
        const days = curriculum.filter((lesson) => lesson.week === week);
        const done = days.filter((lesson) => completed.has(lesson.day)).length;
        const current = !allCompleted && days.some((lesson) => lesson.day === firstIncomplete);
        return {
          week,
          days,
          done,
          complete: days.length > 0 && done === days.length,
          current,
        };
      })
      .filter((week) => week.days.length > 0 &&
        week.days[0].day >= phase.range[0] &&
        week.days[0].day <= phase.range[1]);
    const phaseDone = weeks.reduce((sum, week) => sum + week.done, 0);
    const phaseTotal = weeks.reduce((sum, week) => sum + week.days.length, 0);
    return { phase, phaseIndex, weeks, phaseDone, phaseTotal };
  });

  return <>
    <section className="pathway-header">
      <div className="pathway-heading-copy">
        <div className="eyebrow"><Route size={13}/> YOUR ENGLISH LEARNING PATH</div>
        <h1>English for Remote Work</h1>
        <p>A guided path from beginner English to confident communication for a web developer or programmer.</p>
        <div className="pathway-target"><span>LEARNING GOAL</span><strong>{profile?.targetRole || 'Web Developer / Programmer'}</strong></div>
      </div>
      <button className="btn primary pathway-continue" onClick={() => onOpenDay(firstIncomplete)}>
        {allCompleted ? 'Review final lesson' : completedCount === 0 ? 'Start the roadmap' : `Continue · Day ${firstIncomplete}`}
        <ArrowRight size={16}/>
      </button>
    </section>

    <section className="pathway-progress" aria-label="Roadmap progress">
      <div className="pathway-progress-top">
        <div className="pathway-progress-stat"><strong>{progress}%</strong><span>overall progress</span></div>
        <div className="pathway-progress-stat"><strong>{completedCount}<small> / 90</small></strong><span>lessons completed</span></div>
        <div className="pathway-progress-stat"><strong>13</strong><span>weekly topics</span></div>
        <div className="pathway-progress-stat"><strong>3</strong><span>learning stages</span></div>
      </div>
      <div className="pathway-progress-track"><span style={{ width: `${progress}%` }}/></div>
      <div className="pathway-progress-caption"><span>{completedCount} of 90 daily lessons completed</span><span>{90 - completedCount} remaining</span></div>
    </section>

    <section className="roadmap-map-section">
      <div className="roadmap-map-toolbar">
        <div>
          <div className="eyebrow">INTERACTIVE ROADMAP</div>
          <h2>Your learning path</h2>
          <p>Follow the connected topics from top to bottom. Select any daily node to open its lesson and checklist.</p>
        </div>
        <div className="roadmap-map-legend" aria-label="Lesson status legend">
          <span><i className="legend-dot legend-done"/> Completed</span>
          <span><i className="legend-dot legend-current"/> Current</span>
          <span><i className="legend-dot legend-upcoming"/> Upcoming</span>
        </div>
      </div>

      <div className="roadmap-map">
        {stages.map(({ phase, phaseIndex, weeks, phaseDone, phaseTotal }) => {
          const phasePercent = phaseTotal ? Math.round((phaseDone / phaseTotal) * 100) : 0;
          const phaseCurrent = weeks.some((week) => week.current);
          const phaseComplete = phaseDone === phaseTotal;
          return <section className={`map-stage ${phase.color} ${phaseCurrent ? 'stage-current' : ''} ${phaseComplete ? 'stage-complete' : ''}`} key={phase.name}>
            <header className="map-stage-heading">
              <div className="map-stage-node">
                <span className="map-stage-index">STAGE 0{phaseIndex + 1}</span>
                <strong>{phase.name}</strong>
                <small>DAYS {phase.days}</small>
              </div>
              <div className="map-stage-info">
                <p>{phase.description}</p>
                <div className="map-stage-progress-line"><span style={{ width: `${phasePercent}%` }}/></div>
                <div className="map-stage-progress-label">
                  <span>{phaseDone} / {phaseTotal} lessons completed</span>
                  <strong>{phasePercent}%</strong>
                </div>
              </div>
              <span className="map-stage-state">{phaseComplete ? <><CheckCircle2 size={14}/> Completed</> : phaseCurrent ? <><span className="map-current-pulse"/> In progress</> : 'Not started'}</span>
            </header>

            <div className="map-week-list">
              {weeks.map((week) => {
                const first = week.days[0];
                const last = week.days[week.days.length - 1];
                const weekPercent = week.days.length ? Math.round((week.done / week.days.length) * 100) : 0;
                const state = week.complete ? 'complete' : week.current ? 'current' : 'upcoming';
                return <article className={`map-week ${state}`} key={week.week}>
                  <div className="map-week-rail">
                    <span className="map-week-rail-node">{week.complete ? <Check size={13}/> : String(week.week).padStart(2, '0')}</span>
                  </div>
                  <div className="map-week-content">
                    <div className="map-week-heading">
                      <div className="map-week-topic-node">
                        <span>WEEK {String(week.week).padStart(2, '0')} · DAYS {first.day}–{last.day}</span>
                        <strong>{first.vocabulary}</strong>
                      </div>
                      <div className="map-week-summary">
                        <span className={`map-week-status ${state}`}>{week.complete ? 'Completed' : week.current ? 'Current topic' : 'Upcoming'}</span>
                        <strong>{week.done}/{week.days.length}</strong>
                        <small>lessons</small>
                      </div>
                    </div>
                    <p className="map-week-outcome"><Target size={13}/><span>{last.outcome}</span></p>
                    <div className="map-topic-branches">
                      {week.days.map((lesson) => {
                        const isDone = completed.has(lesson.day);
                        const isCurrent = !allCompleted && lesson.day === firstIncomplete;
                        const dayState = isDone ? 'done' : isCurrent ? 'current' : 'upcoming';
                        return <button
                          type="button"
                          key={lesson.day}
                          className={`map-topic-node ${dayState}`}
                          onClick={() => onOpenDay(lesson.day)}
                          aria-label={`Open Day ${lesson.day}: ${lesson.title}`}
                          aria-current={isCurrent ? 'step' : undefined}
                          title={`Day ${lesson.day}: ${lesson.title}`}
                        >
                          <span className="map-topic-topline">
                            <span className="map-topic-day">DAY {String(lesson.day).padStart(2, '0')}</span>
                            <span className="map-topic-status">{isDone ? <Check size={13}/> : isCurrent ? <span className="map-current-pulse"/> : <span className="map-topic-empty"/>}</span>
                          </span>
                          <strong>{lesson.title}</strong>
                          <span className="map-topic-action">Open lesson <ArrowRight size={11}/></span>
                        </button>;
                      })}
                    </div>
                    {(last.day % 7 === 0 || last.day === 90) && <div className="map-week-checkpoint"><Flag size={13}/><span>WEEKLY CHECKPOINT</span><strong>{last.challenge}</strong></div>}
                    <div className="map-week-progress"><span style={{ width: `${weekPercent}%` }}/></div>
                  </div>
                </article>;
              })}
            </div>
          </section>;
        })}
      </div>
    </section>
    <div className="roadmap-map-note"><Sparkles size={16}/><span><strong>How to use this roadmap:</strong> start with Day 01, complete the four activities in each lesson, then move to the next topic. You can open any node again to review it.</span></div>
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
