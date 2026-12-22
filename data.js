const weeks = [
  { phase: 'Foundation', theme: 'Sound & survival English', grammar: 'Alphabet, letter names, basic sounds, sentence rhythm', outcome: 'Introduce yourself clearly and ask for repetition.', days: [
    ['Baseline & learning setup', 'Record a 60-second self-introduction. Notice what feels difficult.', 'Say your name, role, and one reason for learning English.'],
    ['Greetings and polite expressions', 'Practice hello, good morning, nice to meet you, and thank you.', 'Start and end a short friendly conversation.'],
    ['Alphabet and spelling names', 'Practice letter names and spelling your name and email address.', 'Spell your name and a simple email address.'],
    ['Pronunciation: vowels and final sounds', 'Listen, repeat, and record short words. Focus on clear endings.', 'Make yourself understandable with slow, clear speech.'],
    ['Numbers, dates, and time', 'Practice numbers, weekdays, dates, and meeting times.', 'Tell someone when you are available.'],
    ['Classroom and clarification phrases', 'Use please repeat, slower please, what does it mean, and I do not understand.', 'Ask for clarification instead of going silent.'],
    ['Week 1 review: first introduction', 'Review your phrases and repeat the baseline recording.', 'Give a 60–90 second self-introduction.'],
  ] },
  { phase: 'Foundation', theme: 'Build your first sentences', grammar: 'Subject pronouns, be (am/is/are), articles, adjectives', outcome: 'Describe yourself, your role, and familiar objects.', days: [
    ['Subject pronouns', 'Use I, you, he, she, it, we, and they in short statements.', 'Create ten correct subject + verb sentences.'],
    ['Verb be: am / is / are', 'Build positive sentences and contractions.', 'Describe who you are and what your role is.'],
    ['Negative sentences with be', 'Use am not, is not, and are not.', 'Explain what you are not and what is not ready.'],
    ['Yes/no questions with be', 'Make and answer questions such as Are you ready?', 'Ask five simple questions and answer them.'],
    ['Articles and singular/plural nouns', 'Practice a, an, the, and regular plurals.', 'Describe items on your desk.'],
    ['Adjectives and basic descriptions', 'Use useful adjectives for people, tools, and projects.', 'Describe your laptop and a website.'],
    ['Week 2 review: my profile', 'Combine pronouns, be, nouns, and adjectives.', 'Write and speak a short personal profile.'],
  ] },
  { phase: 'Foundation', theme: 'Daily life and routines', grammar: 'Simple Present, do/does, frequency adverbs, prepositions of time', outcome: 'Explain your daily routine and ask about habits.', days: [
    ['Common action verbs', 'Learn work, study, build, teach, write, read, and practice.', 'Describe ten actions you do regularly.'],
    ['Simple Present: positive', 'Use base verb and third-person -s.', 'Explain your daily work routine.'],
    ['Simple Present: negative', 'Use do not and does not.', 'Describe things you do not do.'],
    ['Simple Present: questions', 'Use do and does to ask about habits.', 'Interview someone about their routine.'],
    ['Frequency adverbs', 'Use always, usually, often, sometimes, and never.', 'Explain how often you practice English.'],
    ['Time expressions and prepositions', 'Practice at, on, in, every day, and once a week.', 'Explain your weekly study schedule.'],
    ['Week 3 review: my typical day', 'Speak from morning to evening without reading a script.', 'Give a 90-second routine description.'],
  ] },
  { phase: 'Foundation', theme: 'Questions and past experiences', grammar: 'Wh- questions, Simple Past, was/were, regular and common irregular verbs', outcome: 'Tell a short story about yesterday or a past project.', days: [
    ['Wh- questions', 'Practice what, where, when, why, who, which, and how.', 'Ask clear follow-up questions.'],
    ['Simple Past: was / were', 'Describe where you were and how something was.', 'Talk about a past day.'],
    ['Simple Past: regular verbs', 'Add -ed and notice common pronunciation patterns.', 'Describe tasks you finished yesterday.'],
    ['Common irregular verbs', 'Learn went, made, built, wrote, saw, had, and did.', 'Describe a previous project.'],
    ['Past negatives and questions', 'Use did not and did in questions.', 'Ask what someone did last week.'],
    ['Story order and connectors', 'Use first, then, after that, because, and finally.', 'Tell a story in a clear sequence.'],
    ['Week 4 review: a project story', 'Prepare a simple story about a project you completed.', 'Explain what you built and what you learned.'],
  ] },
  { phase: 'Communication', theme: 'Plans, requests, and ability', grammar: 'Going to, will, can/could, should, must, polite requests', outcome: 'Talk about plans, ability, and ask for help politely.', days: [
    ['Future plans: going to', 'Describe planned tasks and study goals.', 'Explain what you are going to do tomorrow.'],
    ['Future predictions: will', 'Make simple predictions and promises.', 'Say when you will finish a task.'],
    ['Can and cannot', 'Describe skills and limitations.', 'Explain what tools and tasks you can handle.'],
    ['Could: polite requests', 'Ask for help without sounding too direct.', 'Request clarification or a code review.'],
    ['Should and must', 'Give advice and explain requirements.', 'Explain what a project should include.'],
    ['Invitations and availability', 'Suggest times and respond to meeting invitations.', 'Arrange a short online meeting.'],
    ['Week 5 review: plan a sprint', 'Combine future and modal verbs.', 'Explain a simple plan for the next workday.'],
  ] },
  { phase: 'Communication', theme: 'Actions happening now', grammar: 'Present Continuous, Simple Present vs Present Continuous', outcome: 'Describe what is in progress and give a status update.', days: [
    ['Present Continuous: positive', 'Use am/is/are + verb-ing.', 'Describe what you are working on now.'],
    ['Present Continuous: questions', 'Ask what teammates are doing.', 'Ask for a live project update.'],
    ['Present vs present continuous', 'Separate routines from actions happening now.', 'Explain your normal routine and current task.'],
    ['Status words: blocked, ready, pending', 'Practice project status vocabulary.', 'Report task status accurately.'],
    ['Explaining a process', 'Use first, next, then, after that, and finally.', 'Explain how you build a simple web page.'],
    ['Giving short progress updates', 'Use completed, working on, waiting for, and next.', 'Deliver a concise daily update.'],
    ['Week 6 review: stand-up meeting', 'Role-play yesterday, today, and blockers.', 'Complete a 3-part daily stand-up.'],
  ] },
  { phase: 'Communication', theme: 'Listening and conversation stamina', grammar: 'Present Perfect basics, ever/never, already/yet, question follow-ups', outcome: 'Maintain a five-minute guided conversation.', days: [
    ['Present Perfect: experience', 'Use have/has + past participle for experiences.', 'Talk about tools and projects you have used.'],
    ['Ever and never', 'Ask and answer experience questions.', 'Discuss experience with programming tools.'],
    ['Already, yet, and just', 'Describe task progress and recent completion.', 'Say what is finished and what is not finished yet.'],
    ['Listening for main ideas', 'Listen once for context, then again for details.', 'Summarize a short conversation.'],
    ['Listening for keywords', 'Catch names, dates, tasks, and action items.', 'Write down three meeting action items.'],
    ['Follow-up questions', 'Use really, why, how, when, and what happened next.', 'Keep a conversation moving.'],
    ['Week 7 review: five-minute conversation', 'Combine past, present, and experience questions.', 'Maintain a guided conversation for five minutes.'],
  ] },
  { phase: 'Communication', theme: 'Professional writing basics', grammar: 'Sentence connectors, countable nouns, polite phrases, email structure', outcome: 'Write a clear short message and a basic work email.', days: [
    ['Chat messages at work', 'Write concise greetings, updates, and questions.', 'Send a clear three-sentence work message.'],
    ['Polite and direct language', 'Choose could you, would you mind, please, and thanks.', 'Rewrite blunt messages politely.'],
    ['Email subject and opening', 'Write useful subject lines and greetings.', 'Create an email opening for a client.'],
    ['Explaining a problem in writing', 'Use the issue, impact, what you tried, and request pattern.', 'Write a bug report in simple English.'],
    ['Connectors: and, but, because, so', 'Join ideas without creating very long sentences.', 'Explain a problem and its cause.'],
    ['Proofreading a message', 'Check verb, tense, articles, punctuation, and clarity.', 'Edit your own work message.'],
    ['Week 8 review: workplace email', 'Write a short status or follow-up email.', 'Send a readable professional email draft.'],
  ] },
  { phase: 'Professional English', theme: 'Remote work communication', grammar: 'Polite clarification, sequencing, conditionals basics, concise summaries', outcome: 'Join a simple meeting and communicate next steps.', days: [
    ['Remote-work vocabulary', 'Learn async, sync, stand-up, handoff, blocker, and sprint.', 'Explain the basic structure of a remote team.'],
    ['Joining and leaving meetings', 'Practice introductions, transitions, and polite exits.', 'Open and close a short meeting.'],
    ['Agreeing and disagreeing', 'Use I agree, I see your point, however, and maybe.', 'Share an opinion respectfully.'],
    ['Clarifying requirements', 'Ask specific questions about expected behavior.', 'Clarify a feature requirement.'],
    ['Estimating time', 'Use should take, might take, and it depends.', 'Estimate a simple task and state assumptions.'],
    ['Summarizing decisions', 'Use we decided, the next step is, and action item.', 'Summarize a short team discussion.'],
    ['Week 9 review: project kickoff', 'Simulate a small project kickoff meeting.', 'Explain scope, deadline, and next steps.'],
  ] },
  { phase: 'Professional English', theme: 'Developer communication', grammar: 'Cause and effect, comparisons, conditionals with if, technical explanations', outcome: 'Explain a bug, solution, and code change to a teammate.', days: [
    ['Explaining a feature', 'Describe what a feature does and who uses it.', 'Explain a login or search feature.'],
    ['Explaining a bug', 'Describe expected behavior versus actual behavior.', 'Give a clear verbal bug report.'],
    ['Cause and effect', 'Use because, so, therefore, and that causes.', 'Explain why a bug happens.'],
    ['Suggesting solutions', 'Use we could, I suggest, and another option is.', 'Suggest two possible fixes.'],
    ['Code review language', 'Practice naming files, functions, changes, and risks.', 'Explain a code review comment.'],
    ['Deployment and release updates', 'Use deployed, tested, rolled back, and live.', 'Give a release status update.'],
    ['Week 10 review: explain a technical issue', 'Combine a problem, impact, cause, and next step.', 'Explain a bug and proposed fix in 2 minutes.'],
  ] },
  { phase: 'Professional English', theme: 'Interview preparation', grammar: 'Past experience, present strengths, future goals, STAR answer structure', outcome: 'Answer common junior developer interview questions.', days: [
    ['Tell me about yourself', 'Build a concise professional introduction.', 'Deliver a 60–90 second interview introduction.'],
    ['Describe your projects', 'Explain goal, stack, role, challenge, and result.', 'Present one portfolio project.'],
    ['Strengths and improvement areas', 'Talk honestly about strengths and learning goals.', 'Answer two personal interview questions.'],
    ['Behavioral questions: STAR', 'Use situation, task, action, and result.', 'Tell one structured problem-solving story.'],
    ['Technical explanations in simple English', 'Explain an HTML, CSS, JavaScript, or API concept.', 'Explain a technical concept to a non-technical person.'],
    ['Questions for the interviewer', 'Ask about team, workflow, expectations, and onboarding.', 'Prepare five thoughtful questions.'],
    ['Week 11 review: mock interview', 'Complete a guided interview with follow-up questions.', 'Record a 10-minute mock interview.'],
  ] },
  { phase: 'Professional English', theme: 'Independent workplace communication', grammar: 'Review of tenses, modals, question forms, cohesive speaking', outcome: 'Handle common communication breakdowns and handoffs.', days: [
    ['Handling misunderstandings', 'Confirm details and restate what you heard.', 'Resolve a simulated misunderstanding.'],
    ['Negotiating deadlines', 'Explain constraints, offer options, and agree on a date.', 'Negotiate a realistic delivery date.'],
    ['Giving and receiving feedback', 'Use specific, kind, actionable feedback language.', 'Give feedback on a sample task.'],
    ['Async handoff notes', 'Write context, current status, blockers, and next steps.', 'Write a handoff message for another developer.'],
    ['Client revisions and scope', 'Discuss changes, priorities, and impact on timeline.', 'Respond to a client change request.'],
    ['Longer listening and summarizing', 'Listen for decisions, risks, owners, and dates.', 'Summarize a longer work conversation.'],
    ['Week 12 review: remote-work day', 'Simulate chat, meeting, blocker, and handoff.', 'Complete a mini remote-work communication day.'],
  ] },
  { phase: 'Professional English', theme: 'Final bootcamp and assessment', grammar: 'Targeted review based on mistakes from Days 1–84', outcome: 'Demonstrate practical communication readiness for an entry-level remote role.', days: [
    ['Personal baseline comparison', 'Compare your Day 1 recording with a new recording.', 'Identify three improvements and two remaining gaps.'],
    ['Full speaking assessment', 'Introduce yourself, describe a project, and answer follow-ups.', 'Speak for 4–5 minutes with clear structure.'],
    ['Listening assessment', 'Listen to a short meeting and capture action items.', 'Capture the owner, task, and deadline.'],
    ['Writing assessment', 'Write a status update and a professional email.', 'Submit two polished workplace messages.'],
    ['Mock interview assessment', 'Complete a structured junior developer interview.', 'Answer common questions with relevant examples.'],
    ['Remote-work simulation and next plan', 'Complete a stand-up, clarify a requirement, and send a handoff.', 'Create a personal 30-day continuation plan.'],
  ] },
];

const curriculum = weeks.flatMap((week, weekIndex) => week.days.map((day, dayIndex) => {
  const dayNumber = weekIndex * 7 + dayIndex + 1;
  return {
    day: dayNumber,
    week: weekIndex + 1,
    phase: week.phase,
    title: day[0],
    focus: day[1],
    grammar: week.grammar,
    vocabulary: week.theme,
    outcome: day[2],
    tasks: [
      'Learn 8–12 useful words or phrases and review due flashcards.',
      'Complete one beginner-appropriate listening or reading activity.',
      'Speak for at least 5 minutes and record a short response.',
      'Write 3–6 original sentences using today’s language.',
    ],
    challenge: day[2],
  };
})).slice(0, 90);

const phaseInfo = [
  { name: 'Foundation', days: '01–28', range: [1, 28], color: 'blue', description: 'Build core vocabulary, sentence patterns, pronunciation, and everyday conversation.' },
  { name: 'Communication', days: '29–56', range: [29, 56], color: 'violet', description: 'Express plans, describe ongoing work, understand longer input, and write clear messages.' },
  { name: 'Professional English', days: '57–90', range: [57, 90], color: 'amber', description: 'Practice meetings, developer communication, interviews, and remote-work scenarios.' },
];


const RESOURCE_CATALOG = {
  voa: {
    title: "Let's Learn English — Level 1",
    provider: "Voice of America",
    type: "Free beginner course",
    level: "Beginner",
    url: "https://learningenglish.voanews.com/p/5644.html"
  },
  bcGrammar: {
    title: "A1–A2 Grammar",
    provider: "British Council",
    type: "Interactive grammar lessons",
    level: "A1–A2",
    url: "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2"
  },
  bcVocabulary: {
    title: "A1–A2 Vocabulary",
    provider: "British Council",
    type: "Vocabulary practice",
    level: "A1–A2",
    url: "https://learnenglish.britishcouncil.org/free-resources/vocabulary/a1-a2"
  },
  bcListening: {
    title: "Listening practice",
    provider: "British Council",
    type: "Audio lessons by level",
    level: "A1–B2",
    url: "https://learnenglish.britishcouncil.org/free-resources/listening"
  },
  bcSpeaking: {
    title: "Speaking practice",
    provider: "British Council",
    type: "Video, useful phrases and exercises",
    level: "A1–B2",
    url: "https://learnenglish.britishcouncil.org/free-resources/speaking"
  },
  bcWriting: {
    title: "Writing practice",
    provider: "British Council",
    type: "Model texts and exercises",
    level: "A1–C1",
    url: "https://learnenglish.britishcouncil.org/free-resources/writing"
  },
  bcReading: {
    title: "Reading practice",
    provider: "British Council",
    type: "Reading texts and comprehension",
    level: "A1–C1",
    url: "https://learnenglish.britishcouncil.org/free-resources/reading"
  },
  email: {
    title: "English for Emails",
    provider: "British Council",
    type: "Workplace email course",
    level: "A2–B1",
    url: "https://learnenglish.britishcouncil.org/free-resources/business/english-emails"
  },
  business: {
    title: "Business English",
    provider: "British Council",
    type: "Workplace communication resources",
    level: "Multiple levels",
    url: "https://learnenglish.britishcouncil.org/free-resources/business"
  },
  interviews: {
    title: "Job Interviews",
    provider: "British Council",
    type: "Interview preparation and exercises",
    level: "B1–B2",
    url: "https://learnenglish.britishcouncil.org/free-resources/business/business/magazine/job-interviews"
  },
  youreHired: {
    title: "You're Hired",
    provider: "British Council",
    type: "Video series about recruitment",
    level: "B1–B2",
    url: "https://learnenglish.britishcouncil.org/free-resources/business/youre-hired"
  },
  mdnGlossary: {
    title: "MDN Web Technology Glossary",
    provider: "MDN / Mozilla",
    type: "Technical vocabulary reference",
    level: "Developer reference",
    url: "https://developer.mozilla.org/en-US/docs/Glossary"
  },
  mdnLearn: {
    title: "Learn Web Development",
    provider: "MDN / Mozilla",
    type: "Frontend learning guides",
    level: "Beginner–intermediate",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development."
  },
  cambridge: {
    title: "Cambridge Dictionary",
    provider: "Cambridge University Press",
    type: "Definitions, examples and pronunciation",
    level: "All levels",
    url: "https://dictionary.cambridge.org/"
  },
  youglish: {
    title: "YouGlish",
    provider: "YouGlish",
    type: "Pronunciation in real video context",
    level: "All levels",
    url: "https://youglish.com/"
  },
  bcA1: {
    title: "A1 Beginner English",
    provider: "British Council",
    type: "A1 skills and learning guide",
    level: "A1",
    url: "https://learnenglish.britishcouncil.org/level/understand-your-level/a1-elementary"
  }
};

const WEEKLY_CORE = {
  1: "voa",
  2: "bcGrammar",
  3: "bcVocabulary",
  4: "bcGrammar",
  5: "bcGrammar",
  6: "bcListening",
  7: "bcSpeaking",
  8: "email",
  9: "business",
  10: "mdnGlossary",
  11: "interviews",
  12: "business",
  13: "voa"
};

function getRecommendedResources(lesson) {
  const topic = (lesson.title + " " + lesson.focus + " " + lesson.grammar + " " + lesson.vocabulary).toLowerCase();
  let support = ["bcVocabulary", "bcListening"];

  if (/pronunciation|vowel|sound|alphabet|spelling/.test(topic)) {
    support = ["youglish", "cambridge"];
  } else if (/email|writing|message|proofread|handoff|note|report|invitation/.test(topic)) {
    support = ["bcWriting", "email"];
  } else if (/interview|portfolio|strength|weakness|recruit|tell me about yourself/.test(topic)) {
    support = ["interviews", "youreHired"];
  } else if (/developer|technical|code|bug|deployment|feature|api|function/.test(topic)) {
    support = ["mdnGlossary", "mdnLearn"];
  } else if (/meeting|remote|client|negotiat|feedback|agree|disagree|sprint|stand-up|status|request/.test(topic)) {
    support = ["business", "bcSpeaking"];
  } else if (/listen|conversation|story|question|introduc|greeting|availability|schedule/.test(topic)) {
    support = ["bcListening", "bcSpeaking"];
  } else if (/grammar|pronoun|verb|tense|article|adjective|sentence|preposition/.test(topic)) {
    support = ["bcGrammar", "bcVocabulary"];
  } else {
    support = ["bcVocabulary", "bcReading"];
  }

  const ids = [...new Set([WEEKLY_CORE[lesson.week], ...support])].slice(0, 3);
  return ids.map((id) => ({ id, ...RESOURCE_CATALOG[id] }));
}

curriculum.forEach((lesson) => {
  lesson.resources = getRecommendedResources(lesson);
});

window.ENGLISH_ROADMAP = { curriculum, phaseInfo, resources: RESOURCE_CATALOG };
