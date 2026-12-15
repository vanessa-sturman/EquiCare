import { calculateSuggestedRation, FEED_TYPES, FEEDING_GOLDEN_RULES } from '../data/feedGuide.js';
import { NUTRITION_READING_LIBRARY, SUPPLEMENTS_AND_NUTRIENTS } from '../data/nutritionSupplements.js';
import { icon } from '../icons.js';
import {
  getActiveHorse,
  getEstimatedHorseWeightKg,
  getFeedPrefs,
  setFeedPrefs,
} from '../services/storage.js';
import { copyTextResilient, escapeHtml } from '../utils/dates.js';

let activeFeedTab = 'builder'; // 'builder' | 'reference'

function saveHorseFeedPrefs(horseId, stateObj) {
  setFeedPrefs(horseId, stateObj);
}

function getHorseFormState(horseId) {
  const saved = getFeedPrefs(horseId);
  return {
    weightKg: Number(saved?.weightKg) || getEstimatedHorseWeightKg(horseId),
    bcs: saved?.bcs || 'ideal',
    workload: saved?.workload || 'light',
    sensitivity: saved?.sensitivity || 'none',
  };
}

function renderRationOutput(ration) {
  const lb = Math.round(ration.weightKg * 2.20462);
  return `
    <div class="grid-3" style="margin-top:16px;">
      <div class="metric-tile">
        <div class="metric-label">Daily Forage Target</div>
        <div class="metric-val">${ration.forageKg} kg</div>
        <div class="metric-sub">Hay / dry grass (~${Math.round(ration.forageKg * 2.2)} lb)</div>
      </div>
      <div class="metric-tile">
        <div class="metric-label">Daily Water Target</div>
        <div class="metric-val">${escapeHtml(ration.waterRange)}</div>
        <div class="metric-sub">Fresh &amp; clean 24/7</div>
      </div>
      <div class="metric-tile">
        <div class="metric-label">Daily Plain Salt</div>
        <div class="metric-val">~${ration.saltGrams} g</div>
        <div class="metric-sub">For ${ration.weightKg} kg (${lb} lb)</div>
      </div>
    </div>

    <div class="report-section">
      <h4>Suggested Formula: ${escapeHtml(ration.formulaTitle)}</h4>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${ration.meals
          .map(
            (m) => `
          <div style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:12px;">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline;">
              <strong>${escapeHtml(m.item)}</strong>
              <span class="badge badge-hunter">${escapeHtml(m.amount)}</span>
            </div>
            <p style="font-size:0.83rem;color:var(--text-muted);margin-top:4px;">${escapeHtml(m.why)}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="report-section">
      <h4>When to Feed (Daily Rhythm)</h4>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${ration.schedule
          .map(
            (s) => `
          <div style="display:flex;gap:10px;font-size:0.86rem;">
            <strong style="min-width:118px;color:var(--hunter);">${escapeHtml(s.time)}</strong>
            <span style="color:var(--text-muted);">${escapeHtml(s.plan)}</span>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="callout callout-warn" style="margin-top:14px;">
      ${icon('alert')}
      <div>
        <strong>Estimates, Limitations &amp; NZ Selenium Note:</strong>
        <ul class="bullet-list" style="margin-top:4px;font-size:0.84rem;">
          ${ration.cautions.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          <li><strong>NZ Selenium caution:</strong> While many NZ pastures are low in selenium, both too little and too much are toxic—check total diet or ask your vet for a blood test before stacking multiple selenium supplements.</li>
        </ul>
      </div>
    </div>
  `;
}

export function renderFeedView(container, app) {
  const horse = getActiveHorse() || { id: 'default', name: 'your horse' };
  const formState = getHorseFormState(horse.id);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Feed &amp; Nutrition</h1>
        <p class="page-subtitle">Build a safe forage-first daily ration for <strong>${escapeHtml(horse.name)}</strong>, or browse feed types, vitamins, and NZ pasture guides.</p>
      </div>
      <button type="button" class="btn btn-secondary" id="copy-feed-plan-btn">
        ${icon('copy')} Copy Feed Plan
      </button>
    </div>

    <!-- Clean 2-Tab Switcher -->
    <div class="pill-bar" style="margin-bottom:20px;">
      <button type="button" class="pill-btn ${activeFeedTab === 'builder' ? 'active' : ''}" data-feed-tab="builder">
        Daily Feed Builder
      </button>
      <button type="button" class="pill-btn ${activeFeedTab === 'reference' ? 'active' : ''}" data-feed-tab="reference">
        Feed Types, Vitamins &amp; NZ Guides
      </button>
    </div>

    ${
      activeFeedTab === 'builder'
        ? `
        <div class="split-layout">
          <!-- Left: Interactive Daily Ration Builder -->
          <div class="card">
            <h2 style="font-size:1.18rem;margin-bottom:6px;">Estimated Daily Feed Guide</h2>
            <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:14px;">
              Starting estimates for ${escapeHtml(horse.name)} based on weight, body shape, work, and digestion (not a clinical prescription—pasture quality, hay testing, teeth, and weight trends all matter). <em>“Cool”</em> feed means calm, slow-release fibre or oil energy.
            </p>

            <div class="form-grid">
              <div class="field">
                <label for="f-weight">Estimated Weight (kg)</label>
                <input id="f-weight" type="number" min="100" max="1100" step="10" class="input" value="${formState.weightKg}" />
                <span class="field-hint">Pony ~250–380 kg · Riding horse ~480–550 kg · Draft ~600–750 kg</span>
              </div>

              <div class="field">
                <label for="f-bcs">Body Shape</label>
                <select id="f-bcs" class="select">
                  <option value="underweight" ${formState.bcs === 'underweight' ? 'selected' : ''}>Underweight (ribs easily visible — needs condition)</option>
                  <option value="ideal" ${formState.bcs === 'ideal' ? 'selected' : ''}>Ideal (ribs easily felt under smooth cover)</option>
                  <option value="overweight" ${formState.bcs === 'overweight' ? 'selected' : ''}>Overweight / Easy Keeper (gains weight easily)</option>
                </select>
              </div>

              <div class="field">
                <label for="f-work">Weekly Workload</label>
                <select id="f-work" class="select">
                  <option value="rest" ${formState.workload === 'rest' ? 'selected' : ''}>Paddock Rest / Retired</option>
                  <option value="light" ${formState.workload === 'light' ? 'selected' : ''}>Light Work (1–3 gentle rides/week)</option>
                  <option value="moderate" ${formState.workload === 'moderate' ? 'selected' : ''}>Moderate Work (4–5 schooling/trail rides/week)</option>
                  <option value="heavy" ${formState.workload === 'heavy' ? 'selected' : ''}>Heavy Athletic Work (eventing, endurance, intense training)</option>
                </select>
              </div>

              <div class="field">
                <label for="f-sens">Health &amp; Digestive Focus</label>
                <select id="f-sens" class="select">
                  <option value="none" ${formState.sensitivity === 'none' ? 'selected' : ''}>Standard Healthy Adult</option>
                  <option value="metabolic" ${formState.sensitivity === 'metabolic' ? 'selected' : ''}>Laminitis-Prone / Metabolic (Low Sugar)</option>
                  <option value="ulcers" ${formState.sensitivity === 'ulcers' ? 'selected' : ''}>Ulcer-Prone / Sensitive Stomach</option>
                  <option value="ottb" ${formState.sensitivity === 'ottb' ? 'selected' : ''}>Off-the-Track Thoroughbred (OTTB) / Hard Keeper</option>
                  <option value="senior" ${formState.sensitivity === 'senior' ? 'selected' : ''}>Senior Horse / Worn Teeth</option>
                </select>
              </div>
            </div>

            <div id="feed-ration-slot"></div>
          </div>

          <!-- Right: Golden Rules + Collapsed Weight Tape Estimator -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card" style="background:var(--surface-warm);">
              <h2 style="font-size:1.12rem;margin-bottom:10px;">6 Golden Rules of Safe Feeding</h2>
              <ul class="bullet-list" style="font-size:0.87rem;color:var(--text-muted);">
                ${FEEDING_GOLDEN_RULES.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
            </div>

            <details class="card" style="padding:16px;">
              <summary style="cursor:pointer;font-weight:700;font-size:0.95rem;color:var(--hunter);list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span>Don’t know weight? Estimate with a tape measure</span>
                <span style="font-size:0.78rem;color:var(--text-muted);font-weight:600;">Tap to open</span>
              </summary>
              <p style="font-size:0.83rem;color:var(--text-muted);margin:10px 0 12px;">
                Measure <strong>heart girth</strong> (around the barrel behind the elbow and over the base of the withers) and <strong>body length</strong> (point of shoulder to point of buttock) in centimetres:
              </p>
              <div class="form-grid">
                <div class="field">
                  <label for="wt-girth">Heart Girth (cm)</label>
                  <input id="wt-girth" type="number" min="100" max="260" class="input" placeholder="e.g., 188" />
                </div>
                <div class="field">
                  <label for="wt-length">Body Length (cm)</label>
                  <input id="wt-length" type="number" min="100" max="240" class="input" placeholder="e.g., 176" />
                </div>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap;">
                <span id="wt-result-text" style="font-size:0.85rem;font-weight:700;color:var(--hunter);">Enter both measurements</span>
                <button type="button" class="btn btn-secondary btn-sm" id="wt-apply-btn">Use in Builder</button>
              </div>
            </details>
          </div>
        </div>
      `
        : `
        <!-- Tab 2: Feed Types, Vitamins & NZ Guides -->
        <div class="section-heading" style="margin-top:0;">
          <h2>Types of Horse Feed</h2>
        </div>

        <div class="grid-2">
          ${FEED_TYPES.map(
            (ft) => `
            <article class="card" style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="badge badge-hunter">${escapeHtml(ft.role)}</span>
                <span class="badge badge-neutral">Energy: ${escapeHtml(ft.energyLevel)}</span>
              </div>
              <h3 style="font-size:1.08rem;">${escapeHtml(ft.name)}</h3>
              <p style="font-size:0.85rem;color:var(--text-muted);">${escapeHtml(ft.learnMore)}</p>
              <div style="font-size:0.83rem;background:var(--bg);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:5px;">
                <div><strong>When to feed:</strong> ${escapeHtml(ft.whenToFeed)}</div>
                <div><strong>How much:</strong> ${escapeHtml(ft.howMuch)}</div>
                <div style="color:var(--saddle);"><strong>Watch out:</strong> ${escapeHtml(ft.watchOut)}</div>
              </div>
            </article>
          `
          ).join('')}
        </div>

        <div class="section-heading">
          <h2>Vitamins, Minerals &amp; Supplements (NZ &amp; Everyday Care)</h2>
        </div>

        <div class="grid-2">
          ${SUPPLEMENTS_AND_NUTRIENTS.map(
            (sup) => `
            <article class="card" style="display:flex;flex-direction:column;gap:8px;">
              <div><span class="badge badge-saddle">${escapeHtml(sup.category)}</span></div>
              <h3 style="font-size:1.06rem;">${escapeHtml(sup.name)}</h3>
              <p style="font-size:0.84rem;color:var(--text-muted);">${escapeHtml(sup.summary)}</p>
              <div style="font-size:0.83rem;background:var(--bg);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:5px;">
                <div><strong>Why it matters:</strong> ${escapeHtml(sup.whatItDoes)}</div>
                <div style="color:var(--saddle);"><strong>Watch out:</strong> ${escapeHtml(sup.watchOut)}</div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:6px;">
                ${sup.references
                  .map(
                    (ref) =>
                      `<a class="zone-pill" href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${escapeHtml(ref.label)} ↗</a>`
                  )
                  .join('')}
              </div>
            </article>
          `
          ).join('')}
        </div>

        <div class="section-heading">
          <h2>NZ Feeding, Pasture &amp; Nutrition Booklets</h2>
        </div>

        <div class="card">
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${NUTRITION_READING_LIBRARY.map(
              (item) =>
                `<a class="btn btn-secondary btn-sm" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                  <span class="badge badge-hunter" style="padding:2px 6px;font-size:0.68rem;">${escapeHtml(item.tag)}</span>
                  ${escapeHtml(item.label)} ↗
                </a>`
            ).join('')}
          </div>
        </div>
      `
    }
  `;

  // Tab switchers
  container.querySelectorAll('[data-feed-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFeedTab = btn.dataset.feedTab;
      renderFeedView(container, app);
    });
  });

  // Builder controls (only present on builder tab)
  const rationSlot = container.querySelector('#feed-ration-slot');
  const updateRationInPlace = (persist = false) => {
    if (persist) saveHorseFeedPrefs(horse.id, { ...formState });
    const ration = calculateSuggestedRation(formState);
    if (rationSlot) rationSlot.innerHTML = renderRationOutput(ration);
    return ration;
  };
  if (rationSlot) updateRationInPlace(false);

  container.querySelector('#f-weight')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (Number.isFinite(val) && val >= 100 && val <= 1100) {
      formState.weightKg = val;
      updateRationInPlace(true);
    }
  });
  container.querySelector('#f-bcs')?.addEventListener('change', (e) => {
    formState.bcs = e.target.value;
    updateRationInPlace(true);
  });
  container.querySelector('#f-work')?.addEventListener('change', (e) => {
    formState.workload = e.target.value;
    updateRationInPlace(true);
  });
  container.querySelector('#f-sens')?.addEventListener('change', (e) => {
    formState.sensitivity = e.target.value;
    updateRationInPlace(true);
  });

  // Interactive weight tape estimator
  const girthEl = container.querySelector('#wt-girth');
  const lengthEl = container.querySelector('#wt-length');
  const wtText = container.querySelector('#wt-result-text');
  let estimatedKg = null;

  const recalcWeight = () => {
    const g = Number(girthEl?.value || 0);
    const l = Number(lengthEl?.value || 0);
    if (g >= 80 && l >= 80) {
      estimatedKg = Math.max(100, Math.min(1100, Math.round((g * g * l) / 11877)));
      const lb = Math.round(estimatedKg * 2.20462);
      if (wtText) wtText.textContent = `Estimated: ${estimatedKg} kg (${lb} lb)`;
    } else {
      estimatedKg = null;
      if (wtText) wtText.textContent = 'Enter both measurements';
    }
  };
  girthEl?.addEventListener('input', recalcWeight);
  lengthEl?.addEventListener('input', recalcWeight);
  container.querySelector('#wt-apply-btn')?.addEventListener('click', () => {
    if (!estimatedKg) {
      app.toast('Enter girth and length in cm first.');
      return;
    }
    formState.weightKg = estimatedKg;
    const wInput = container.querySelector('#f-weight');
    if (wInput) wInput.value = estimatedKg;
    updateRationInPlace(true);
    app.toast(`Updated feed builder to ${estimatedKg} kg!`);
  });

  container.querySelector('#copy-feed-plan-btn')?.addEventListener('click', () => {
    const ration = calculateSuggestedRation(formState);
    const text = [
      `EQUICARE FEED PLAN — ${horse.name} (${ration.weightKg} kg)`,
      `Formula: ${ration.formulaTitle}`,
      `Daily Forage: ${ration.forageKg} kg | Water: ${ration.waterRange} | Salt: ~${ration.saltGrams} g`,
      '',
      ...ration.meals.map((m) => `- ${m.item}: ${m.amount}`),
    ].join('\n');
    copyTextResilient(text, app, 'Copy Feed Plan');
  });
}
