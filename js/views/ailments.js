import { AILMENT_CATEGORIES, EQUINE_AILMENTS } from '../data/ailments.js';
import { icon } from '../icons.js';
import { tokenizeQuery } from '../services/gemini.js';
import { getActiveHorse } from '../services/storage.js';
import { escapeHtml } from '../utils/dates.js';

const PLAIN_ENGLISH_GLOSSARY = [
  { term: 'TPR (Vitals)', meaning: 'Temperature (37.2–38.3°C / 99–101°F), Pulse (28–44 bpm), and Respiration / breathing (8–16/min) at rest.' },
  { term: 'AAEP 0–5 Scale', meaning: 'Standard horse lameness rating from 0 (sound) to 5 (barely putting weight on the foot).' },
  { term: 'BCS (Body Condition Score)', meaning: '1–9 body fat scale used to judge weight; 4.5–5/9 is ideal (ribs easily felt under smooth cover, not poking out or buried).' },
  { term: 'Chaff', meaning: 'Chopped hay (grass or lucerne/alfalfa) mixed into bucket meals to slow eating, encourage chewing, and buffer stomach acid.' },
  { term: 'Cool vs. Heating Feed', meaning: '"Cool / non-heating" means slow-release fiber or oil energy that keeps horses calm; "heating" means fast starch/grain energy that can cause excitable behavior.' },
  { term: 'Quidding', meaning: 'Dropping wet, half-chewed balls of hay or grass from the mouth — a classic sign of sharp or painful teeth.' },
  { term: 'Bounding Digital Pulse', meaning: 'A strong throbbing pulse felt with two fingers at the back/sides of the fetlock or pastern—often signals laminitis or a hoof abscess.' },
  { term: 'FEC / EPG', meaning: 'Faecal Egg Count (a manure lab test for worm eggs, measured in Eggs Per Gram). Low counts (<50 EPG) help avoid unnecessary worming.' },
  { term: 'Float (Teeth)', meaning: 'Filing down razor-sharp edges on a horse’s continuously growing molars so they do not cut the cheeks or tongue.' },
  { term: 'hh (Hands High)', meaning: 'Traditional horse height unit measured to the withers; 1 hand = 4 inches (10.16 cm), so 16.1 hh is 16 hands + 1 inch.' },
  { term: 'Synovial Fluid', meaning: 'Clear, sticky straw-colored joint lubricant. Leaking from a wound near a knee, hock, or fetlock is an immediate vet emergency.' },
  { term: 'Tendon Sheath', meaning: 'Protective fluid-filled tunnel surrounding the main tendons down the back of the lower leg. Punctures here can infect rapidly.' },
  { term: 'EMS & PPID', meaning: 'Hormone/metabolic disorders (Equine Metabolic Syndrome & Cushing’s Disease) that strongly increase laminitis risk.' },
  { term: 'NSC (<10%)', meaning: 'Non-Structural Carbohydrates (total sugar + starch in hay or feed). Keep low for overweight or laminitis-prone horses.' },
  { term: 'Fluorescein Stain', meaning: 'A painless green eye dye vets drop onto a horse’s eye to reveal scratches/corneal ulcers right away.' },
];

let searchQuery = '';
let selectedCategory = 'All';
let selectedAilmentId = null;

export function setSelectedAilment(id) {
  selectedAilmentId = id || null;
}

export function getSelectedAilmentId() {
  return selectedAilmentId;
}

function getSeverityBadge(severity, label) {
  if (severity === 'emergency') return `<span class="badge badge-danger">${icon('alert')} ${escapeHtml(label)}</span>`;
  if (severity === 'vet-soon') return `<span class="badge badge-warn">${icon('clock')} ${escapeHtml(label)}</span>`;
  return `<span class="badge badge-ok">${icon('check')} ${escapeHtml(label)}</span>`;
}

export function renderAilmentsLibrary(container, app) {
  if (selectedAilmentId) {
    const item = EQUINE_AILMENTS.find((a) => a.id === selectedAilmentId);
    if (item) {
      renderAilmentDetail(container, item, app);
      return;
    }
    selectedAilmentId = null;
  }

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Equine Ailments Library</h1>
        <p class="page-subtitle">Browse ${EQUINE_AILMENTS.length} plain-English horse health, hoof &amp; barn-care guides by condition or symptom.</p>
      </div>
      <button type="button" class="btn btn-saddle" data-nav-wounds>
        ${icon('stethoscope')} Open Symptom Checker
      </button>
    </div>

    <!-- Plain-English Glossary Drawer -->
    <details class="card" style="margin-bottom:16px;padding:14px 18px;background:var(--surface-warm);">
      <summary style="font-weight:700;cursor:pointer;display:flex;align-items:center;gap:8px;list-style:none;">
        <span style="color:var(--hunter);display:inline-flex;">${icon('book')}</span>
        <span>Plain-English Horse Care Glossary</span>
        <span style="margin-left:auto;font-size:0.78rem;color:var(--text-muted);font-weight:600;">${PLAIN_ENGLISH_GLOSSARY.length} terms</span>
      </summary>
      <div class="grid-2" style="margin-top:12px;gap:10px;">
        ${PLAIN_ENGLISH_GLOSSARY.map(
          (g) => `
          <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:10px 12px;font-size:0.83rem;">
            <strong style="color:var(--hunter);">${escapeHtml(g.term)}:</strong>
            <span style="color:var(--text-muted);">${escapeHtml(g.meaning)}</span>
          </div>
        `
        ).join('')}
      </div>
    </details>

    <!-- Search Bar -->
    <div class="card" style="margin-bottom:18px;padding:16px;">
      <div class="search-box" style="width:100%;">
        ${icon('search')}
        <input
          type="search"
          id="ailment-search-input"
          class="input"
          placeholder="Search ailments or symptoms (e.g., horse coughing, tendon strain, digital pulse, colic)..."
          value="${escapeHtml(searchQuery)}"
        />
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;font-size:0.78rem;color:var(--text-muted);align-items:center;">
        <span>Popular:</span>
        ${['laminitis', 'colic', 'tendon', 'coughing', 'ryegrass', 'mud fever', 'worming', 'abscess']
          .map((term) => `<button type="button" class="zone-pill" data-quick-term="${term}">${term}</button>`)
          .join('')}
      </div>
    </div>

    <!-- Category Pills -->
    <div class="pill-bar">
      ${AILMENT_CATEGORIES.map(
        (cat) => `
        <button type="button" class="pill-btn ${selectedCategory === cat ? 'active' : ''}" data-ail-cat="${escapeHtml(cat)}">
          ${escapeHtml(cat)}
        </button>
      `
      ).join('')}
    </div>

    <!-- Ailments Grid -->
    <div id="ailments-results-slot"></div>
  `;

  const resultsSlot = container.querySelector('#ailments-results-slot');

  const renderResultsOnly = () => {
    const queryLower = searchQuery.trim().toLowerCase();
    const tokens = tokenizeQuery(queryLower);

    const filtered = EQUINE_AILMENTS.filter((a) => {
      const catOk = selectedCategory === 'All' || a.category === selectedCategory;
      if (!catOk) return false;
      if (!queryLower) return true;
      const haystack = [
        a.name,
        a.category,
        a.summary,
        ...(a.symptoms || []),
        ...(a.causes || []),
        ...(a.keywords || []),
      ]
        .join(' ')
        .toLowerCase();

      if (tokens.length > 0) {
        return tokens.every((tok) => haystack.includes(tok));
      }
      return haystack.includes(queryLower);
    });

    if (!resultsSlot) return;
    resultsSlot.innerHTML = filtered.length
      ? `<div class="grid-3">
          ${filtered
            .map(
              (a) => `
            <article class="ailment-card" data-open-ailment="${escapeHtml(a.id)}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                <span style="font-size:0.74rem;font-weight:700;color:var(--text-light);text-transform:uppercase;letter-spacing:0.03em;">
                  ${escapeHtml(a.category)}
                </span>
                ${getSeverityBadge(a.severity, a.severity === 'emergency' ? 'Emergency' : a.severity === 'vet-soon' ? 'Vet Care' : 'Home Care')}
              </div>
              <h3>${escapeHtml(a.name)}</h3>
              <p class="ailment-summary">${escapeHtml(a.summary)}</p>
              <div class="tag-row">
                ${(a.keywords || [])
                  .slice(0, 3)
                  .map((k) => `<span class="mini-tag">${escapeHtml(k)}</span>`)
                  .join('')}
              </div>
            </article>
          `
            )
            .join('')}
        </div>`
      : `<div class="card" style="text-align:center;padding:36px 20px;">
          <h3 style="margin-bottom:6px;">No guide matched “${escapeHtml(searchQuery)}”</h3>
          <p style="color:var(--text-muted);font-size:0.9rem;margin-bottom:14px;">
            Try fewer words, browse all ${EQUINE_AILMENTS.length} guides, or ask EquiCare directly.
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="ask-equicare-from-lib">${icon('sparkles')} Ask EquiCare →</button>
            <button type="button" class="btn btn-secondary" id="clear-ail-search">Show All ${EQUINE_AILMENTS.length} Guides</button>
          </div>
        </div>`;

    resultsSlot.querySelectorAll('[data-open-ailment]').forEach((card) => {
      card.addEventListener('click', () => {
        app.openAilmentById(card.dataset.openAilment);
      });
    });

    resultsSlot.querySelector('#ask-equicare-from-lib')?.addEventListener('click', () => {
      app.navigate('assistant');
    });

    resultsSlot.querySelector('#clear-ail-search')?.addEventListener('click', () => {
      searchQuery = '';
      selectedCategory = 'All';
      renderAilmentsLibrary(container, app);
    });
  };

  renderResultsOnly();

  const searchInput = container.querySelector('#ailment-search-input');
  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderResultsOnly();
  });

  container.querySelectorAll('[data-quick-term]').forEach((btn) => {
    btn.addEventListener('click', () => {
      searchQuery = btn.dataset.quickTerm;
      selectedCategory = 'All';
      renderAilmentsLibrary(container, app);
    });
  });

  container.querySelectorAll('[data-ail-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCategory = btn.dataset.ailCat;
      renderAilmentsLibrary(container, app);
    });
  });

  container.querySelector('[data-nav-wounds]')?.addEventListener('click', () => app.navigate('wounds'));
}

function renderAilmentDetail(container, item, app) {
  const horse = getActiveHorse() || { vetPhone: '' };

  container.innerHTML = `
    <div style="margin-bottom:16px;">
      <button type="button" class="btn btn-secondary btn-sm" id="back-to-ailments">
        ← Back to Library
      </button>
    </div>

    <div class="card" style="padding:26px;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge badge-hunter">${escapeHtml(item.category)}</span>
        ${getSeverityBadge(item.severity, item.severityLabel)}
      </div>

      <h1 class="page-title" style="margin-bottom:10px;">${escapeHtml(item.name)}</h1>
      <p style="font-size:1rem;color:var(--text-muted);max-width:780px;">${escapeHtml(item.summary)}</p>

      ${
        item.redFlags?.length
          ? `<div class="callout callout-danger" style="margin-top:20px;">
              ${icon('alert')}
              <div>
                <strong>When to Call the Vet Immediately${horse.vetPhone ? ` (${escapeHtml(horse.vetPhone)})` : ''}:</strong>
                <ul class="bullet-list" style="margin-top:6px;">
                  ${item.redFlags.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
                </ul>
              </div>
            </div>`
          : ''
      }

      <div class="grid-2" style="margin-top:22px;">
        <div style="background:var(--bg);border:1px solid var(--border);border-radius:16px;padding:18px;">
          <h3 style="font-size:1.05rem;margin-bottom:10px;">Symptoms &amp; Signs to Look For</h3>
          <ul class="bullet-list">
            ${(item.symptoms || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
          </ul>
        </div>

        <div style="background:var(--bg);border:1px solid var(--border);border-radius:16px;padding:18px;">
          <h3 style="font-size:1.05rem;margin-bottom:10px;">Common Causes</h3>
          <ul class="bullet-list">
            ${(item.causes || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="report-section" style="margin-top:22px;">
        <h4>First Aid &amp; Management Steps</h4>
        <ul class="bullet-list">
          ${(item.firstAid || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
        </ul>
      </div>

      <div class="report-section">
        <h4>Prevention Tips</h4>
        <ul class="bullet-list">
          ${(item.prevention || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
        </ul>
      </div>

      ${
        item.references?.length
          ? `<div class="report-section">
              <h4>Further Reading &amp; Saved Vet Links</h4>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${item.references
                  .filter((ref) => typeof ref.url === 'string' && /^https?:\/\//i.test(ref.url))
                  .map(
                    (ref) =>
                      `<a class="btn btn-secondary btn-sm" href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                        ${escapeHtml(ref.label)} ↗
                      </a>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <div style="margin-top:22px;padding-top:16px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;">
        <span style="font-size:0.8rem;color:var(--text-muted);">
          Educational equine reference only — always consult a qualified equine veterinarian for diagnosis and prescriptions.
        </span>
        <button type="button" class="btn btn-saddle btn-sm" id="detail-to-wounds">
          ${icon('stethoscope')} Check This in Symptom Checker
        </button>
      </div>
    </div>
  `;

  container.querySelector('#back-to-ailments')?.addEventListener('click', () => {
    selectedAilmentId = null;
    app.navigate('ailments');
  });

  container.querySelector('#detail-to-wounds')?.addEventListener('click', () => {
    selectedAilmentId = null;
    app.navigate('wounds');
  });
}
