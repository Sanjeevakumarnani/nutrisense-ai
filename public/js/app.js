/**
 * @fileoverview NutriSense AI — Client application (all 4 features).
 *
 * Architecture:
 *   Tab Controller  → manages panel visibility + keyboard nav
 *   API Service     → fetch wrapper with debounce + sessionStorage cache
 *   Feature Modules → Food Analyzer, Meal Planner, Habit Tracker, Health Check
 *
 * Rules applied:
 *   ✓ 300 ms debounce on all API-triggering actions
 *   ✓ sessionStorage cache for repeated queries
 *   ✓ DOMPurify sanitisation before innerHTML
 *   ✓ Full ARIA + keyboard navigation
 */

(function () {
  'use strict';

  /* ═══════════════════════════════════════════
   * UTILITIES
   * ═══════════════════════════════════════════ */

  /**
   * Debounce wrapper — delays execution by `ms`.
   * @param {Function} fn
   * @param {number} ms
   * @returns {Function}
   */
  function debounce(fn, ms) {
    let t;
    return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); };
  }

  /**
   * Sanitises HTML via DOMPurify or fallback strip.
   * @param {string} html
   * @returns {string}
   */
  function clean(html) {
    return window.DOMPurify ? DOMPurify.sanitize(html) : html.replace(/<[^>]*>?/gm, '');
  }

  /**
   * Converts markdown-ish text (bold, newlines) to safe HTML.
   * @param {string} text
   * @returns {string}
   */
  function formatResponse(text) {
    return clean(
      text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n- /g, '\n• ')
        .replace(/\n/g, '<br>')
    );
  }

  /* ═══════════════════════════════════════════
   * LOADER
   * ═══════════════════════════════════════════ */

  const loader = document.getElementById('loader');

  /** @param {boolean} show */
  function setLoading(show) {
    loader.classList.toggle('loader--visible', show);
    loader.setAttribute('aria-hidden', String(!show));
  }

  /* ═══════════════════════════════════════════
   * API SERVICE (shared)
   * ═══════════════════════════════════════════ */

  /**
   * Calls a backend endpoint with JSON body.
   * Caches successful responses in sessionStorage.
   *
   * @param {string} endpoint - e.g. '/api/analyze'
   * @param {Object} body     - Request payload
   * @returns {Promise<string>} AI response text
   */
  async function callAPI(endpoint, body) {
    const key = 'ns_' + endpoint + '_' + JSON.stringify(body);

    // Cache hit?
    try {
      const cached = sessionStorage.getItem(key);
      if (cached) return cached;
    } catch (_) { /* storage unavailable */ }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Something went wrong');

    // Cache result
    try { sessionStorage.setItem(key, data.response); } catch (_) { /* noop */ }

    return data.response;
  }

  /**
   * Converts raw server/network error messages into friendly user-facing text.
   * Specifically handles Gemini rate-limit (429) errors.
   * @param {string} msg - Raw error message
   * @returns {string} Friendly message
   */
  function friendlyError(msg) {
    if (!msg) return 'Something went wrong. Please try again.';
    if (msg.includes('quota') || msg.includes('rate') || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      return '⏳ The AI is busy right now (rate limit reached). Please wait 30 seconds and try again.';
    }
    if (msg.includes('fetch') || msg.includes('network') || msg.includes('Failed to fetch')) {
      return '🌐 Network error — please check your connection and try again.';
    }
    return '❌ ' + msg;
  }

  /**
   * Shows a formatted result or error inside a container.
   * @param {string} containerId
   * @param {string} text
   * @param {boolean} isError
   */
  function showResult(containerId, text, isError) {
    const el = document.getElementById(containerId);
    if (isError) {
      el.innerHTML = `<div class="result__error">${clean(text)}</div>`;
    } else {
      el.innerHTML = `<div class="result__box">${formatResponse(text)}</div>`;
    }
  }

  /* ═══════════════════════════════════════════
   * TAB CONTROLLER
   * ═══════════════════════════════════════════ */

  const tabs   = document.querySelectorAll('.tab');
  const panels = document.querySelectorAll('.panel');

  /**
   * Switches the active tab and panel.
   * @param {string} tabId - data-tab value
   */
  function switchTab(tabId) {
    tabs.forEach(t => {
      const isActive = t.dataset.tab === tabId;
      t.classList.toggle('tab--active', isActive);
      t.setAttribute('aria-selected', String(isActive));
      t.tabIndex = isActive ? 0 : -1;
    });
    panels.forEach(p => {
      const isActive = p.id === 'panel-' + tabId;
      p.classList.toggle('panel--active', isActive);
      p.hidden = !isActive;
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Keyboard navigation between tabs (left/right arrows)
  document.querySelector('.tabs').addEventListener('keydown', (e) => {
    const tabArr = Array.from(tabs);
    const idx = tabArr.indexOf(document.activeElement);
    if (idx === -1) return;

    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabArr.length;
    if (e.key === 'ArrowLeft')  next = (idx - 1 + tabArr.length) % tabArr.length;

    if (next !== -1) {
      e.preventDefault();
      tabArr[next].focus();
      switchTab(tabArr[next].dataset.tab);
    }
  });

  /* ═══════════════════════════════════════════
   * FEATURE 1 — SMART FOOD ANALYZER
   * ═══════════════════════════════════════════ */

  const formAnalyze = document.getElementById('form-analyze');
  const inputFood   = document.getElementById('input-food');
  const btnAnalyze  = document.getElementById('btn-analyze');

  const debouncedAnalyze = debounce(async function () {
    const food = inputFood.value.trim();
    if (!food) return;

    btnAnalyze.disabled = true;
    setLoading(true);

    try {
      const result = await callAPI('/api/analyze', { food });
      showResult('result-analyze', result, false);
    } catch (err) {
      showResult('result-analyze', friendlyError(err.message), true);
    } finally {
      setLoading(false);
      btnAnalyze.disabled = false;
    }
  }, 300);

  formAnalyze.addEventListener('submit', function (e) {
    e.preventDefault(); // Must be synchronous — cannot be inside debounce
    debouncedAnalyze();
  });

  /* ═══════════════════════════════════════════
   * FEATURE 2 — MEAL PLANNER
   * ═══════════════════════════════════════════ */

  const formMeals = document.getElementById('form-meals');
  const btnMeals  = document.getElementById('btn-meals');

  const debouncedMeals = debounce(async function () {
    const goal     = document.getElementById('input-goal').value;
    const budget   = document.getElementById('input-budget').value;
    const diet     = document.getElementById('input-diet').value;
    const location = document.getElementById('input-location').value;

    if (!goal || !budget || !diet || !location) return;

    btnMeals.disabled = true;
    setLoading(true);

    try {
      const result = await callAPI('/api/meal-suggest', { goal, budget: Number(budget), diet, location });
      showResult('result-meals', result, false);
    } catch (err) {
      showResult('result-meals', friendlyError(err.message), true);
    } finally {
      setLoading(false);
      btnMeals.disabled = false;
    }
  }, 300);

  formMeals.addEventListener('submit', function (e) {
    e.preventDefault(); // Must be synchronous — cannot be inside debounce
    debouncedMeals();
  });

  /* ═══════════════════════════════════════════
   * FEATURE 3 — HABIT TRACKER
   * ═══════════════════════════════════════════ */

  const STORAGE_KEY = 'nutrisense_streak';
  const DAY_LABELS  = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const daysGrid    = document.getElementById('days-grid');
  const streakFill  = document.getElementById('streak-fill');
  const streakLabel = document.getElementById('streak-label');
  const btnNudge    = document.getElementById('btn-nudge');
  const btnReset    = document.getElementById('btn-reset-streak');

  /**
   * Loads streak data from localStorage.
   * @returns {boolean[]} 7-element array (true = day completed)
   */
  function loadStreak() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 7) return parsed;
      }
    } catch (_) { /* corrupted data */ }
    return [false, false, false, false, false, false, false];
  }

  /** @param {boolean[]} data */
  function saveStreak(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) { /* noop */ }
  }

  /** @param {boolean[]} data */
  function getStreakCount(data) {
    return data.filter(Boolean).length;
  }

  /**
   * Renders the 7-day grid and progress bar.
   * @param {boolean[]} data
   */
  function renderStreak(data) {
    const count = getStreakCount(data);
    const pct = Math.round((count / 7) * 100);

    streakFill.style.width = pct + '%';
    streakLabel.textContent = count + ' / 7 days';

    // Determine today's index (0 = Mon)
    const jsDay = new Date().getDay(); // 0=Sun
    const todayIdx = jsDay === 0 ? 6 : jsDay - 1;

    daysGrid.innerHTML = '';
    data.forEach((done, i) => {
      const btn = document.createElement('button');
      btn.className = 'day' + (done ? ' day--done' : '') + (i === todayIdx ? ' day--today' : '');
      btn.setAttribute('aria-label', DAY_LABELS[i] + (done ? ' — completed' : ' — not done'));
      btn.innerHTML = `<span class="day__icon">${done ? '✅' : '⬜'}</span><span>${DAY_LABELS[i]}</span>`;

      btn.addEventListener('click', () => {
        data[i] = !data[i];
        saveStreak(data);
        renderStreak(data);
      });

      daysGrid.appendChild(btn);
    });
  }

  // Initial render
  let streakData = loadStreak();
  renderStreak(streakData);

  // Nudge button
  btnNudge.addEventListener('click', debounce(async function () {
    btnNudge.disabled = true;
    setLoading(true);

    try {
      const count = getStreakCount(streakData);
      const nudge = await callAPI('/api/habit-nudge', { streak: count });
      showResult('result-nudge', nudge, false);
    } catch (err) {
      showResult('result-nudge', friendlyError(err.message), true);
    } finally {
      setLoading(false);
      btnNudge.disabled = false;
    }
  }, 300));

  // Reset button
  btnReset.addEventListener('click', () => {
    streakData = [false, false, false, false, false, false, false];
    saveStreak(streakData);
    renderStreak(streakData);
    document.getElementById('result-nudge').innerHTML = '';
  });

  /* ═══════════════════════════════════════════
   * FEATURE 4 — QUICK HEALTH CHECK
   * ═══════════════════════════════════════════ */

  const formCheckup = document.getElementById('form-checkup');
  const btnCheckup  = document.getElementById('btn-checkup');

  const debouncedCheckup = debounce(async function () {
    const age           = document.getElementById('input-age').value;
    const activityLevel = document.getElementById('input-activity').value;
    const currentMeal   = document.getElementById('input-meal').value.trim();

    if (!age || !activityLevel || !currentMeal) return;

    btnCheckup.disabled = true;
    setLoading(true);

    try {
      const result = await callAPI('/api/health-check', {
        age: Number(age),
        activityLevel,
        currentMeal,
      });
      showResult('result-checkup', result, false);
    } catch (err) {
      showResult('result-checkup', friendlyError(err.message), true);
    } finally {
      setLoading(false);
      btnCheckup.disabled = false;
    }
  }, 300);

  formCheckup.addEventListener('submit', function (e) {
    e.preventDefault(); // Must be synchronous — cannot be inside debounce
    debouncedCheckup();
  });

  /* ═══════════════════════════════════════════
   * GOOGLE ANALYTICS EVENT
   * ═══════════════════════════════════════════ */
  if (typeof gtag === 'function') {
    gtag('event', 'page_view', { page_title: 'NutriSense AI' });
  }

})();
