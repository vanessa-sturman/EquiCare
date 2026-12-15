import { icon } from '../icons.js';
import {
  analyzeWoundOrLump,
  buildOfflineSymptomTriage,
  evaluateWoundRedFlags,
  isEyeIssueType,
} from '../services/gemini.js';
import {
  addWoundAssessment,
  deleteMediaFile,
  deleteWoundAssessment,
  getActiveHorse,
  getAIStatus,
  getClinicalContextForHorse,
  getState,
  uploadMediaImage,
} from '../services/storage.js';
import {
  copyTextResilient,
  escapeHtml,
  formatDateTime,
  safeImageUrl,
  sanitizePhoneHref,
  shareOrCopyText,
} from '../utils/dates.js';
import { compressImageFile } from '../utils/video.js';

const ISSUE_TYPES = [
  'Cut / Scrape / Wound',
  'Lump / Swelling / Bump',
  'Skin / Scabs / Hair Loss',
  'Hoof / Lower Leg Issue',
  'Eye Issue',
  'Other / Not Sure',
];

const BODY_ZONES = [
  'Head / Eye / Neck',
  'Withers / Back',
  'Chest / Shoulder',
  'Belly / Flank',
  'Hindquarters',
  'Upper Leg',
  'Knee (Front Joint)',
  'Hock (Hind Joint)',
  'Tendons (Lower Leg)',
  'Fetlock (Ankle Joint)',
  'Pastern / Hoof',
];

const QUICK_SAFETY_QUESTIONS = [
  { key: 'weightBearing', prompt: 'Standing & walking comfortably?', yesLabel: 'Yes', noLabel: 'No / Limping' },
  { key: 'brightAndEating', prompt: 'Bright, alert & eating normally?', yesLabel: 'Yes', noLabel: 'No / Off feed' },
  { key: 'noHeavyBleeding', prompt: 'Any heavy bleeding?', yesLabel: 'None / Minimal', noLabel: 'Heavy bleeding' },
  { key: 'surfaceOnly', prompt: 'Any deep cut or sticky fluid?', yesLabel: 'None / Surface only', noLabel: 'Deep cut / sticky fluid' },
];

const CLINICAL_SIGNS = [
  { label: 'Heat or warmth', redflag: false },
  { label: 'Pain on touch', redflag: false },
  { label: 'Pus, oozing, or foul odour', redflag: true },
  { label: 'Growing rapidly', redflag: true },
];

let activeHorseScopeId = null;
let photoDataUrl = '';
let comparePreviousId = '';
let intake = {
  issueType: '',
  location: '',
  quickChecks: {
    weightBearing: '',
    brightAndEating: '',
    noHeavyBleeding: '',
    surfaceOnly: '',
  },
  signs: [],
  description: '',
};
let latestResult = null;
let latestResultLabel = '';
let latestResultMediaUrl = '';
let isAssessing = false;
let activeAbortController = null;
let pendingOpenId = null;

export function setPendingWoundReport(id) {
  pendingOpenId = id;
}

function clearIntakeForm() {
  photoDataUrl = '';
  comparePreviousId = '';
  intake = {
    issueType: '',
    location: '',
    quickChecks: {
      weightBearing: '',
      brightAndEating: '',
      noHeavyBleeding: '',
      surfaceOnly: '',
    },
    signs: [],
    description: '',
  };
}

function resetIfHorseChanged(horseId) {
  if (activeHorseScopeId && activeHorseScopeId !== horseId) {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    clearIntakeForm();
    latestResult = null;
    latestResultLabel = '';
    latestResultMediaUrl = '';
    isAssessing = false;
  }
  activeHorseScopeId = horseId;
}

function renderHorseAnatomySvg(selectedLocation) {
  const sel = (zone) => (selectedLocation === zone ? 'selected' : '');

  return `
    <svg viewBox="0 0 480 338" fill="none" aria-label="Interactive horse body map" style="width:100%;height:auto;display:block;">
      <!-- Soft ground shadow -->
      <ellipse cx="218" cy="320" rx="134" ry="5.5" fill="#e3dccd" />

      <!-- Far Hindleg (tucked smoothly up behind the flank/belly so it joins seamlessly) -->
      <path d="M 150 162 L 180 166 C 176 196 168 220 158 242 L 157 284 C 160 287 160 291 158 294 L 165 306 L 170 318 L 152 318 L 154 307 L 147 296 C 144 293 144 289 146 286 L 146 250 C 144 246 144 241 146 236 C 151 220 154 198 150 162 Z"
        fill="#d6cbb9" stroke="#a69780" stroke-width="1.2" stroke-linejoin="round" />
      <path d="M 154 307 L 165 306 L 170 318 L 152 318 Z" fill="#776a5b" />

      <!-- Far Foreleg (tucked smoothly up into the chest/shoulder behind the main silhouette — zero gap!) -->
      <path d="M 284 156 L 312 158 C 313 186 312 216 312 236 C 313 240 313 245 311 248 L 313 285 C 315 288 315 292 313 295 L 321 306 L 326 318 L 308 318 L 309 307 L 302 296 C 300 292 300 288 303 285 L 301 248 C 299 244 299 239 301 235 C 296 212 290 186 284 156 Z"
        fill="#d6cbb9" stroke="#a69780" stroke-width="1.2" stroke-linejoin="round" />
      <path d="M 309 307 L 321 306 L 326 318 L 308 318 Z" fill="#776a5b" />

      <!-- Flowing Tail -->
      <path d="M 106 118 C 84 128 70 162 72 212 C 73 230 78 244 86 248 C 85 224 86 196 92 169 C 96 150 102 134 108 126 Z"
        fill="#8c7559" stroke="#6c5840" stroke-width="1.2" />

      <!-- Main Horse Silhouette (balanced warmblood proportions: long sleek legs, sculpted hock/knee, angled pasterns) -->
      <path d="M 354 34 L 356 15 L 363 30 L 370 13 L 374 34 C 386 48 398 67 407 82 C 410 88 407 97 400 100 C 394 102 387 100 382 95 C 375 90 366 89 358 86 C 351 83 346 77 343 73 C 334 95 326 121 319 142 C 324 157 318 175 304 185 C 301 203 298 221 296 236 C 298 240 297 246 294 249 L 293 285 C 296 289 295 293 293 296 L 300 306 L 306 318 L 286 318 L 288 307 L 281 296 C 278 292 279 287 282 284 L 282 249 C 280 245 280 239 282 235 C 279 218 275 202 272 189 C 238 197 196 196 164 186 C 161 199 152 216 134 236 C 132 241 131 246 129 250 L 128 285 C 131 289 130 293 128 296 L 135 306 L 141 318 L 122 318 L 124 307 L 117 296 C 114 292 115 287 118 284 L 118 250 C 114 245 112 239 114 234 C 116 226 118 214 114 200 C 109 187 104 176 101 164 C 98 144 101 124 111 111 C 124 96 146 92 170 98 C 196 105 224 106 250 99 C 262 96 271 88 281 91 C 304 65 327 42 354 34 Z"
        fill="#ebe2d3" stroke="#7d6c56" stroke-width="1.8" stroke-linejoin="round" />

      <!-- Mane & Forelock -->
      <path d="M 354 34 C 327 41 303 63 279 91 C 284 80 294 65 307 52 C 321 39 338 32 354 31 Z"
        fill="#8c7559" />
      <path d="M 369 29 C 376 34 380 41 382 48 C 377 43 372 38 367 35 Z" fill="#8c7559" />

      <!-- Dark Hooves (near legs) -->
      <path d="M 288 307 L 300 306 L 306 318 L 286 318 Z" fill="#5e5245" />
      <path d="M 124 307 L 135 306 L 141 318 L 122 318 Z" fill="#5e5245" />

      <!-- Subtle anatomical contour lines (shoulder, stifle, tendon definition, eye, nostril) -->
      <path d="M 280 107 C 278 130 287 154 301 172" stroke="#c3b6a0" stroke-width="1.3" stroke-linecap="round" />
      <path d="M 164 186 C 157 167 156 146 164 126" stroke="#c3b6a0" stroke-width="1.3" stroke-linecap="round" />
      <path d="M 285 253 L 285 282" stroke="#b9ab94" stroke-width="1.1" stroke-linecap="round" />
      <path d="M 121 253 L 121 282" stroke="#b9ab94" stroke-width="1.1" stroke-linecap="round" />
      <circle cx="374" cy="49" r="2.2" fill="#463b2f" />
      <ellipse cx="401" cy="87" rx="2.2" ry="1.4" transform="rotate(-25 401 87)" fill="#5e5245" />
      <path d="M 390 97 C 395 97 399 95 402 93" stroke="#7d6c56" stroke-width="1.2" stroke-linecap="round" />

      <!-- ===== CLICKABLE BODY REGION HOTSPOTS ===== -->

      <!-- Head / Eye / Neck -->
      <g class="horse-hotspot ${sel('Head / Eye / Neck')}" data-zone="Head / Eye / Neck">
        <path class="hs-hit" d="M 281 91 C 304 65 327 42 354 34 L 370 13 L 374 34 C 386 48 398 67 407 82 C 410 88 407 97 400 100 C 394 102 387 100 382 95 C 375 90 366 89 358 86 C 351 83 346 77 343 73 C 334 95 326 121 319 142 L 282 115 Z" />
        <line x1="369" y1="62" x2="408" y2="42" stroke="#7d6c56" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="369" cy="62" r="4.5" />
        <text class="hs-label" x="412" y="45">Head / Eye</text>
        <text class="hs-label" x="412" y="56" style="font-size:9px;opacity:0.85;">&amp; Neck</text>
      </g>

      <!-- Withers / Back -->
      <g class="horse-hotspot ${sel('Withers / Back')}" data-zone="Withers / Back">
        <path class="hs-hit" d="M 166 98 C 194 105 224 106 250 99 C 262 96 271 88 281 91 L 278 134 L 166 134 Z" />
        <line x1="226" y1="106" x2="226" y2="74" stroke="#7d6c56" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="226" cy="106" r="4.5" />
        <text class="hs-label" x="226" y="68" text-anchor="middle">Withers / Back</text>
      </g>

      <!-- Hindquarters -->
      <g class="horse-hotspot ${sel('Hindquarters')}" data-zone="Hindquarters">
        <path class="hs-hit" d="M 111 111 C 124 96 146 92 170 98 L 164 186 L 106 184 C 98 158 100 128 111 111 Z" />
        <line x1="132" y1="130" x2="96" y2="96" stroke="#7d6c56" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="132" cy="130" r="4.5" />
        <text class="hs-label" x="92" y="92" text-anchor="end">Hindquarters</text>
      </g>

      <!-- Belly / Flank -->
      <g class="horse-hotspot ${sel('Belly / Flank')}" data-zone="Belly / Flank">
        <path class="hs-hit" d="M 164 134 L 278 134 L 272 189 C 238 197 196 196 164 186 Z" />
        <circle class="hs-pin" cx="222" cy="166" r="4.5" />
        <text class="hs-label" x="222" y="155" text-anchor="middle">Belly / Flank</text>
      </g>

      <!-- Chest / Shoulder -->
      <g class="horse-hotspot ${sel('Chest / Shoulder')}" data-zone="Chest / Shoulder">
        <path class="hs-hit" d="M 278 115 L 319 142 C 324 157 318 175 304 185 L 272 189 Z" />
        <line x1="303" y1="154" x2="354" y2="148" stroke="#7d6c56" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="303" cy="154" r="4.5" />
        <text class="hs-label" x="358" y="151">Chest / Shoulder</text>
      </g>

      <!-- Upper Leg (Forearm & Gaskin) -->
      <g class="horse-hotspot ${sel('Upper Leg')}" data-zone="Upper Leg">
        <path class="hs-hit" d="M 108 184 L 164 186 C 158 204 148 220 138 232 L 114 232 Z M 272 189 L 304 185 L 298 232 L 280 232 Z" />
        <line x1="292" y1="208" x2="354" y2="205" stroke="#7d6c56" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="136" cy="206" r="4" />
        <circle class="hs-pin" cx="290" cy="208" r="4" />
        <text class="hs-label" x="358" y="208">Upper Leg</text>
      </g>

      <!-- Hock (Hind Joint) -->
      <g class="horse-hotspot sensitive ${sel('Hock (Hind Joint)')}" data-zone="Hock (Hind Joint)">
        <rect class="hs-hit" x="110" y="230" width="28" height="22" rx="7" />
        <line x1="118" y1="241" x2="72" y2="241" stroke="#9a3412" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="123" cy="241" r="4.2" />
        <text class="hs-label" x="68" y="244" text-anchor="end">Hock</text>
      </g>

      <!-- Knee (Front Joint) -->
      <g class="horse-hotspot sensitive ${sel('Knee (Front Joint)')}" data-zone="Knee (Front Joint)">
        <rect class="hs-hit" x="277" y="232" width="24" height="20" rx="7" />
        <line x1="295" y1="242" x2="354" y2="242" stroke="#9a3412" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="289" cy="242" r="4.2" />
        <text class="hs-label" x="358" y="245">Knee</text>
      </g>

      <!-- Tendons (Lower Leg / Back of Cannon) -->
      <g class="horse-hotspot sensitive ${sel('Tendons (Lower Leg)')}" data-zone="Tendons (Lower Leg)">
        <rect class="hs-hit" x="114" y="253" width="18" height="31" rx="5" />
        <rect class="hs-hit" x="278" y="253" width="19" height="31" rx="5" />
        <line x1="118" y1="268" x2="72" y2="268" stroke="#9a3412" stroke-width="1" stroke-dasharray="2 2" />
        <line x1="293" y1="268" x2="354" y2="268" stroke="#9a3412" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="121" cy="268" r="4.2" />
        <circle class="hs-pin" cx="286" cy="268" r="4.2" />
        <text class="hs-label" x="68" y="271" text-anchor="end">Tendons</text>
        <text class="hs-label" x="358" y="271">Tendons</text>
      </g>

      <!-- Fetlock (Ankle Joint) -->
      <g class="horse-hotspot sensitive ${sel('Fetlock (Ankle Joint)')}" data-zone="Fetlock (Ankle Joint)">
        <rect class="hs-hit" x="112" y="284" width="22" height="16" rx="6" />
        <rect class="hs-hit" x="276" y="284" width="22" height="16" rx="6" />
        <line x1="294" y1="292" x2="354" y2="294" stroke="#9a3412" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="122" cy="292" r="4" />
        <circle class="hs-pin" cx="287" cy="292" r="4" />
        <text class="hs-label" x="358" y="297">Fetlock</text>
      </g>

      <!-- Pastern / Hoof -->
      <g class="horse-hotspot ${sel('Pastern / Hoof')}" data-zone="Pastern / Hoof">
        <rect class="hs-hit" x="117" y="300" width="30" height="22" rx="6" />
        <rect class="hs-hit" x="281" y="300" width="30" height="22" rx="6" />
        <line x1="302" y1="312" x2="354" y2="316" stroke="#7d6c56" stroke-width="1" stroke-dasharray="2 2" />
        <circle class="hs-pin" cx="131" cy="312" r="4" />
        <circle class="hs-pin" cx="295" cy="312" r="4" />
        <text class="hs-label" x="358" y="319">Pastern / Hoof</text>
      </g>
    </svg>
  `;
}

export function renderWoundChecker(container, app) {
  const horse = getActiveHorse();
  resetIfHorseChanged(horse.id);

  const state = getState();
  const aiStatus = getAIStatus();
  const clinical = getClinicalContextForHorse(horse.id);
  const history = state.woundAssessments.filter((w) => w.horseId === horse.id);
  const priorPhotos = history.filter((h) => Boolean(h.mediaUrl));
  const cleanVetPhone = sanitizePhoneHref(horse.vetPhone);

  if (pendingOpenId) {
    const found = history.find((w) => w.id === pendingOpenId);
    if (found) {
      latestResult = found.result;
      latestResultLabel = `Saved check • ${formatDateTime(found.createdAt)}`;
      latestResultMediaUrl = found.mediaUrl || '';
    }
    pendingOpenId = null;
  }

  const redFlags = evaluateWoundRedFlags(intake);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Symptom &amp; Issue Checker</h1>
        <p class="page-subtitle">Log any scrape, bump, skin issue, or hoof worry on <strong>${escapeHtml(horse.name)}</strong> for calm, practical next steps.</p>
      </div>
      <span class="badge ${aiStatus.configured ? 'badge-ok' : 'badge-neutral'}">
        ${icon('sparkles')} ${aiStatus.configured ? 'Live Gemini Vision Ready' : 'Built-In First-Aid Guide'}
      </span>
    </div>

    ${
      redFlags.hasRedFlag
        ? `<div class="callout ${redFlags.isEmergency ? 'callout-danger' : 'callout-warn'}" style="margin-bottom:18px;">
            ${icon('alert')}
            <div style="flex:1;">
              <strong>${redFlags.isEmergency ? 'Worth Calling Your Vet Today:' : 'Worth Checking With Your Vet:'}</strong>
              <ul class="bullet-list" style="margin-top:4px;font-size:0.85rem;">
                ${redFlags.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
              ${
                cleanVetPhone
                  ? `<div style="margin-top:8px;">
                      <a class="btn btn-primary btn-sm" href="tel:${escapeHtml(cleanVetPhone)}" style="text-decoration:none;background:${redFlags.isEmergency ? 'var(--danger)' : 'var(--hunter)'};">${icon('phone')} Call Vet (${escapeHtml(horse.vetPhone)})</a>
                    </div>`
                  : ''
              }
            </div>
          </div>`
        : redFlags.watchNotes.length
        ? `<div class="callout callout-info" style="margin-bottom:18px;font-size:0.84rem;">
            ${icon('stethoscope')}
            <div>${escapeHtml(redFlags.watchNotes[0])}</div>
          </div>`
        : ''
    }

    <div class="split-layout">
      <!-- Left Column: Intake Form -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
            <h3 style="font-size:1.08rem;">1. Photo (Optional)</h3>
            <span style="font-size:0.76rem;color:var(--text-muted);">${aiStatus.configured ? 'Saved locally + inspected by Gemini' : 'Saved locally to track healing'}</span>
          </div>

          ${
            photoDataUrl
              ? `<div class="photo-preview-box">
                  <img src="${safeImageUrl(photoDataUrl)}" alt="Uploaded horse photo" />
                  <button type="button" class="photo-remove-btn" id="remove-wound-photo">Remove Photo</button>
                </div>`
              : `<div class="dropzone" id="wound-dropzone">
                  <div class="dropzone-icon" style="background:var(--saddle-soft);color:var(--saddle);">${icon('camera')}</div>
                  <div style="font-weight:700;">Snap or drop a clear close-up photo</div>
                  <div style="font-size:0.81rem;color:var(--text-muted);max-width:350px;">
                    Holding a coin beside a lump or scrape makes it easy to tell later if it’s shrinking or growing.
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                    <label class="btn btn-saddle btn-sm" for="wound-camera-input" style="cursor:pointer;">
                      ${icon('camera')} Use Camera
                      <input type="file" id="wound-camera-input" accept="image/*" capture="environment" class="hidden" />
                    </label>
                    <label class="btn btn-secondary btn-sm" for="wound-photo-input" style="cursor:pointer;">
                      ${icon('upload')} Choose Photo
                      <input type="file" id="wound-photo-input" accept="image/*" class="hidden" />
                    </label>
                  </div>
                </div>`
          }

          ${
            priorPhotos.length && aiStatus.configured
              ? `<div class="field" style="margin-top:12px;">
                  <label for="compare-prior-select">Compare Healing Against a Previous Photo (Optional)</label>
                  <select id="compare-prior-select" class="select">
                    <option value="">No comparison (assess today's photo only)</option>
                    ${priorPhotos
                      .slice(0, 8)
                      .map(
                        (p) =>
                          `<option value="${escapeHtml(p.id)}" ${comparePreviousId === p.id ? 'selected' : ''}>${formatDateTime(p.createdAt)} — ${escapeHtml(p.intake.location || p.result.headline)}</option>`
                      )
                      .join('')}
                  </select>
                </div>`
              : ''
          }
        </div>

        <div class="card">
          <h3 style="font-size:1.08rem;margin-bottom:6px;">2. What’s Going On &amp; Where? *</h3>
          <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:12px;">
            Pick what best describes it and tap the spot on ${escapeHtml(horse.name)}.
          </p>

          <div class="pill-bar" style="margin-bottom:14px;">
            ${ISSUE_TYPES.map(
              (type) => `
              <button type="button" class="pill-btn ${intake.issueType === type ? 'active' : ''}" data-issue-type="${escapeHtml(type)}">
                ${escapeHtml(type)}
              </button>
            `
            ).join('')}
          </div>

          <div class="anatomy-box">
            <div style="font-size:0.8rem;font-weight:700;color:var(--text-muted);margin-bottom:6px;">
              Location selected: <strong style="color:${intake.location ? 'var(--hunter)' : 'var(--warn)'};">${escapeHtml(intake.location || 'Tap a spot on the horse or pick below')}</strong>
            </div>
            <div class="anatomy-svg-wrap">
              ${renderHorseAnatomySvg(intake.location)}
            </div>
            <div style="font-size:0.74rem;color:var(--text-muted);text-align:center;margin-bottom:8px;">
              Rust-coloured pins (Knee, Hock, Tendons, Fetlock) mark lower-leg areas worth watching a bit closer.
            </div>
            <details style="margin-top:4px;">
              <summary style="cursor:pointer;font-size:0.78rem;font-weight:700;color:var(--hunter);list-style:none;text-align:center;">
                Or pick location from a list ▾
              </summary>
              <div class="zone-pill-grid" style="margin-top:8px;">
                ${BODY_ZONES.map(
                  (z) => `
                  <button type="button" class="zone-pill ${intake.location === z ? 'selected' : ''}" data-zone="${escapeHtml(z)}">
                    ${escapeHtml(z)}
                  </button>
                `
                ).join('')}
              </div>
            </details>
          </div>

          <div style="margin-top:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <label style="font-size:0.83rem;font-weight:700;">3. Quick Safety Check *</label>
              <button type="button" class="btn btn-ghost btn-sm" id="quick-checks-all-yes" style="padding:3px 9px;font-size:0.76rem;color:var(--hunter);">
                ${icon('check')} All 4 look normal
              </button>
            </div>
            <div style="display:flex;flex-direction:column;gap:7px;">
              ${QUICK_SAFETY_QUESTIONS.map((q) => {
                const ans = intake.quickChecks?.[q.key] || '';
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:var(--bg);border:1px solid var(--border);border-radius:11px;padding:8px 11px;">
                    <span style="font-size:0.82rem;font-weight:600;color:var(--text);">${escapeHtml(q.prompt)}</span>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="zone-pill ${ans === 'yes' ? 'selected' : ''}" data-qc-key="${q.key}" data-qc-val="yes">${escapeHtml(q.yesLabel)}</button>
                      <button type="button" class="zone-pill" style="${ans === 'no' ? 'background:var(--danger);border-color:var(--danger);color:#fff;' : ''}" data-qc-key="${q.key}" data-qc-val="no">${escapeHtml(q.noLabel)}</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <label style="font-size:0.8rem;font-weight:700;display:block;margin:12px 0 6px;color:var(--text-muted);">Any of these extra signs? (Optional)</label>
            <div class="check-grid">
              ${CLINICAL_SIGNS.map((s) => {
                const checked = intake.signs.includes(s.label);
                return `
                  <label class="check-chip ${s.redflag ? 'redflag' : ''}">
                    <input type="checkbox" data-sign="${escapeHtml(s.label)}" ${checked ? 'checked' : ''} />
                    <span>${escapeHtml(s.label)}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          ${
            redFlags.hasRedFlag
              ? `<div class="callout ${redFlags.isEmergency ? 'callout-danger' : 'callout-warn'}" style="margin-top:12px;padding:10px 12px;font-size:0.83rem;align-items:flex-start;">
                  ${icon('alert')}
                  <div style="flex:1;">
                    <strong>${redFlags.isEmergency ? 'Worth calling your vet today:' : 'Worth booking a vet check:'}</strong>
                    <ul style="margin:4px 0 0;padding-left:18px;">
                      ${redFlags.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
                    </ul>
                  </div>
                  ${
                    cleanVetPhone
                      ? `<a href="tel:${escapeHtml(cleanVetPhone)}" class="btn ${redFlags.isEmergency ? 'btn-danger-soft' : 'btn-secondary'} btn-sm" style="flex-shrink:0;">${icon('phone')} Call Vet</a>`
                      : ''
                  }
                </div>`
              : ''
          }

          <div class="field" style="margin-top:14px;">
            <label for="wound-desc-input">4. Quick notes (size, feel, how long it’s been there)</label>
            <textarea id="wound-desc-input" class="textarea" placeholder="e.g., Small 2 cm paddock fence graze, clean and not swollen — or firm pea-sized bump noticed last week...">${escapeHtml(intake.description)}</textarea>
          </div>

          <div style="margin-top:12px;font-size:0.79rem;color:var(--text-muted);background:var(--bg);padding:9px 11px;border-radius:10px;">
            <strong>Auto-checked from Care Log:</strong> ${escapeHtml(clinical.tetanusDetail)}${clinical.isGreyHorse ? ' · Grey coat noted' : ''}.
          </div>

          <div style="margin-top:16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            ${
              isAssessing
                ? `<button type="button" class="btn btn-danger-soft btn-sm" id="cancel-wound-ai">Cancel</button>`
                : `<span style="font-size:0.79rem;color:var(--text-muted);">${
                    aiStatus.configured && aiStatus.authorized && photoDataUrl
                      ? 'Gemini Vision will inspect your photo & give practical next steps.'
                      : 'Saves to timeline & clears form ready for the next check.'
                  }</span>`
            }
            <button type="button" class="btn btn-saddle" id="run-wound-ai-btn" ${isAssessing ? 'disabled' : ''}>
              ${
                isAssessing
                  ? `<span class="spinner"></span> Checking...`
                  : aiStatus.configured && aiStatus.authorized && photoDataUrl
                  ? `${icon('sparkles')} Inspect Photo &amp; Save`
                  : `${icon('stethoscope')} Check &amp; Save Entry`
              }
            </button>
          </div>
        </div>
      </div>

      <!-- Right Column: Result & History -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div id="wound-result-anchor">
          ${
            latestResult
              ? renderWoundResultCard(latestResult, latestResultLabel, horse, latestResultMediaUrl)
              : `<div class="card" style="text-align:center;padding:42px 22px;">
                  <div class="dropzone-icon" style="margin:0 auto 12px;background:var(--saddle-soft);color:var(--saddle);">${icon('stethoscope')}</div>
                  <h3 style="font-size:1.15rem;margin-bottom:6px;">Practical Care &amp; Next Steps</h3>
                  <p style="color:var(--text-muted);font-size:0.89rem;max-width:380px;margin:0 auto;">
                    Pick what’s going on and tap the spot on ${escapeHtml(horse.name)}’s horse map. You’ll get calm, realistic home-care tips—and clear guidance on when it actually needs a vet.
                  </p>
                </div>`
          }
        </div>

        <div class="card">
          <h3 style="font-size:1.05rem;margin-bottom:12px;">Saved Health Checks (${history.length})</h3>
          ${
            history.length
              ? `<div class="record-list">
                  ${history
                    .map((item) => {
                      const imgUrl = safeImageUrl(item.mediaUrl);
                      return `
                        <div class="record-row" style="padding:11px;">
                          <div class="record-main" style="align-items:center;cursor:pointer;" data-load-wound="${escapeHtml(item.id)}">
                            ${
                              imgUrl
                                ? `<img src="${imgUrl}" alt="Saved photo" style="width:48px;height:48px;border-radius:10px;object-fit:cover;flex-shrink:0;" />`
                                : `<div class="pillar-icon" style="width:40px;height:40px;background:var(--saddle-soft);color:var(--saddle);">${icon('stethoscope')}</div>`
                            }
                            <div style="min-width:0;">
                              <div class="record-title" style="font-size:0.89rem;">${escapeHtml(item.result.headline)}</div>
                              <div class="record-meta">${formatDateTime(item.createdAt)} • ${escapeHtml(item.intake.location || 'Unspecified')}</div>
                            </div>
                          </div>
                          <button type="button" class="icon-btn" data-del-wound="${escapeHtml(item.id)}" title="Delete check">
                            ${icon('trash')}
                          </button>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
              : `<p style="font-size:0.87rem;color:var(--text-muted);">Saved photos and checks for ${escapeHtml(horse.name)} appear here so you can track healing over time.</p>`
          }
        </div>
      </div>
    </div>
  `;

  // Photo picker + camera + drag-and-drop
  const handleImageFile = async (file) => {
    if (!file) return;
    try {
      photoDataUrl = await compressImageFile(file, 1024, 0.84);
      renderWoundChecker(container, app);
    } catch (err) {
      app.toast(err.message || 'Could not load photo.', true);
    }
  };

  container.querySelector('#wound-photo-input')?.addEventListener('change', (e) => handleImageFile(e.target.files?.[0]));
  container.querySelector('#wound-camera-input')?.addEventListener('change', (e) => handleImageFile(e.target.files?.[0]));

  const dropzone = container.querySelector('#wound-dropzone');
  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    handleImageFile(e.dataTransfer?.files?.[0]);
  });

  container.querySelector('#remove-wound-photo')?.addEventListener('click', () => {
    photoDataUrl = '';
    renderWoundChecker(container, app);
  });

  container.querySelector('#compare-prior-select')?.addEventListener('change', (e) => {
    comparePreviousId = e.target.value;
  });

  // Issue type pills (auto-sync Eye Issue -> Head / Eye / Neck)
  container.querySelectorAll('[data-issue-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      intake.issueType = btn.dataset.issueType;
      if (isEyeIssueType(intake.issueType)) {
        intake.location = 'Head / Eye / Neck';
      }
      renderWoundChecker(container, app);
    });
  });

  // Body zones (SVG hotspots + pills)
  container.querySelectorAll('[data-zone]').forEach((el) => {
    el.addEventListener('click', () => {
      const chosen = el.dataset.zone;
      if (isEyeIssueType(intake.issueType) && chosen !== 'Head / Eye / Neck') {
        app.toast('Eye Issues stay on Head / Eye / Neck. Pick another issue type to check a different body part.');
        return;
      }
      intake.location = chosen;
      renderWoundChecker(container, app);
    });
  });

  // Quick Safety Check Yes/No pills + 1-tap "All 4 look normal"
  container.querySelectorAll('[data-qc-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { qcKey, qcVal } = btn.dataset;
      intake.quickChecks = { ...intake.quickChecks, [qcKey]: qcVal };
      renderWoundChecker(container, app);
    });
  });

  container.querySelector('#quick-checks-all-yes')?.addEventListener('click', () => {
    intake.quickChecks = {
      weightBearing: 'yes',
      brightAndEating: 'yes',
      noHeavyBleeding: 'yes',
      surfaceOnly: 'yes',
    };
    renderWoundChecker(container, app);
  });

  // Clinical signs checkboxes
  container.querySelectorAll('[data-sign]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const label = cb.dataset.sign;
      if (cb.checked) {
        if (!intake.signs.includes(label)) intake.signs.push(label);
      } else {
        intake.signs = intake.signs.filter((s) => s !== label);
      }
      renderWoundChecker(container, app);
    });
  });

  container.querySelector('#wound-desc-input')?.addEventListener('input', (e) => {
    intake.description = e.target.value;
  });

  container.querySelector('#cancel-wound-ai')?.addEventListener('click', () => {
    if (activeAbortController) {
      activeAbortController.abort(new Error('Check cancelled.'));
    }
  });

  // Run Check, save to timeline, and CLEAR the entry form for the next entry!
  container.querySelector('#run-wound-ai-btn')?.addEventListener('click', async () => {
    if (!intake.issueType || !intake.location) {
      app.toast('Please pick both an issue type and a body location first.');
      return;
    }
    const unanswered = QUICK_SAFETY_QUESTIONS.some((q) => !intake.quickChecks?.[q.key]);
    if (unanswered) {
      app.toast('Please answer the 4 quick safety checks (or tap “All 4 look normal”) first.');
      return;
    }

    const myController = new AbortController();
    activeAbortController = myController;
    isAssessing = true;
    const requestHorseId = horse.id;
    const snapshotPhoto = photoDataUrl;
    const snapshotIntake = {
      ...intake,
      quickChecks: { ...intake.quickChecks },
      signs: [...intake.signs],
    };
    renderWoundChecker(container, app);

    try {
      const prevItem = comparePreviousId ? priorPhotos.find((p) => p.id === comparePreviousId) : null;

      let result;
      if (aiStatus.configured && aiStatus.authorized && snapshotPhoto) {
        result = await analyzeWoundOrLump({
          imageDataUrl: snapshotPhoto,
          previousMediaUrl: prevItem?.mediaUrl || '',
          intake: snapshotIntake,
          horseId: requestHorseId,
          signal: myController.signal,
        });
      } else {
        result = buildOfflineSymptomTriage({
          intake: snapshotIntake,
          horseId: requestHorseId,
          hasPhoto: Boolean(snapshotPhoto),
        });
      }

      let savedMediaUrl = '';
      if (snapshotPhoto && !myController.signal.aborted && activeAbortController === myController) {
        savedMediaUrl = await uploadMediaImage(snapshotPhoto);
      }

      if (myController.signal.aborted || activeAbortController !== myController) {
        if (savedMediaUrl) deleteMediaFile(savedMediaUrl);
        return;
      }

      const saved = addWoundAssessment({
        horseId: requestHorseId,
        mediaUrl: savedMediaUrl,
        comparedWithId: prevItem?.id || '',
        intake: snapshotIntake,
        result,
      });

      if (activeAbortController === myController && getActiveHorse()?.id === requestHorseId) {
        latestResult = saved?.result || result;
        latestResultLabel = result.mode === 'gemini' ? 'Just assessed with Gemini Vision' : 'Saved to timeline';
        latestResultMediaUrl = saved?.mediaUrl || savedMediaUrl || '';
        // Clear the entry form so it is fresh and ready for the next entry!
        clearIntakeForm();
      }
      app.toast('Saved to timeline — form cleared for your next check.');
    } catch (err) {
      if (activeAbortController === myController) {
        app.toast(err.message || 'Check failed.', true);
      }
    } finally {
      if (activeAbortController === myController) {
        isAssessing = false;
        activeAbortController = null;
        if (app.getCurrentView() === 'wounds') {
          renderWoundChecker(container, app);
          if (latestResult) {
            container.querySelector('#wound-result-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }
    }
  });

  // Open linked encyclopedia guide
  container.querySelectorAll('[data-open-ailment]').forEach((btn) => {
    btn.addEventListener('click', () => app.openAilmentById(btn.dataset.openAilment));
  });

  // Copy / Share / Text Vet Brief (works on both desktop and mobile!)
  container.querySelector('#copy-wound-vet-brief')?.addEventListener('click', () => {
    if (latestResult?.vetBrief) copyTextResilient(latestResult.vetBrief, app, 'Copy Vet Summary');
  });
  container.querySelector('#share-wound-vet-brief')?.addEventListener('click', () => {
    if (latestResult?.vetBrief) shareOrCopyText(latestResult.vetBrief, `${horse.name} Health Check`, app);
  });
  container.querySelector('#text-wound-vet-btn')?.addEventListener('click', () => {
    if (latestResult?.vetBrief) {
      app.openTextVetModal({
        phone: horse.vetPhone,
        vetName: horse.vetName,
        message: latestResult.vetBrief,
      });
    }
  });

  // Load / delete history
  container.querySelectorAll('[data-load-wound]').forEach((el) => {
    el.addEventListener('click', () => {
      const item = history.find((w) => w.id === el.dataset.loadWound);
      if (item) {
        latestResult = item.result;
        latestResultLabel = `Saved check • ${formatDateTime(item.createdAt)}`;
        latestResultMediaUrl = item.mediaUrl || '';
        renderWoundChecker(container, app);
        container.querySelector('#wound-result-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  container.querySelectorAll('[data-del-wound]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this saved health check? This can’t be undone.')) return;
      const id = btn.dataset.delWound;
      const item = history.find((w) => w.id === id);
      if (item && latestResult === item.result) {
        latestResult = null;
        latestResultLabel = '';
        latestResultMediaUrl = '';
      }
      deleteWoundAssessment(id);
      app.toast('Saved check removed.');
    });
  });
}

function renderWoundResultCard(result, subtitleLabel, horse, mediaUrl = '') {
  const urgencyBadge =
    result.urgency === 'emergency'
      ? 'badge-danger'
      : result.urgency === 'vet-soon'
      ? 'badge-warn'
      : 'badge-ok';
  const safePhoto = safeImageUrl(mediaUrl);

  return `
    <div class="card">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <span class="badge ${urgencyBadge}">${escapeHtml(result.urgencyLabel || 'Care Plan Ready')}</span>
        <span class="badge badge-neutral">${result.mode === 'gemini' ? 'Gemini Vision AI' : 'Built-In Guide'}</span>
        ${subtitleLabel ? `<span style="font-size:0.76rem;color:var(--text-light);">${escapeHtml(subtitleLabel)}</span>` : ''}
      </div>
      ${
        safePhoto
          ? `<div style="margin-bottom:12px;">
              ${
                safePhoto.startsWith('/media/')
                  ? `<a href="${safePhoto}" target="_blank" rel="noopener" title="Tap to view full-size photo" style="display:block;">
                      <img src="${safePhoto}" alt="Saved check photo" style="width:100%;max-height:320px;object-fit:contain;background:var(--bg);border-radius:12px;border:1px solid var(--border);" />
                    </a>`
                  : `<img src="${safePhoto}" alt="Saved check photo" style="width:100%;max-height:320px;object-fit:contain;background:var(--bg);border-radius:12px;border:1px solid var(--border);" />`
              }
            </div>`
          : ''
      }
      <h3 style="font-size:1.2rem;margin-bottom:8px;">${escapeHtml(result.headline)}</h3>
      <p style="font-size:0.89rem;color:var(--text-muted);">${escapeHtml(result.visualFindings || '')}</p>

      ${
        result.safetyOverrideReason
          ? `<div class="callout ${result.urgency === 'emergency' ? 'callout-danger' : 'callout-warn'}" style="margin-top:12px;font-size:0.84rem;">
              ${icon('alert')}
              <div><strong>Heads-Up:</strong> ${escapeHtml(result.safetyOverrideReason)}</div>
            </div>`
          : ''
      }

      ${
        result.possibleConditions?.length
          ? `<div class="report-section">
              <h4>Things to Keep in Mind</h4>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${result.possibleConditions
                  .map(
                    (cond) => `
                  <div style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:12px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                      <strong>${escapeHtml(cond.name)}</strong>
                      <span class="badge ${cond.likelihood === 'Most Likely' || cond.likelihood === 'Rule Out First' ? 'badge-hunter' : 'badge-neutral'}">${escapeHtml(cond.likelihood || 'Possible')}</span>
                    </div>
                    <p style="font-size:0.84rem;color:var(--text-muted);margin-top:4px;">${escapeHtml(cond.reason || '')}</p>
                    ${
                      cond.relatedAilmentId
                        ? `<button type="button" class="btn btn-ghost btn-sm" style="margin-top:6px;padding:4px 0;color:var(--hunter);" data-open-ailment="${escapeHtml(cond.relatedAilmentId)}">
                            Read Full Guide ${icon('arrowRight')}
                          </button>`
                        : ''
                    }
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <div class="report-section">
        <h4>Practical First Aid &amp; Next Steps</h4>
        <ul class="bullet-list">
          ${(result.safeFirstAid || []).map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
        </ul>
      </div>

      ${
        result.avoidDoing?.length
          ? `<div class="callout callout-warn" style="margin-top:14px;">
              ${icon('alert')}
              <div>
                <strong>Best to Avoid:</strong>
                <ul class="bullet-list" style="margin-top:5px;font-size:0.85rem;">
                  ${result.avoidDoing.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}
                </ul>
              </div>
            </div>`
          : ''
      }

      ${
        result.monitoringPlan?.length
          ? `<div class="report-section">
              <h4>What to Watch Over the Next 24–72 Hours</h4>
              <ul class="bullet-list">
                ${result.monitoringPlan.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
              </ul>
            </div>`
          : ''
      }

      ${
        result.vetBrief
          ? `<div class="report-section">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <h4 style="margin:0;">Ready-to-Send Vet Summary</h4>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" id="copy-wound-vet-brief">${icon('copy')} Copy</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="share-wound-vet-brief">${icon('share')} Share</button>
                  <button type="button" class="btn btn-primary btn-sm" id="text-wound-vet-btn">${icon('message')} Text Vet</button>
                </div>
              </div>
              <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:10px 12px;font-size:0.84rem;">
                ${escapeHtml(result.vetBrief)}
              </div>
            </div>`
          : ''
      }
    </div>
  `;
}

export function cleanupWoundView() {
  if (activeAbortController) {
    activeAbortController.abort(new Error('Left Symptom Checker.'));
    activeAbortController = null;
  }
  isAssessing = false;
}
