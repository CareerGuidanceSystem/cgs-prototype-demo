/* Career Guidance System — Stage A Prototype JS
   Hash router + golden-data loader + screen renderers.
   No frameworks; vanilla JS. Phase 1 prototype only.
*/

(function () {
  'use strict';

  /* ---------------- Global state ---------------- */
  const state = {
    goldenData: null,
    activeExample: 'priya',     // priya | arjun | sneha
    activeAudience: 'parent',   // parent | counselor | student
    intakeStep: 1,
    intakeData: {}              // mock — values chosen during intake
  };
  window.__CGS_STATE = state;   // exposed for Playwright assertions

  /* ---------------- Hash router ---------------- */
  const VALID_SCREENS = [
    'landing', 'flow-overview',
    'parent-intake', 'parent-assessment', 'parent-loading',
    'parent-brief', 'parent-conversation', 'parent-counselor-routing',
    'parent-empty', 'parent-error',
    'student-privacy', 'student-assessment', 'student-report',
    'counselor-list', 'counselor-guide', 'counselor-in-session', 'counselor-documentation',
    'accessibility-notes', 'glossary'
  ];

  function showScreen(name) {
    if (!VALID_SCREENS.includes(name)) name = 'landing';
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    const target = document.getElementById('screen-' + name);
    if (target) {
      target.classList.add('active');
      target.focus({ preventScroll: false });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.classList.toggle('font-bold', el.dataset.nav === name);
    });
    onScreenEnter(name);
  }

  function onScreenEnter(name) {
    if (name === 'parent-brief') renderParentBrief();
    if (name === 'parent-conversation') renderParentConversation();
    if (name === 'parent-counselor-routing') renderCounselorRouting();
    if (name === 'student-report') renderStudentReport();
    if (name === 'counselor-list') renderCounselorList();
    if (name === 'counselor-guide') renderCounselorGuide();
    if (name === 'parent-loading') simulateLoading();
  }

  function navigateTo(name) {
    window.location.hash = '#' + name;
  }
  window.__CGS_NAV = navigateTo;

  window.addEventListener('hashchange', () => {
    const name = (window.location.hash || '#landing').replace('#', '');
    showScreen(name);
  });

  /* ---------------- Golden data loader ---------------- */
  async function loadGoldenData() {
    try {
      const res = await fetch('../golden-data.json');
      if (!res.ok) throw new Error('failed to load golden-data.json: ' + res.status);
      state.goldenData = await res.json();
      window.__CGS_DATA = state.goldenData;
      // Re-render the current screen now that data is available
      const currentScreen = (window.location.hash || '#landing').replace('#', '');
      onScreenEnter(currentScreen);
      // Mark loaded for tests
      document.body.setAttribute('data-golden-data-loaded', 'true');
    } catch (err) {
      console.error(err);
      document.body.setAttribute('data-golden-data-loaded', 'error');
    }
  }

  /* ---------------- Example switcher ---------------- */
  function setExample(id) {
    if (!['priya', 'arjun', 'sneha'].includes(id)) return;
    state.activeExample = id;
    document.querySelectorAll('[data-example-tab]').forEach(el => {
      const isActive = el.dataset.exampleTab === id;
      el.classList.toggle('bg-blue-600', isActive);
      el.classList.toggle('text-white', isActive);
      el.classList.toggle('bg-slate-200', !isActive);
      el.classList.toggle('text-slate-800', !isActive);
      el.setAttribute('aria-pressed', String(isActive));
    });
    // Re-render any data-driven screen
    const currentScreen = (window.location.hash || '#landing').replace('#', '');
    onScreenEnter(currentScreen);
  }
  window.__CGS_SET_EXAMPLE = setExample;

  /* ---------------- Confidence pill helper ---------------- */
  function confidencePill(level) {
    const cls = level.toLowerCase().includes('high') ? 'confidence-high'
              : level.toLowerCase().includes('low') ? 'confidence-low'
              : 'confidence-moderate';
    return `<span class="${cls} inline-block px-2 py-1 text-xs font-semibold rounded">${level}</span>`;
  }

  /* ---------------- Renderers ---------------- */
  function getActiveExample() {
    if (!state.goldenData) return null;
    return state.goldenData.examples[state.activeExample];
  }

  function renderParentBrief() {
    const ex = getActiveExample();
    if (!ex) return;
    const root = document.getElementById('brief-content');
    if (!root) return;

    const optionsHtml = ex.options.map(o => `
      <div class="border border-slate-300 rounded-lg p-4 mb-3 bg-white">
        <div class="flex items-center justify-between mb-2 flex-wrap gap-2">
          <h4 class="font-semibold text-slate-900">#${o.rank} — ${o.name}</h4>
          ${confidencePill(o.confidence)}
        </div>
        <p class="text-sm text-slate-700">${o.reasoning}</p>
      </div>
    `).join('');

    const cannotTellHtml = ex.brief.section6_cannotTell.map(c => `<li class="mb-1">${c}</li>`).join('');
    const conversationHtml = ex.brief.section5_conversationGuide.map(c => `<li class="mb-2">${c}</li>`).join('');
    const nextStepsHtml = ex.brief.section7_nextSteps.map(c => `<li class="mb-1">${c}</li>`).join('');

    root.innerHTML = `
      <header class="mb-6 pb-4 border-b border-slate-300">
        <p class="text-sm text-slate-500">Decision-Support Brief — for the family of</p>
        <h2 class="text-2xl font-bold text-slate-900">${ex.profile.name}, ${ex.profile.age} · ${ex.profile.location}</h2>
        <p class="text-sm text-slate-700 mt-1">${ex.profile.school} · ${ex.profile.stage}</p>
        <div class="mt-3 flex items-center gap-2 flex-wrap">
          <span class="text-sm text-slate-600">Overall recommendation confidence:</span>
          ${confidencePill(ex.overallConfidence)}
        </div>
      </header>

      <section class="mb-8" data-section="1">
        <h3 class="text-lg font-bold text-slate-900 mb-2">Section 1 — Who Your Child Is</h3>
        <p class="text-slate-800 leading-relaxed">${ex.brief.section1_whoYourChildIs}</p>
      </section>

      <section class="mb-8" data-section="2">
        <h3 class="text-lg font-bold text-slate-900 mb-2">Section 2 — The Decision in Front of You</h3>
        <p class="text-slate-800 leading-relaxed">${ex.brief.section2_decision}</p>
      </section>

      <section class="mb-8" data-section="3">
        <h3 class="text-lg font-bold text-slate-900 mb-2">Section 3 — The Realistic Options</h3>
        <p class="text-slate-700 italic mb-3">${ex.brief.section3_options_intro}</p>
        ${optionsHtml}
      </section>

      <section class="mb-8" data-section="4">
        <h3 class="text-lg font-bold text-slate-900 mb-2">Section 4 — The Tensions in the Data</h3>
        <p class="text-slate-800 leading-relaxed">${ex.brief.section4_tensions}</p>
      </section>

      <section class="mb-8" data-section="5">
        <h3 class="text-lg font-bold text-slate-900 mb-2">Section 5 — Conversation Guide for Your Family</h3>
        <ul class="list-disc pl-5 text-slate-800 leading-relaxed">${conversationHtml}</ul>
      </section>

      <section class="mb-8" data-section="6">
        <h3 class="text-lg font-bold text-slate-900 mb-2">Section 6 — What This Brief Cannot Tell You</h3>
        <ul class="list-disc pl-5 text-slate-800 leading-relaxed">${cannotTellHtml}</ul>
      </section>

      <section class="mb-8" data-section="7">
        <h3 class="text-lg font-bold text-slate-900 mb-2">Section 7 — Suggested Next Steps</h3>
        <ul class="list-disc pl-5 text-slate-800 leading-relaxed">${nextStepsHtml}</ul>
      </section>
    `;
  }

  function renderParentConversation() {
    const ex = getActiveExample();
    if (!ex) return;
    const root = document.getElementById('conversation-qa');
    if (!root) return;

    const qaHtml = ex.qa.map((pair, i) => `
      <div class="mb-4 pb-4 border-b border-slate-200 last:border-0">
        <button class="text-left w-full font-semibold text-slate-900 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 rounded px-2 py-1"
                aria-expanded="false"
                data-qa-toggle="${i}">
          Q: ${pair.q}
        </button>
        <div class="hidden mt-2 px-2 text-slate-800 leading-relaxed" data-qa-answer="${i}">
          A: ${pair.a}
        </div>
      </div>
    `).join('');

    root.innerHTML = qaHtml;

    // Wire toggles
    root.querySelectorAll('[data-qa-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = btn.dataset.qaToggle;
        const ans = root.querySelector(`[data-qa-answer="${i}"]`);
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        ans.classList.toggle('hidden');
      });
    });
  }

  function renderCounselorRouting() {
    const ex = getActiveExample();
    if (!ex) return;
    const root = document.getElementById('counselor-routing-content');
    if (!root) return;

    const conf = ex.overallConfidence.toLowerCase();
    let copy, urgency;
    if (conf.includes('high')) {
      copy = "A counselor session is available but optional. The data is consistent and points clearly. Many families at this confidence level proceed directly with the brief and the conversation guide.";
      urgency = "Optional";
    } else if (conf.includes('low')) {
      copy = "A counselor session is required. The data is mixed, family context introduces tension, or special circumstances mean a human conversation is essential before any decision.";
      urgency = "Required";
    } else {
      copy = "A counselor session is recommended. The general direction is clear but specifics depend on factors beyond what data can capture, or the family context introduces tension worth surfacing.";
      urgency = "Recommended";
    }

    root.innerHTML = `
      <div class="bg-white border border-slate-300 rounded-lg p-6 max-w-2xl">
        <p class="text-sm text-slate-500 mb-2">For ${ex.profile.name} · Confidence: ${ex.overallConfidence}</p>
        <h3 class="text-xl font-bold text-slate-900 mb-3">Counselor session: ${urgency}</h3>
        <p class="text-slate-800 leading-relaxed mb-4">${copy}</p>
        <div class="flex gap-3 flex-wrap">
          <button class="bg-blue-600 text-white font-semibold px-4 py-2 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  data-action="book-counselor">Book counselor session</button>
          ${urgency !== 'Required' ? '<button class="bg-slate-200 text-slate-800 font-semibold px-4 py-2 rounded hover:bg-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-400" onclick="__CGS_NAV(\'parent-conversation\')">Continue without session</button>' : ''}
        </div>
        <p class="text-xs text-slate-500 mt-4 italic">This is a prototype — booking flow is not implemented. In production, this routes to counselor matching agent (spec §4.4).</p>
      </div>
    `;
  }

  function renderStudentReport() {
    const ex = getActiveExample();
    if (!ex) return;
    const root = document.getElementById('student-report-content');
    if (!root) return;

    const sr = ex.studentReport;
    root.innerHTML = `
      <div class="max-w-2xl">
        <header class="mb-6">
          <p class="text-sm text-slate-500">Self-discovery report</p>
          <h2 class="text-2xl font-bold text-slate-900">For ${ex.profile.name}</h2>
        </header>

        <section class="mb-6">
          <h3 class="text-lg font-bold text-slate-900 mb-2">Here's what I noticed about you</h3>
          <p class="text-slate-800 leading-relaxed">${sr.section1_whatINoticed}</p>
        </section>

        <section class="mb-6">
          <h3 class="text-lg font-bold text-slate-900 mb-2">How you probably learn best</h3>
          <p class="text-slate-800 leading-relaxed">${sr.section2_howYouLearn}</p>
        </section>

        <section class="mb-6">
          <h3 class="text-lg font-bold text-slate-900 mb-2">What energizes vs. what drains you</h3>
          <p class="text-slate-800 leading-relaxed">${sr.section3_energizesVsDrains}</p>
        </section>

        <section class="mb-6">
          <h3 class="text-lg font-bold text-slate-900 mb-2">Realistic paths worth exploring</h3>
          <p class="text-slate-800 leading-relaxed">${sr.section4_pathsToExplore}</p>
        </section>

        <section class="mb-6">
          <h3 class="text-lg font-bold text-slate-900 mb-2">Talking to your parents</h3>
          <p class="text-slate-800 leading-relaxed">${sr.section5_talkingToParents}</p>
        </section>
      </div>
    `;
  }

  function renderCounselorList() {
    const root = document.getElementById('counselor-list-content');
    if (!root || !state.goldenData) return;
    const examples = state.goldenData.examples;
    const rows = Object.values(examples).map(ex => `
      <tr class="border-b border-slate-200 hover:bg-slate-50">
        <td class="px-3 py-3">${ex.profile.name}</td>
        <td class="px-3 py-3 text-sm text-slate-600">${ex.profile.age}</td>
        <td class="px-3 py-3 text-sm text-slate-600">${ex.profile.location}</td>
        <td class="px-3 py-3">${confidencePill(ex.overallConfidence)}</td>
        <td class="px-3 py-3 text-sm text-slate-600">${ex.tagline}</td>
        <td class="px-3 py-3">
          <button class="text-blue-700 hover:text-blue-900 font-medium underline focus:outline-none focus:ring-2 focus:ring-blue-400 rounded"
                  data-action="open-session" data-example="${ex.id}">Open session guide</button>
        </td>
      </tr>
    `).join('');
    root.innerHTML = rows;
    root.querySelectorAll('[data-action="open-session"]').forEach(btn => {
      btn.addEventListener('click', () => {
        setExample(btn.dataset.example);
        navigateTo('counselor-guide');
      });
    });
  }

  function renderCounselorGuide() {
    const ex = getActiveExample();
    if (!ex) return;
    const root = document.getElementById('counselor-guide-content');
    if (!root) return;
    const cg = ex.counselorGuide;

    const tensionsHtml = cg.tensionsAndWatchPoints.map(t => `<li class="mb-2">${t}</li>`).join('');

    root.innerHTML = `
      <header class="mb-6 pb-4 border-b border-slate-300">
        <p class="text-sm text-slate-500">Counselor session guide — internal</p>
        <h2 class="text-2xl font-bold text-slate-900">${ex.profile.name} · ${ex.profile.location}</h2>
        <p class="text-sm text-slate-700 mt-1">Overall confidence: ${ex.overallConfidence}</p>
      </header>

      <section class="mb-6" data-cg-section="1">
        <h3 class="text-lg font-bold text-slate-900 mb-2">1. Pre-Session Brief</h3>
        <p class="text-slate-800 leading-relaxed">${cg.preSessionBrief}</p>
      </section>

      <section class="mb-6" data-cg-section="2">
        <h3 class="text-lg font-bold text-slate-900 mb-2">2. Tensions and Watch-Points</h3>
        <ul class="list-disc pl-5 text-slate-800 leading-relaxed">${tensionsHtml}</ul>
      </section>

      <section class="mb-6" data-cg-section="3">
        <h3 class="text-lg font-bold text-slate-900 mb-2">3. Suggested Session Structure</h3>
        <p class="text-slate-800 leading-relaxed">${cg.sessionStructure}</p>
      </section>

      <section class="mb-6" data-cg-section="4">
        <h3 class="text-lg font-bold text-slate-900 mb-2">4. Documentation Template</h3>
        <pre class="bg-slate-100 p-3 rounded text-sm text-slate-800 whitespace-pre-wrap">${cg.documentationTemplate}</pre>
      </section>

      <section class="mb-6" data-cg-section="5">
        <h3 class="text-lg font-bold text-slate-900 mb-2">5. Escalation Criteria</h3>
        <p class="text-slate-800 leading-relaxed">${cg.escalationCriteria}</p>
      </section>

      <div class="flex gap-3 flex-wrap mt-6 pt-4 border-t border-slate-200">
        <button class="bg-blue-600 text-white font-semibold px-4 py-2 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400" onclick="__CGS_NAV('counselor-in-session')">Start in-session view</button>
        <button class="bg-slate-200 text-slate-800 font-semibold px-4 py-2 rounded hover:bg-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-400" onclick="__CGS_NAV('counselor-list')">Back to session list</button>
      </div>
    `;
  }

  /* ---------------- Loading simulation ---------------- */
  function simulateLoading() {
    const phase1 = document.getElementById('loading-phase-1');
    const phase2 = document.getElementById('loading-phase-2');
    if (!phase1 || !phase2) return;
    phase1.classList.remove('hidden');
    phase1.classList.add('font-bold');
    phase2.classList.add('hidden', 'text-slate-400');
    phase2.classList.remove('font-bold');
    setTimeout(() => {
      phase1.classList.remove('font-bold');
      phase1.classList.add('text-slate-400');
      phase2.classList.remove('hidden', 'text-slate-400');
      phase2.classList.add('font-bold');
    }, 1500);
    setTimeout(() => {
      navigateTo('parent-brief');
    }, 3000);
  }

  /* ---------------- Intake flow ---------------- */
  function setIntakeStep(n) {
    state.intakeStep = n;
    document.querySelectorAll('[data-intake-step]').forEach(el => {
      const stepNum = parseInt(el.dataset.intakeStep, 10);
      el.classList.toggle('hidden', stepNum !== n);
    });
    document.querySelectorAll('.step-indicator > .step').forEach((el, idx) => {
      el.classList.remove('active', 'complete');
      if (idx + 1 < n) el.classList.add('complete');
      if (idx + 1 === n) el.classList.add('active');
    });
  }
  window.__CGS_INTAKE_STEP = setIntakeStep;

  /* ---------------- Mobile nav toggle ---------------- */
  function toggleMobileNav() {
    const links = document.querySelector('.nav-links');
    if (links) links.classList.toggle('collapsed');
  }
  window.__CGS_TOGGLE_NAV = toggleMobileNav;

  /* ---------------- Init ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    loadGoldenData();
    const initial = (window.location.hash || '#landing').replace('#', '');
    showScreen(initial);
    setIntakeStep(1);
  });
})();
