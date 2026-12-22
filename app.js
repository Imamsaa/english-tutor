(() => {
  "use strict";

  const DATA = window.ENGLISH_ROADMAP;
  if (!DATA || !Array.isArray(DATA.curriculum) || !Array.isArray(DATA.phaseInfo)) {
    document.body.innerHTML = '<main class="fatal-error"><h1>Roadmap data could not load</h1><p>Refresh the page and check that data.js is next to index.html.</p></main>';
    return;
  }

  const lessons = DATA.curriculum;
  const phases = DATA.phaseInfo;
  const RESOURCE_CATALOG = DATA.resources;
  const PROGRESS_KEY = "english-roadmap-progress-v1";
  const CHECKLIST_KEY = "english-roadmap-checklists";
  const SELECTED_KEY = "english-roadmap-selected-day-v1";

  function readSelectedDay() {
    try {
      const value = Number(localStorage.getItem(SELECTED_KEY));
      return Number.isInteger(value) && value >= 1 && value <= 90 ? value : 1;
    } catch {
      return 1;
    }
  }

  const state = {
    progress: readJSON(PROGRESS_KEY, []),
    checklist: readJSON(CHECKLIST_KEY, {}),
    selectedDay: readSelectedDay(),
    search: "",
    showResources: false,
  };

  function readJSON(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return value === null ? fallback : value;
    } catch {
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(state.progress));
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state.checklist));
      localStorage.setItem(SELECTED_KEY, String(state.selectedDay));
    } catch {
      showToast("Browser storage is unavailable. Progress may not be saved.");
    }
  }

  function completedSet() {
    return new Set(state.progress.filter(item => item.completed).map(item => item.day));
  }

  function getFirstIncomplete() {
    const completed = completedSet();
    return lessons.find(item => !completed.has(item.day))?.day || 90;
  }

  function getLesson(day) {
    return lessons.find(item => item.day === Number(day)) || lessons[0];
  }

  function getProgressCount() {
    return completedSet().size;
  }

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function updateProgressUI() {
    const count = getProgressCount();
    const percent = Math.round(count / 90 * 100);
    const remaining = 90 - count;
    const ids = ["sidebar-count", "overall-completed"];
    ids.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = count; });
    document.getElementById("sidebar-percent").textContent = percent + "%";
    document.getElementById("sidebar-bar").style.width = percent + "%";
    document.getElementById("sidebar-message").textContent = count === 0
      ? "Start with the first topic."
      : count === 90 ? "Roadmap completed. Great work!"
      : "Keep going. Your next lesson is ready.";
    document.getElementById("overall-remaining").textContent = remaining;
    document.getElementById("overall-percent").textContent = percent + "%";
    document.getElementById("overall-bar").style.width = percent + "%";
  }

  function phaseForDay(day) {
    return phases.find(phase => day >= phase.range[0] && day <= phase.range[1]) || phases[0];
  }

  function renderMap() {
    const root = document.getElementById("roadmap-map");
    const completed = completedSet();
    const currentDay = getFirstIncomplete();
    const term = state.search.trim().toLowerCase();
    const visibleLessons = term
      ? lessons.filter(lesson => {
          const text = [lesson.title, lesson.focus, lesson.grammar, lesson.vocabulary, lesson.outcome, "week " + lesson.week, "day " + lesson.day].join(" ").toLowerCase();
          return text.includes(term);
        })
      : lessons;

    document.getElementById("visible-count").textContent =
      visibleLessons.length + (visibleLessons.length === 1 ? " lesson" : " lessons");

    if (!visibleLessons.length) {
      root.innerHTML = '<div class="no-results"><strong>No matching topic</strong><p>Try another keyword, such as grammar, speaking, interview, or developer.</p></div>';
      updateProgressUI();
      return;
    }

    const lessonNode = lesson => {
      const isDone = completed.has(lesson.day);
      const isCurrent = lesson.day === currentDay;
      const status = isDone ? "completed" : isCurrent ? "current" : "todo";
      const icon = isDone ? "✓" : isCurrent ? "●" : "○";
      return '<button class="day-node ' + status + (state.selectedDay === lesson.day ? ' selected' : '') +
        '" type="button" data-select-day="' + lesson.day + '" title="' + esc(lesson.title) + '">' +
        '<span class="day-number">DAY ' + String(lesson.day).padStart(2, "0") + '</span>' +
        '<strong>' + esc(lesson.title) + '</strong>' +
        '<span class="day-status-icon">' + icon + '</span></button>';
    };

    root.innerHTML = phases.map((phase, phaseIndex) => {
      const phaseLessons = visibleLessons.filter(lesson => lesson.day >= phase.range[0] && lesson.day <= phase.range[1]);
      if (!phaseLessons.length) return "";
      const phaseAll = lessons.filter(lesson => lesson.day >= phase.range[0] && lesson.day <= phase.range[1]);
      const phaseDone = phaseAll.filter(lesson => completed.has(lesson.day)).length;
      const phasePercent = Math.round(phaseDone / phaseAll.length * 100);
      const phaseIsCurrent = currentDay >= phase.range[0] && currentDay <= phase.range[1];
      const phaseComplete = phaseDone === phaseAll.length;
      const weekNumbers = [...new Set(phaseLessons.map(lesson => lesson.week))];

      const weekMarkup = weekNumbers.map(weekNumber => {
        const weekLessons = phaseLessons.filter(lesson => lesson.week === weekNumber);
        const allWeekLessons = lessons.filter(lesson => lesson.week === weekNumber);
        const done = allWeekLessons.filter(lesson => completed.has(lesson.day)).length;
        const weekCurrent = currentDay >= allWeekLessons[0].day && currentDay <= allWeekLessons[allWeekLessons.length - 1].day;
        const weekComplete = done === allWeekLessons.length;
        const week = allWeekLessons[0];
        const weekPct = Math.round(done / allWeekLessons.length * 100);
        const status = weekComplete ? "complete" : weekCurrent ? "current" : "todo";

        // Alternate the hub position and branch balance to create a less mechanical path.
        const hubPositions = [47, 54, 49, 56, 45, 52, 47, 55, 48, 53, 44, 52, 48];
        const leftCounts = [4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4, 3, 4];
        const hubX = hubPositions[(weekNumber - 1) % hubPositions.length];
        const gap = 10 + (weekNumber % 3) * 2;
        const leftCount = Math.min(leftCounts[(weekNumber - 1) % leftCounts.length], weekLessons.length);
        const left = weekLessons.slice(0, leftCount);
        const right = weekLessons.slice(leftCount);
        const sidePaths = (items, side) => {
          const nodeHeight = 58;
          const total = items.length * nodeHeight + Math.max(0, items.length - 1) * gap;
          const top = (310 - total) / 2;
          const hub = hubX * 10;
          const end = side === "left" ? hub - 130 : hub + 130;
          return items.map((_, index) => {
            const y = Math.round(top + nodeHeight / 2 + index * (nodeHeight + gap));
            const curve = side === "left"
              ? "M " + hub + " 155 C " + (hub - 62) + " 155 " + (end + 55) + " " + y + " " + end + " " + y
              : "M " + hub + " 155 C " + (hub + 62) + " 155 " + (end - 55) + " " + y + " " + end + " " + y;
            return '<path class="branch-path" d="' + curve + '"></path>';
          }).join("");
        };
        const hubRail = '<path class="hub-path" d="M 500 0 C 500 58 ' + (hubX * 10) +
          ' 68 ' + (hubX * 10) + ' 155 C ' + (hubX * 10) + ' 242 500 252 500 310"></path>';

        return '<article class="week-flow ' + status + '" data-week="' + weekNumber +
          '" style="--hub-x:' + hubX + '%;--node-gap:' + gap + 'px">' +
          '<svg class="week-connectors" viewBox="0 0 1000 310" preserveAspectRatio="none" aria-hidden="true">' +
            hubRail + sidePaths(left, "left") + sidePaths(right, "right") +
          '</svg>' +
          '<div class="week-side left">' + left.map(lessonNode).join("") + '</div>' +
          '<div class="week-core">' +
            '<span class="week-rail-dot"></span>' +
            '<button class="week-node" type="button" data-select-day="' + allWeekLessons[0].day + '">' +
              '<span class="week-label">WEEK ' + String(weekNumber).padStart(2, "0") + ' · DAYS ' +
                allWeekLessons[0].day + '–' + allWeekLessons[allWeekLessons.length - 1].day + '</span>' +
              '<strong>' + esc(week.vocabulary) + '</strong>' +
              '<small>' + done + ' / ' + allWeekLessons.length + ' lessons · ' + weekPct + '%</small>' +
            '</button>' +
          '</div>' +
          '<div class="week-side right">' + right.map(lessonNode).join("") + '</div>' +
        '</article>';
      }).join("");

      return '<section class="phase-block ' + esc(phase.color) + ' ' +
        (phaseIsCurrent ? 'is-current ' : '') + (phaseComplete ? 'is-complete' : '') + '" data-phase="' + (phaseIndex + 1) + '">' +
        '<header class="phase-header">' +
          '<div class="phase-node"><span class="phase-index">STAGE 0' + (phaseIndex + 1) + '</span>' +
            '<strong>' + esc(phase.name) + '</strong><small>DAYS ' + esc(phase.days) + '</small></div>' +
          '<div class="phase-description"><p>' + esc(phase.description) + '</p>' +
            '<div class="phase-progress-track"><span style="width:' + phasePercent + '%"></span></div>' +
            '<div class="phase-progress-text"><span>' + phaseDone + ' / ' + phaseAll.length + ' lessons</span><b>' + phasePercent + '%</b></div></div>' +
          '<span class="phase-status">' + (phaseComplete ? '✓ Completed' : phaseIsCurrent ? '● In progress' : 'Not started') + '</span>' +
        '</header>' +
        '<div class="phase-weeks">' + weekMarkup + '</div>' +
      '</section>';
    }).join("");

    updateProgressUI();
  }

  function renderDetail(day) {
    state.selectedDay = Number(day);
    const lesson = getLesson(day);
    saveState();

    const completed = completedSet().has(lesson.day);
    const checked = new Set(state.checklist[lesson.day] || []);
    const phase = phaseForDay(lesson.day);
    const resources = lesson.resources || [];
    const detail = document.getElementById("detail-panel");

    detail.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-eyebrow"><span>DAY ${String(lesson.day).padStart(2, "0")}</span><i>·</i><span>WEEK ${String(lesson.week).padStart(2, "0")}</span></div>
        <button class="detail-close" data-action="close-detail" aria-label="Close detail">×</button>
      </div>
      <div class="detail-scroll">
        <div class="detail-title-row">
          <span class="detail-phase-tag ${esc(phase.color)}">${esc(phase.name)}</span>
          <span class="detail-state ${completed ? "complete" : "todo"}">${completed ? "✓ Completed" : lesson.day === getFirstIncomplete() ? "● Current lesson" : "○ Not completed"}</span>
        </div>
        <h2 class="detail-title">${esc(lesson.title)}</h2>
        <p class="detail-focus">${esc(lesson.focus)}</p>

        <section class="detail-section">
          <div class="detail-section-heading"><span>01</span><h3>Learning outcome</h3></div>
          <p class="detail-outcome">${esc(lesson.outcome)}</p>
        </section>

        <section class="detail-section detail-grid">
          <div><span class="detail-label">GRAMMAR / LANGUAGE</span><p>${esc(lesson.grammar)}</p></div>
          <div><span class="detail-label">VOCABULARY THEME</span><p>${esc(lesson.vocabulary)}</p></div>
        </section>

        <section class="detail-section">
          <div class="detail-section-heading"><span>02</span><h3>Recommended study materials</h3></div>
          <p class="detail-helper">Open these free references and complete the practice related to today's topic.</p>
          <div class="reference-list">
            ${resources.map((resource, index) => `
              <a class="reference-item" href="${esc(resource.url)}" target="_blank" rel="noopener noreferrer">
                <span class="reference-index">${index + 1}</span>
                <span class="reference-copy"><strong>${esc(resource.title)}</strong><small>${esc(resource.provider)} · ${esc(resource.type)}</small></span>
                <span class="reference-level">${esc(resource.level)}</span>
                <span class="reference-arrow">↗</span>
              </a>
            `).join("")}
          </div>
        </section>

        <section class="detail-section">
          <div class="detail-section-heading"><span>03</span><h3>Daily checklist</h3></div>
          <p class="detail-helper">Tick all four activities after you have actually completed them. Your checklist is saved for this day in this browser.</p>
          <div class="checklist">
            ${lesson.tasks.map((task, index) => `
              <label class="check-item ${checked.has(task) ? "is-checked" : ""}">
                <input type="checkbox" data-check-task="${index}" ${checked.has(task) ? "checked" : ""}>
                <span class="custom-checkbox">✓</span>
                <span><strong>Activity 0${index + 1}</strong><small>${esc(task)}</small></span>
              </label>
            `).join("")}
          </div>
        </section>

        <section class="challenge-card">
          <span class="challenge-kicker">SPEAKING CHALLENGE</span>
          <p>${esc(lesson.challenge)}</p>
        </section>
      </div>
      <div class="detail-actions">
        <div class="checklist-progress"><span id="checked-count">${checked.size} / ${lesson.tasks.length} activities done</span><span class="mini-progress"><i id="checked-bar" style="width:${checked.size / lesson.tasks.length * 100}%"></i></span></div>
        <button class="button ${completed ? "button-light" : "button-dark"} complete-button" id="complete-day" ${!completed && checked.size < lesson.tasks.length ? "disabled" : ""}>
          ${completed ? "Reopen lesson" : "Mark as completed"} <span>→</span>
        </button>
      </div>
    `;

    document.querySelectorAll(".day-node").forEach(node => {
      node.classList.toggle("selected", Number(node.dataset.selectDay) === lesson.day);
    });
    document.getElementById("detail-column").classList.add("detail-open");
    document.getElementById("detail-column").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderResources() {
    const root = document.getElementById("resource-directory");
    const groups = [
      { title: "English foundations", keys: ["voa", "bcA1", "bcGrammar", "bcVocabulary", "cambridge"] },
      { title: "Listening, speaking and reading", keys: ["bcListening", "bcSpeaking", "bcReading", "youglish"] },
      { title: "Writing and workplace English", keys: ["bcWriting", "email", "business", "interviews", "youreHired"] },
      { title: "English for developers", keys: ["mdnGlossary", "mdnLearn"] }
    ];
    root.innerHTML = groups.map(group => `
      <section class="resource-group">
        <h3>${esc(group.title)}</h3>
        <div class="resource-grid">
          ${group.keys.map(key => {
            const item = RESOURCE_CATALOG[key];
            return `
              <a class="resource-card" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">
                <span class="resource-provider">${esc(item.provider)} · ${esc(item.level)}</span>
                <strong>${esc(item.title)}</strong>
                <p>${esc(item.type)}</p>
                <span class="resource-visit">Open resource ↗</span>
              </a>
            `;
          }).join("")}
        </div>
      </section>
    `).join("");
  }

  function showMap() {
    state.showResources = false;
    document.querySelector(".page-layout").hidden = false;
    document.getElementById("resources-view").hidden = true;
    document.querySelectorAll(".side-link").forEach(link => link.classList.toggle("active", link.dataset.action === "show-map"));
  }

  function showResources() {
    state.showResources = true;
    document.querySelector(".page-layout").hidden = true;
    document.getElementById("resources-view").hidden = false;
    document.querySelectorAll(".side-link").forEach(link => link.classList.toggle("active", link.dataset.action === "show-resources"));
    renderResources();
  }

  function setCompleted(day, value) {
    const existing = state.progress.find(item => item.day === day);
    if (existing) {
      existing.completed = value;
      existing.updatedAt = new Date().toISOString();
    } else {
      state.progress.push({ day, completed: value, minutes: 0, updatedAt: new Date().toISOString() });
    }
    saveState();
    renderMap();
    renderDetail(day);
    showToast(value ? "Lesson completed. Keep moving forward!" : "Lesson reopened.");
  }

  function updateChecklist(day, index, value) {
    const lesson = getLesson(day);
    const tasks = lesson.tasks;
    const checked = new Set(state.checklist[day] || []);
    if (value) checked.add(tasks[index]);
    else checked.delete(tasks[index]);
    state.checklist[day] = [...checked];
    saveState();

    const count = checked.size;
    document.getElementById("checked-count").textContent = count + " / " + tasks.length + " activities done";
    document.getElementById("checked-bar").style.width = (count / tasks.length * 100) + "%";
    document.getElementById("complete-day").disabled = count < tasks.length && !completedSet().has(day);
    document.querySelectorAll(".check-item").forEach((item, itemIndex) => {
      item.classList.toggle("is-checked", itemIndex === index ? value : checked.has(tasks[itemIndex]));
    });
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function selectDay(day) {
    renderDetail(day);
    renderMap();
    // renderMap rebuilds the nodes; refresh detail selection state after that.
    document.querySelectorAll(".day-node").forEach(node => {
      node.classList.toggle("selected", Number(node.dataset.selectDay) === Number(day));
    });
  }

  document.addEventListener("click", event => {
    const select = event.target.closest("[data-select-day]");
    if (select) {
      selectDay(Number(select.dataset.selectDay));
      return;
    }

    const action = event.target.closest("[data-action]")?.dataset.action;
    if (!action) return;

    if (action === "show-map" || action === "back-to-map") showMap();
    if (action === "show-resources") showResources();
    if (action === "continue") selectDay(getFirstIncomplete());
    if (action === "clear-search") {
      document.getElementById("roadmap-search").value = "";
      state.search = "";
      renderMap();
    }
    if (action === "close-detail") {
      document.getElementById("detail-column").classList.remove("detail-open");
    }
    if (action === "toggle-sidebar") {
      document.getElementById("sidebar").classList.toggle("sidebar-open");
    }
    if (action === "reset-progress") {
      if (!window.confirm("Reset all completed lessons and daily checklists in this browser?")) return;
      state.progress = [];
      state.checklist = {};
      saveState();
      renderMap();
      renderDetail(1);
      showToast("All progress has been reset.");
    }
  });

  document.addEventListener("change", event => {
    const checkbox = event.target.closest("[data-check-task]");
    if (checkbox) updateChecklist(state.selectedDay, Number(checkbox.dataset.checkTask), checkbox.checked);
  });

  document.addEventListener("click", event => {
    if (event.target.closest("#complete-day")) {
      const day = state.selectedDay;
      const isDone = completedSet().has(day);
      if (isDone) setCompleted(day, false);
      else {
        const lesson = getLesson(day);
        const checked = new Set(state.checklist[day] || []);
        if (checked.size < lesson.tasks.length) {
          showToast("Complete all four activities first.");
          return;
        }
        setCompleted(day, true);
      }
    }
  });

  document.getElementById("roadmap-search").addEventListener("input", event => {
    state.search = event.target.value;
    renderMap();
  });

  renderMap();
  renderResources();
})();
