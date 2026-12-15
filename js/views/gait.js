import { icon } from '../icons.js';
import { analyzeGaitVideo } from '../services/gemini.js';
import {
  addGaitAnalysis,
  deleteGaitAnalysis,
  getActiveHorse,
  getAIStatus,
  getClinicalContextForHorse,
  getState,
} from '../services/storage.js';
import {
  copyTextResilient,
  escapeHtml,
  formatDate,
  formatDateTime,
  sanitizePhoneHref,
  shareOrCopyText,
} from '../utils/dates.js';
import { isSupportedVideoFile } from '../utils/video.js';

let activeHorseScopeId = null;
let currentVideoFile = null;
let currentVideoUrl = '';
let videoDuration = 0;
let trimStart = 0;
let trimEnd = 0;
let showRefLine = false;
let refLinePct = 36;
let leftTaps = [];
let rightTaps = [];
let currentContext = {
  gait: 'Trot — Straight line',
  surface: 'Firm level ground / track',
  notes: '',
};
let currentResult = null;
let currentResultLabel = '';
let isAnalyzing = false;
let analysisStage = '';
let activeAbortController = null;
let pendingOpenId = null;

export function setPendingGaitReport(id) {
  pendingOpenId = id;
}

function resetIfHorseChanged(horseId) {
  if (activeHorseScopeId && activeHorseScopeId !== horseId) {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    if (currentVideoUrl) {
      URL.revokeObjectURL(currentVideoUrl);
      currentVideoUrl = '';
    }
    currentVideoFile = null;
    videoDuration = 0;
    trimStart = 0;
    trimEnd = 0;
    leftTaps = [];
    rightTaps = [];
    currentResult = null;
    currentResultLabel = '';
    isAnalyzing = false;
    analysisStage = '';
  }
  activeHorseScopeId = horseId;
}

function computeRhythmSymmetry() {
  const all = [
    ...leftTaps.map((t) => ({ side: 'L', t })),
    ...rightTaps.map((t) => ({ side: 'R', t })),
  ].sort((a, b) => a.t - b.t);

  if (all.length < 4) return null;
  const lr = [];
  const rl = [];
  for (let i = 1; i < all.length; i++) {
    const dt = all[i].t - all[i - 1].t;
    if (dt <= 0.05 || dt > 3) continue;
    if (all[i - 1].side === 'L' && all[i].side === 'R') lr.push(dt);
    if (all[i - 1].side === 'R' && all[i].side === 'L') rl.push(dt);
  }
  if (!lr.length || !rl.length) return null;
  const avgLR = lr.reduce((a, b) => a + b, 0) / lr.length;
  const avgRL = rl.reduce((a, b) => a + b, 0) / rl.length;
  const ratio = Math.min(avgLR, avgRL) / Math.max(avgLR, avgRL);
  const symPct = Math.round(ratio * 100);
  return {
    symPct,
    avgLR: Number(avgLR.toFixed(2)),
    avgRL: Number(avgRL.toFixed(2)),
    summary: `Stance symmetry: ${symPct}% (L→R ${avgLR.toFixed(2)}s vs R→L ${avgRL.toFixed(2)}s across ${all.length} taps — 90–100% is even)`,
  };
}

export function renderGaitAnalyzer(container, app) {
  const horse = getActiveHorse();
  resetIfHorseChanged(horse.id);

  const state = getState();
  const aiStatus = getAIStatus();
  const clinical = getClinicalContextForHorse(horse.id);
  const history = state.gaitAnalyses.filter((g) => g.horseId === horse.id);

  if (pendingOpenId) {
    const found = history.find((h) => h.id === pendingOpenId);
    if (found) {
      currentResult = found.result;
      currentResultLabel = `Saved report • ${formatDateTime(found.createdAt)}`;
    }
    pendingOpenId = null;
  }

  const rhythm = computeRhythmSymmetry();

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Gait &amp; Lameness Video</h1>
        <p class="page-subtitle">Watch <strong>${escapeHtml(horse.name)}</strong> in slow-motion or run AI lameness screening on a short trot clip.</p>
      </div>
      <span class="badge ${aiStatus.configured && aiStatus.authorized ? 'badge-ok' : 'badge-neutral'}">
        ${icon('sparkles')} ${aiStatus.configured && aiStatus.authorized ? 'AI Video Screening Ready' : 'Slow-Mo Mode • Connect AI in Settings'}
      </span>
    </div>

    <div class="split-layout">
      <!-- Left Column: Video Player, Visual Assist & Context -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
            <h3 style="font-size:1.08rem;">1. Movement Clip &amp; Slow-Mo Tools</h3>
            ${
              currentVideoUrl
                ? `<button type="button" class="btn btn-ghost btn-sm" id="clear-video-btn">Change Video</button>`
                : ''
            }
          </div>

          ${
            currentVideoUrl
              ? `
                <div class="video-player-shell">
                  <div class="video-stage-wrap" id="video-stage-wrap">
                    <video id="gait-video-el" src="${currentVideoUrl}" controls playsinline></video>
                    <div class="ref-line-overlay ${showRefLine ? '' : 'hidden'}" id="ref-line-el" style="top:${refLinePct}%;" title="Drag up/down or use slider to align with horse's head or hindquarters">
                      <span class="ref-line-tag">↕ Drag Head / Hip Line</span>
                    </div>
                  </div>
                  <div class="video-controls-bar">
                    <div class="speed-group">
                      <span style="font-size:0.75rem;color:#9eb0a5;margin-right:4px;">Speed:</span>
                      ${[0.25, 0.5, 0.75, 1]
                        .map(
                          (sp) =>
                            `<button type="button" class="speed-btn ${sp === 1 ? 'active' : ''}" data-speed="${sp}">${sp}x</button>`
                        )
                        .join('')}
                    </div>
                    <div class="speed-group">
                      <button type="button" class="speed-btn" id="step-back-btn">-0.1s</button>
                      <button type="button" class="speed-btn" id="step-fwd-btn">+0.1s</button>
                    </div>
                  </div>
                </div>

                <!-- Trot Focus Window (directly feeds 6-FPS Gemini videoMetadata!) -->
                <div style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:11px 12px;margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <div style="font-size:0.8rem;color:var(--text-muted);">
                    <strong>Trot Window (best 8–12s clip):</strong>
                    <span id="trim-window-label">${trimStart.toFixed(1)}s – ${trimEnd.toFixed(1)}s</span>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm" id="set-trim-in">Set Start</button>
                    <button type="button" class="btn btn-secondary btn-sm" id="set-trim-out">Set End</button>
                  </div>
                </div>

                <!-- Optional Slow-Mo Visual Tools (collapsed by default to keep screen calm!) -->
                <details style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin-top:10px;">
                  <summary style="font-size:0.82rem;font-weight:700;cursor:pointer;color:var(--hunter);">
                    Optional Slow-Mo Visual Tools (Head Reference Line &amp; Stride Timing Tapper)
                  </summary>
                  <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                      <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;font-weight:700;cursor:pointer;">
                        <input type="checkbox" id="toggle-ref-line" ${showRefLine ? 'checked' : ''} />
                        <span>Head / Hindquarters Reference Line</span>
                      </label>
                      <input type="range" id="ref-line-slider" min="10" max="85" value="${refLinePct}" style="width:140px;accent-color:var(--hunter);" ${showRefLine ? '' : 'disabled'} />
                    </div>

                    <div style="padding-top:8px;border-top:1px dashed var(--border);">
                      <div style="font-size:0.79rem;font-weight:700;margin-bottom:6px;">
                        Stride Timing Tapper (timing symmetry only — cannot rule out mild head-nod lameness):
                      </div>
                      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                        <button type="button" class="btn btn-secondary btn-sm" id="tap-left-btn">Tap Left Strike (${leftTaps.length})</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="tap-right-btn">Tap Right Strike (${rightTaps.length})</button>
                        <button type="button" class="btn btn-ghost btn-sm ${leftTaps.length || rightTaps.length ? '' : 'hidden'}" id="reset-taps-btn">Reset</button>
                      </div>
                      <div id="rhythm-readout" style="margin-top:6px;font-size:0.8rem;font-weight:600;color:${rhythm ? (rhythm.symPct >= 90 ? 'var(--ok)' : 'var(--warn)') : 'var(--text-muted)'};">
                        ${rhythm ? escapeHtml(rhythm.summary) : 'Play at 0.5x and tap at least 4 alternating Left/Right front hoof strikes.'}
                      </div>
                    </div>
                  </div>
                </details>

                <div style="font-size:0.79rem;color:var(--text-muted);margin-top:8px;">
                  Loaded locally: <strong>${escapeHtml(currentVideoFile?.name || 'Clip')}</strong> (${((currentVideoFile?.size || 0) / (1024 * 1024)).toFixed(1)} MB)${aiStatus.configured ? ' — uploads only when you click Screen Video.' : ' — stays private on your device.'}
                </div>
              `
              : `
                <label class="dropzone" id="video-dropzone" for="gait-video-input">
                  <input type="file" id="gait-video-input" accept="video/*,.mov,.mp4,.webm" class="hidden" />
                  <div class="dropzone-icon">${icon('video')}</div>
                  <div style="font-weight:700;">Tap or drop a walk / trot video</div>
                  <div style="font-size:0.82rem;color:var(--text-muted);max-width:360px;">
                    MP4, MOV, or WebM (8–15 seconds is ideal). Works offline for slow-mo inspection, draggable head-nod reference line, and stride rhythm timing!
                  </div>
                </label>
              `
          }
        </div>

        <div class="card">
          <h3 style="font-size:1.08rem;margin-bottom:6px;">2. Movement Context</h3>
          ${
            clinical.farrierRec
              ? `<p style="font-size:0.79rem;color:var(--hunter);margin-bottom:12px;">
                  Auto-included context: Last hoof care was <strong>${escapeHtml(clinical.farrierRec.title)}</strong> on ${formatDate(clinical.farrierRec.date)} (${clinical.farrierDaysAgo}d ago).
                </p>`
              : ''
          }
          <div class="form-grid">
            <div class="field">
              <label for="gait-type-select">Gait &amp; Camera Angle</label>
              <select id="gait-type-select" class="select">
                ${[
                  'Trot — Straight line',
                  'Trot — Lunging left circle (on a long line)',
                  'Trot — Lunging right circle (on a long line)',
                  'Trot — Side profile',
                  'Walk — Straight line',
                  'Canter / Under saddle',
                ]
                  .map(
                    (opt) =>
                      `<option value="${escapeHtml(opt)}" ${currentContext.gait === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="field">
              <label for="gait-surface-select">Ground Surface</label>
              <select id="gait-surface-select" class="select">
                ${[
                  'Firm level ground / track',
                  'Arena sand / soft footing',
                  'Grass paddock',
                  'Tarmac / concrete',
                ]
                  .map(
                    (opt) =>
                      `<option value="${escapeHtml(opt)}" ${currentContext.surface === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="field full">
              <label for="gait-notes-input">What did you notice? (Optional)</label>
              <textarea id="gait-notes-input" class="textarea" placeholder="e.g., Seemed slightly short on the right front after paddock time (turnout), or checking baseline soundness...">${escapeHtml(currentContext.notes)}</textarea>
            </div>
          </div>

          <div style="margin-top:16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="save-manual-gait-btn">${icon('check')} Save Slow-Mo Log</button>
            ${
              aiStatus.configured && aiStatus.authorized
                ? `
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    ${isAnalyzing ? `<button type="button" class="btn btn-danger-soft" id="cancel-gait-ai-btn">Cancel</button>` : ''}
                    <button type="button" class="btn btn-primary" id="run-gait-ai-btn" ${isAnalyzing ? 'disabled' : ''}>
                      ${
                        isAnalyzing
                          ? `<span class="spinner"></span> ${escapeHtml(analysisStage || 'Analyzing...')}`
                          : `${icon('sparkles')} Screen Video with Gemini AI`
                      }
                    </button>
                  </div>
                `
                : `<button type="button" class="btn btn-primary btn-sm" id="gait-open-settings">${icon('sparkles')} Connect Gemini AI for Video Screening</button>`
            }
          </div>
        </div>

        <details class="card" style="background:var(--surface-warm);padding:14px 18px;">
          <summary style="font-weight:700;cursor:pointer;font-size:0.93rem;">How to Film &amp; Spot a Limp (Tips)</summary>
          <ul class="bullet-list" style="color:var(--text-muted);font-size:0.84rem;margin-top:10px;">
            <li><strong>Head nod ("down on sound"):</strong> The horse drops its head when the healthy front foot lands and lifts it on the sore foot. A <strong>hip hike</strong> is uneven hindquarters motion.</li>
            <li>Film a <strong>steady trot</strong> on firm, flat ground with a loose lead rope—straight away and straight back toward the camera for 8–12 seconds.</li>
            <li>Video screening assists your eye—always check hoof heat/digital pulses and call a vet if unsure.</li>
          </ul>
        </details>
      </div>

      <!-- Right Column: Screening Report & History -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div id="gait-result-anchor">
          ${
            currentResult
              ? renderGaitResultCard(currentResult, currentResultLabel, horse)
              : `<div class="card" style="text-align:center;padding:38px 22px;">
                  <div class="dropzone-icon" style="margin:0 auto 12px;">${icon('video')}</div>
                  <h3 style="font-size:1.15rem;margin-bottom:6px;">AI-Assisted Movement Observations</h3>
                  <p style="color:var(--text-muted);font-size:0.88rem;max-width:400px;margin:0 auto 14px;">
                    Upload a walk or trot clip for 0.25x slow-motion playback and optional visual tools — or connect Gemini AI for movement asymmetry observations.
                  </p>
                  <div style="text-align:left;background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:12px;font-size:0.8rem;color:var(--text-muted);">
                    <strong style="color:var(--text);display:block;margin-bottom:4px;">Good to know:</strong>
                    Phone videos depend on angle, ground, and lighting, so EquiCare reports plain-English movement observations (never a veterinary lameness diagnosis or grade).
                  </div>
                </div>`
          }
        </div>

        <div class="card">
          <h3 style="font-size:1.05rem;margin-bottom:12px;">Saved Movement History (${history.length})</h3>
          ${
            history.length
              ? `<div class="record-list">
                  ${history
                    .map((item) => {
                      const lvl = item.result.observationLevel || (item.result.mode === 'gemini' ? 'subtle' : 'manual');
                      const badgeCls =
                        lvl === 'clear'
                          ? 'badge-danger'
                          : lvl === 'subtle'
                          ? 'badge-warn'
                          : lvl === 'even'
                          ? 'badge-ok'
                          : 'badge-neutral';
                      const badgeText =
                        lvl === 'even'
                          ? 'No clear unevenness'
                          : lvl === 'subtle'
                          ? 'Worth watching'
                          : lvl === 'clear'
                          ? 'Vet check advised'
                          : lvl === 'unclear'
                          ? 'Clip unclear'
                          : 'Slow-Mo Log';
                      return `
                        <div class="record-row" style="padding:12px;">
                          <div style="min-width:0;flex:1;cursor:pointer;" data-load-gait="${escapeHtml(item.id)}">
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                              <span class="record-title" style="font-size:0.9rem;">${escapeHtml(item.result.summaryTitle)}</span>
                              <span class="badge ${badgeCls}">${escapeHtml(badgeText)}</span>
                            </div>
                            <div class="record-meta">${formatDateTime(item.createdAt)} • ${escapeHtml(item.context.gait)}</div>
                          </div>
                          <button type="button" class="icon-btn" data-del-gait="${escapeHtml(item.id)}" title="Delete report">
                            ${icon('trash')}
                          </button>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
              : `<p style="font-size:0.87rem;color:var(--text-muted);">Saved movement observations and slow-motion logs for ${escapeHtml(horse.name)} appear here so you can compare over time.</p>`
          }
        </div>
      </div>
    </div>
  `;

  // File upload + drag/drop validation
  const fileInput = container.querySelector('#gait-video-input');
  const dropzone = container.querySelector('#video-dropzone');

  const handleVideoSelected = (file) => {
    if (!file) return;
    if (!isSupportedVideoFile(file)) {
      app.toast('Please upload a valid video file (MP4, MOV, or WebM).');
      return;
    }
    if (file.size > 115 * 1024 * 1024) {
      app.toast('Clip is over 115 MB — please trim to 8–15 seconds for reliable upload.');
    }
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
      isAnalyzing = false;
    }
    if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
    currentVideoFile = file;
    currentVideoUrl = URL.createObjectURL(file);
    videoDuration = 0;
    trimStart = 0;
    trimEnd = 0;
    leftTaps = [];
    rightTaps = [];
    currentResult = null;
    currentResultLabel = '';
    renderGaitAnalyzer(container, app);
  };

  fileInput?.addEventListener('change', (e) => handleVideoSelected(e.target.files?.[0]));
  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    handleVideoSelected(e.dataTransfer?.files?.[0]);
  });

  // Video player + IN-PLACE controls (zero video destruction!)
  const videoEl = container.querySelector('#gait-video-el');
  const refLineEl = container.querySelector('#ref-line-el');
  const refSlider = container.querySelector('#ref-line-slider');
  const stageWrap = container.querySelector('#video-stage-wrap');

  if (videoEl) {
    videoEl.addEventListener('error', () => {
      app.toast('This video codec (such as iPhone HEVC) could not play in your browser. Try sharing as MP4 (H.264).', true);
    });
    videoEl.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
        videoDuration = videoEl.duration;
        if (trimEnd === 0 || trimEnd > videoDuration) {
          trimStart = 0;
          trimEnd = Math.min(videoDuration, 10);
          const lbl = container.querySelector('#trim-window-label');
          if (lbl) lbl.textContent = `${trimStart.toFixed(1)}s – ${trimEnd.toFixed(1)}s`;
        }
      }
    });
  }

  // Direct pointer dragging on the reference line!
  if (refLineEl && stageWrap) {
    let dragging = false;
    const updateLineFromClientY = (clientY) => {
      const rect = stageWrap.getBoundingClientRect();
      if (!rect.height) return;
      const pct = Math.max(10, Math.min(85, Math.round(((clientY - rect.top) / rect.height) * 100)));
      refLinePct = pct;
      refLineEl.style.top = `${pct}%`;
      if (refSlider) refSlider.value = String(pct);
    };
    refLineEl.addEventListener('pointerdown', (e) => {
      dragging = true;
      refLineEl.setPointerCapture?.(e.pointerId);
      updateLineFromClientY(e.clientY);
    });
    refLineEl.addEventListener('pointermove', (e) => {
      if (dragging) updateLineFromClientY(e.clientY);
    });
    const endDrag = () => {
      dragging = false;
    };
    refLineEl.addEventListener('pointerup', endDrag);
    refLineEl.addEventListener('pointercancel', endDrag);
  }

  container.querySelectorAll('[data-speed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!videoEl) return;
      videoEl.playbackRate = Number(btn.dataset.speed);
      container.querySelectorAll('[data-speed]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  container.querySelector('#step-back-btn')?.addEventListener('click', () => {
    if (!videoEl) return;
    videoEl.pause();
    videoEl.currentTime = Math.max(0, (videoEl.currentTime || 0) - 0.1);
  });

  container.querySelector('#step-fwd-btn')?.addEventListener('click', () => {
    if (!videoEl) return;
    videoEl.pause();
    const maxDur = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : (videoEl.currentTime || 0) + 0.1;
    videoEl.currentTime = Math.min(maxDur, (videoEl.currentTime || 0) + 0.1);
  });

  // Toggle reference line IN-PLACE (keeps video playing!)
  container.querySelector('#toggle-ref-line')?.addEventListener('change', (e) => {
    showRefLine = e.target.checked;
    refLineEl?.classList.toggle('hidden', !showRefLine);
    if (refSlider) refSlider.disabled = !showRefLine;
  });

  refSlider?.addEventListener('input', (e) => {
    refLinePct = Number(e.target.value);
    if (refLineEl) refLineEl.style.top = `${refLinePct}%`;
  });

  container.querySelector('#set-trim-in')?.addEventListener('click', () => {
    if (!videoEl) return;
    trimStart = Number((videoEl.currentTime || 0).toFixed(1));
    if (trimEnd <= trimStart) trimEnd = Number(Math.min(videoDuration || trimStart + 8, trimStart + 8).toFixed(1));
    const lbl = container.querySelector('#trim-window-label');
    if (lbl) lbl.textContent = `${trimStart.toFixed(1)}s – ${trimEnd.toFixed(1)}s`;
  });

  container.querySelector('#set-trim-out')?.addEventListener('click', () => {
    if (!videoEl) return;
    const t = Number((videoEl.currentTime || 0).toFixed(1));
    if (t > trimStart) {
      trimEnd = t;
      const lbl = container.querySelector('#trim-window-label');
      if (lbl) lbl.textContent = `${trimStart.toFixed(1)}s – ${trimEnd.toFixed(1)}s`;
    } else {
      app.toast('End time must be after Start time.');
    }
  });

  // Stride tapper updates IN-PLACE so video keeps playing continuously!
  const syncTapUI = () => {
    const lBtn = container.querySelector('#tap-left-btn');
    const rBtn = container.querySelector('#tap-right-btn');
    const resetBtn = container.querySelector('#reset-taps-btn');
    const readout = container.querySelector('#rhythm-readout');
    if (lBtn) lBtn.textContent = `Tap Left Strike (${leftTaps.length})`;
    if (rBtn) rBtn.textContent = `Tap Right Strike (${rightTaps.length})`;
    if (resetBtn) resetBtn.classList.toggle('hidden', leftTaps.length === 0 && rightTaps.length === 0);
    const r = computeRhythmSymmetry();
    if (readout) {
      readout.textContent = r
        ? r.summary
        : 'Tap at least 4 alternating Left/Right strikes to estimate symmetry (90–100% = even rhythm).';
      readout.style.color = r ? (r.symPct >= 90 ? 'var(--ok)' : 'var(--warn)') : 'var(--text-muted)';
    }
  };

  const recordTap = (side) => {
    const t = videoEl ? videoEl.currentTime : performance.now() / 1000;
    const lastT = Math.max(leftTaps[leftTaps.length - 1] ?? -1, rightTaps[rightTaps.length - 1] ?? -1);
    if (videoEl && lastT >= 0 && t < lastT - 0.5) {
      // Video looped or rewound — start fresh tap sequence automatically
      leftTaps = [];
      rightTaps = [];
    }
    if (side === 'L') leftTaps.push(t);
    else rightTaps.push(t);
    syncTapUI();
  };

  container.querySelector('#tap-left-btn')?.addEventListener('click', () => recordTap('L'));
  container.querySelector('#tap-right-btn')?.addEventListener('click', () => recordTap('R'));

  container.querySelector('#reset-taps-btn')?.addEventListener('click', () => {
    leftTaps = [];
    rightTaps = [];
    syncTapUI();
  });

  container.querySelector('#clear-video-btn')?.addEventListener('click', () => {
    if (activeAbortController) {
      activeAbortController.abort(new Error('Video changed.'));
      activeAbortController = null;
      isAnalyzing = false;
    }
    if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
    currentVideoFile = null;
    currentVideoUrl = '';
    leftTaps = [];
    rightTaps = [];
    currentResult = null;
    currentResultLabel = '';
    renderGaitAnalyzer(container, app);
  });

  container.querySelector('#gait-type-select')?.addEventListener('change', (e) => {
    currentContext.gait = e.target.value;
  });
  container.querySelector('#gait-surface-select')?.addEventListener('change', (e) => {
    currentContext.surface = e.target.value;
  });
  container.querySelector('#gait-notes-input')?.addEventListener('input', (e) => {
    currentContext.notes = e.target.value;
  });

  container.querySelector('#gait-open-settings')?.addEventListener('click', () => app.openSettingsModal());

  // Save honest offline slow-mo log (aaepGrade: null — NEVER stamps Grade 0/5 Sound!)
  container.querySelector('#save-manual-gait-btn')?.addEventListener('click', () => {
    const r = computeRhythmSymmetry();
    if (!currentVideoFile && !currentContext.notes.trim() && !r) {
      app.toast('Upload a video, measure stride rhythm, or type an observation first.');
      return;
    }
    const manualResult = {
      mode: 'manual',
      summaryTitle: 'Owner Slow-Motion Observation Log',
      observationLevel: 'manual',
      observationLabel: 'Owner slow-motion log',
      aaepGrade: null,
      aaepLabel: '',
      confidence: 'Owner Check',
      suspectedLimb: 'See owner notes',
      urgency: 'routine',
      urgencyLabel: 'Manual Barn Log',
      observations: [
        currentContext.notes.trim() || 'Recorded slow-motion movement review.',
        ...(r ? [r.summary] : []),
      ],
      possibleCauses: [],
      nextSteps: [
        'Compare hoof warmth and digital pulses left vs. right if anything looks uneven.',
        'Add a Gemini API key in Settings & Backup if you want AI video screening on future clips.',
      ],
      filmingFeedback: '',
      vetNote: `${horse.name} movement check (${currentContext.gait} on ${currentContext.surface}). ${currentContext.notes.trim() || 'Routine check.'}${r ? ` ${r.summary}.` : ''}`,
      safetyOverrideReason: '',
    };
    currentResult = manualResult;
    currentResultLabel = 'Saved slow-motion log';
    const saved = addGaitAnalysis({
      horseId: horse.id,
      fileName: currentVideoFile?.name || 'Manual check',
      context: { ...currentContext, rhythmSymmetry: r },
      result: manualResult,
    });
    if (saved?.result) {
      currentResult = saved.result;
      renderGaitAnalyzer(container, app);
    }
    app.toast('Slow-motion observation saved!');
  });

  // Do NOT null activeAbortController before abort() — let finally cleanly unlock UI!
  container.querySelector('#cancel-gait-ai-btn')?.addEventListener('click', () => {
    if (activeAbortController) {
      activeAbortController.abort(new Error('Analysis cancelled.'));
    }
  });

  // Run Live Gemini Video Screening
  container.querySelector('#run-gait-ai-btn')?.addEventListener('click', async () => {
    if (!currentVideoFile) {
      app.toast('Please upload a walk or trot video first.');
      return;
    }
    if (currentVideoFile.size > 118 * 1024 * 1024) {
      app.toast('Video exceeds 118 MB limit. Please trim to an 8–15 second clip.');
      return;
    }
    const clipFile = currentVideoFile;
    const clipName = clipFile.name || 'gait-clip.mp4';
    const requestHorseId = horse.id;
    const myController = new AbortController();
    activeAbortController = myController;
    isAnalyzing = true;
    analysisStage = 'Uploading full-motion video...';
    const snapshotContext = { ...currentContext };
    const snapshotClipName = clipName;
    renderGaitAnalyzer(container, app);

    try {
      const r = computeRhythmSymmetry();
      const result = await analyzeGaitVideo({
        videoFile: clipFile,
        trimWindow: trimEnd > trimStart ? { start: trimStart, end: trimEnd } : null,
        context: { ...snapshotContext, rhythmSymmetry: r },
        horseId: requestHorseId,
        signal: myController.signal,
        onStage: (msg) => {
          if (activeAbortController !== myController) return;
          analysisStage = msg;
          if (app.getCurrentView() === 'gait' && getActiveHorse()?.id === requestHorseId) {
            const btn = container.querySelector('#run-gait-ai-btn');
            if (btn) btn.innerHTML = `<span class="spinner"></span> ${escapeHtml(msg)}`;
          }
        },
      });

      if (myController.signal.aborted || activeAbortController !== myController) {
        return;
      }

      const saved = addGaitAnalysis({
        horseId: requestHorseId,
        fileName: snapshotClipName,
        context: { ...snapshotContext, rhythmSymmetry: r },
        result,
      });

      if (activeAbortController === myController && getActiveHorse()?.id === requestHorseId) {
        currentResult = saved?.result || result;
        currentResultLabel = 'Just analyzed with Gemini AI';
      }
      app.toast('Gait video screening completed and saved!');
    } catch (err) {
      if (activeAbortController === myController) {
        app.toast(err.message || 'Gait analysis failed.', true);
      }
    } finally {
      if (activeAbortController === myController) {
        isAnalyzing = false;
        analysisStage = '';
        activeAbortController = null;
        if (app.getCurrentView() === 'gait') {
          renderGaitAnalyzer(container, app);
        }
      }
    }
  });

  container.querySelector('#copy-gait-vet-note')?.addEventListener('click', () => {
    if (currentResult?.vetNote) copyTextResilient(currentResult.vetNote, app, 'Copy Gait Note for Vet');
  });
  container.querySelector('#share-gait-vet-note')?.addEventListener('click', () => {
    if (currentResult?.vetNote) shareOrCopyText(currentResult.vetNote, `${horse.name} Gait Check`, app);
  });
  container.querySelector('#text-gait-vet-btn')?.addEventListener('click', () => {
    if (currentResult?.vetNote) {
      app.openTextVetModal({
        phone: horse.vetPhone,
        vetName: horse.vetName,
        message: currentResult.vetNote,
      });
    }
  });

  container.querySelectorAll('[data-load-gait]').forEach((el) => {
    el.addEventListener('click', () => {
      const item = history.find((h) => h.id === el.dataset.loadGait);
      if (item) {
        currentResult = item.result;
        currentResultLabel = `Saved report • ${formatDateTime(item.createdAt)}`;
        renderGaitAnalyzer(container, app);
        container.querySelector('#gait-result-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  container.querySelectorAll('[data-del-gait]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this saved gait report? This can’t be undone.')) return;
      const id = btn.dataset.delGait;
      const item = history.find((h) => h.id === id);
      if (item && currentResult === item.result) {
        currentResult = null;
        currentResultLabel = '';
      }
      deleteGaitAnalysis(id);
      app.toast('Saved gait report removed.');
    });
  });
}

function renderGaitResultCard(result, subtitleLabel, horse) {
  const isAI = result.mode === 'gemini';
  const lvl = result.observationLevel || (isAI ? 'subtle' : 'manual');
  const obsBadge =
    lvl === 'clear' ? 'badge-danger' : lvl === 'subtle' ? 'badge-warn' : lvl === 'even' ? 'badge-ok' : 'badge-neutral';
  const urgencyBadge =
    result.urgency === 'urgent'
      ? 'badge-danger'
      : result.urgency === 'vet-soon'
      ? 'badge-warn'
      : 'badge-ok';

  return `
    <div class="card">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <span class="badge ${urgencyBadge}">${escapeHtml(result.urgencyLabel || 'Observation Ready')}</span>
        <span class="badge badge-neutral">${isAI ? 'AI Movement Observation' : 'Owner Slow-Mo Log'}</span>
        ${subtitleLabel ? `<span style="font-size:0.76rem;color:var(--text-light);">${escapeHtml(subtitleLabel)}</span>` : ''}
      </div>
      <h3 style="font-size:1.22rem;">${escapeHtml(result.summaryTitle)}</h3>

      ${
        result.safetyOverrideReason
          ? `<div class="callout callout-danger" style="margin-top:12px;font-size:0.84rem;">
              ${icon('alert')}
              <div><strong>Important Note:</strong> ${escapeHtml(result.safetyOverrideReason)}</div>
            </div>`
          : ''
      }

      ${
        isAI
          ? `<div style="margin-top:12px;background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:12px;">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <span class="badge ${obsBadge}">${escapeHtml(result.observationLabel || 'Movement Observation')}</span>
                <span style="font-size:0.8rem;color:var(--text-muted);">Area noticed: <strong style="color:var(--text);">${escapeHtml(result.suspectedLimb || 'Unclear from angle')}</strong></span>
              </div>
              <p style="font-size:0.76rem;color:var(--text-light);margin-top:8px;">
                AI-assisted video observation only — not a veterinary lameness diagnosis or clinical grade. Camera angle, surface, and speed all affect what video shows.
              </p>
            </div>`
          : ''
      }

      ${
        result.observations?.length
          ? `<div class="report-section">
              <h4>Movement Observations</h4>
              <ul class="bullet-list">${result.observations.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>
            </div>`
          : ''
      }

      ${
        result.possibleCauses?.length
          ? `<div class="report-section">
              <h4>Common Considerations to Check</h4>
              <ul class="bullet-list">${result.possibleCauses.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
            </div>`
          : ''
      }

      ${
        result.nextSteps?.length
          ? `<div class="report-section">
              <h4>Recommended Next Steps</h4>
              <ul class="bullet-list">${result.nextSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
            </div>`
          : ''
      }

      ${
        result.filmingFeedback
          ? `<div class="callout callout-info" style="margin-top:14px;font-size:0.83rem;">
              ${icon('video')}
              <div>${escapeHtml(result.filmingFeedback)}</div>
            </div>`
          : ''
      }

      ${
        result.vetNote
          ? `<div class="report-section">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <h4 style="margin:0;">Vet Call / Text Summary</h4>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" id="copy-gait-vet-note">${icon('copy')} Copy</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="share-gait-vet-note">${icon('share')} Share</button>
                  <button type="button" class="btn btn-primary btn-sm" id="text-gait-vet-btn">${icon('message')} Text Vet</button>
                </div>
              </div>
              <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:10px 12px;font-size:0.85rem;">
                ${escapeHtml(result.vetNote)}
              </div>
            </div>`
          : ''
      }
    </div>
  `;
}

export function cleanupGaitView() {
  if (activeAbortController) {
    activeAbortController.abort(new Error('Left Gait view.'));
    activeAbortController = null;
  }
  isAnalyzing = false;
  analysisStage = '';
  if (currentVideoUrl) {
    URL.revokeObjectURL(currentVideoUrl);
    currentVideoUrl = '';
    currentVideoFile = null;
  }
}
