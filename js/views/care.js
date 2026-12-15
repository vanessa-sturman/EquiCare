import { CARE_CATEGORIES, CORE_CARE_CATEGORIES, getCategoryMeta } from '../data/seedData.js';
import { icon } from '../icons.js';
import {
  deleteCareRecord,
  deleteHealthCheckin,
  getActiveHorse,
  getActiveSchedulesForCategory,
  getAllActiveScheduledRecords,
  getHorseCareRecords,
  getHorseCheckins,
  getHorseHealthTrends,
  getMostUrgentRecordForCategory,
  getState,
} from '../services/storage.js';
import {
  addDaysISO,
  copyTextResilient,
  escapeHtml,
  formatDate,
  formatIntervalHuman,
  getDueStatus,
  isoToLocalDate,
  sanitizeCost,
  todayISO,
} from '../utils/dates.js';

let activeFilter = 'all';
let activeCareTab = 'schedule'; // 'schedule' | 'timeline'

export function setCareTab(tab) {
  activeCareTab = tab === 'timeline' ? 'timeline' : 'schedule';
}

export function setCareFilter(catId) {
  activeFilter = catId && (catId === 'all' || CARE_CATEGORIES.some((c) => c.id === catId)) ? catId : 'all';
}

export function getCareTab() {
  return activeCareTab;
}

const CHECKIN_LABELS = [
  ['appetite', 'Appetite'],
  ['drinking', 'Water'],
  ['manure', 'Manure'],
  ['legsLumps', 'Legs/Skin'],
  ['movement', 'Movement'],
];

export function renderCareTracker(container, app) {
  const horse = getActiveHorse();
  const state = getState();
  const allRecords = getHorseCareRecords(horse.id);
  const checkins = getHorseCheckins(horse.id);
  const trends = getHorseHealthTrends(horse.id);
  const wounds = state.woundAssessments.filter((w) => w.horseId === horse.id);
  const gaits = state.gaitAnalyses.filter((g) => g.horseId === horse.id);

  const validFilter =
    activeFilter === 'all' || CARE_CATEGORIES.some((c) => c.id === activeFilter) ? activeFilter : 'all';
  activeFilter = validFilter;

  const filtered = activeFilter === 'all' ? allRecords : allRecords.filter((r) => r.category === activeFilter);
  const activeScheduleIds = new Set(getAllActiveScheduledRecords(horse.id).map((r) => r.id));

  // Build unified chronological health timeline
  const timelineEvents = [
    ...allRecords.map((rec) => ({
      kind: 'care',
      id: rec.id,
      sortKey: `${rec.date || ''}T12:00:00`,
      dateLabel: formatDate(rec.date),
      iconName: getCategoryMeta(rec.category).icon,
      title: rec.title,
      badge: getCategoryMeta(rec.category).shortLabel,
      badgeClass: 'badge-neutral',
      meta: [rec.provider, sanitizeCost(rec.cost) ? `$${sanitizeCost(rec.cost)}` : ''].filter(Boolean).join(' • '),
      notes: rec.notes || '',
      raw: rec,
    })),
    ...checkins.map((c) => {
      const statusText = (v) => (v === 'off' ? 'Concern' : v === 'watch' ? 'Watch' : 'Normal');
      const flags = CHECKIN_LABELS.filter(([k]) => c[k] !== 'normal').map(([k, lbl]) => `${lbl}: ${statusText(c[k])}`);
      const hasOff = CHECKIN_LABELS.some(([k]) => c[k] === 'off');
      const parts = [];
      if (c.weightKg) parts.push(`${c.weightKg} kg`);
      if (c.bcs) parts.push(`BCS ${c.bcs}/9`);
      if (flags.length) parts.push(`Flagged: ${flags.join(', ')}`);
      else parts.push('All 5 checks normal');
      return {
        kind: 'checkin',
        id: c.id,
        sortKey: `${c.date || todayISO()}T12:30:00`,
        dateLabel: formatDate(c.date),
        iconName: 'heart',
        title: 'Weekly Health Check-In',
        badge: hasOff ? 'Concern Flagged' : flags.length ? 'Watch' : 'All Normal',
        badgeClass: hasOff ? 'badge-danger' : flags.length ? 'badge-warn' : 'badge-ok',
        meta: parts.join(' • '),
        notes: c.notes || '',
        raw: c,
      };
    }),
    ...wounds.map((w) => {
      const localDay = isoToLocalDate(w.createdAt) || todayISO();
      return {
        kind: 'wound',
        id: w.id,
        sortKey: `${localDay}T12:20:00`,
        dateLabel: formatDate(localDay),
        iconName: 'stethoscope',
        title: w.result.headline,
        badge: w.intake.location || 'Symptom Check',
        badgeClass: w.result.urgency === 'emergency' ? 'badge-danger' : w.result.urgency === 'vet-soon' ? 'badge-warn' : 'badge-ok',
        meta: w.result.urgencyLabel || 'Symptom Check',
        notes: w.intake.description || '',
        raw: w,
      };
    }),
    ...gaits.map((g) => {
      const localDay = isoToLocalDate(g.createdAt) || todayISO();
      return {
        kind: 'gait',
        id: g.id,
        sortKey: `${localDay}T12:10:00`,
        dateLabel: formatDate(localDay),
        iconName: 'video',
        title: g.result.summaryTitle,
        badge: g.result.observationLabel || 'Movement Log',
        badgeClass:
          g.result.observationLevel === 'clear'
            ? 'badge-danger'
            : g.result.observationLevel === 'subtle'
            ? 'badge-warn'
            : 'badge-neutral',
        meta: g.context.gait || 'Movement Check',
        notes: g.context.notes || '',
        raw: g,
      };
    }),
  ].sort((a, b) => (b.sortKey || '').localeCompare(a.sortKey || ''));

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Care &amp; Health History</h1>
        <p class="page-subtitle">Keep vaccinations, teeth, worming, hooves, and weekly health notes on track for <strong>${escapeHtml(horse.name)}</strong>.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn btn-ghost btn-sm" id="copy-vet-summary-btn" title="Copy summary for vet">
          ${icon('copy')} Copy Summary
        </button>
        <button type="button" class="btn btn-secondary btn-sm" id="print-health-report-btn">
          ${icon('download')} Print / PDF
        </button>
      </div>
    </div>

    <!-- Clean 2-Tab Switcher: Care Schedule vs Unified Health Timeline -->
    <div class="pill-bar" style="margin-bottom:18px;">
      <button type="button" class="pill-btn ${activeCareTab === 'schedule' ? 'active' : ''}" data-care-tab="schedule">
        Care Schedule (${allRecords.length})
      </button>
      <button type="button" class="pill-btn ${activeCareTab === 'timeline' ? 'active' : ''}" data-care-tab="timeline">
        Full Health Timeline (${timelineEvents.length})
      </button>
    </div>

    ${
      activeCareTab === 'schedule'
        ? `
        <!-- 4 Core Schedule Summary Cards -->
        <div class="grid-4" style="margin-bottom:14px;">
          ${CORE_CARE_CATEGORIES.map((cat) => {
            const schedules = getActiveSchedulesForCategory(cat.id, horse.id);
            const urgent = schedules[0] || null;
            const status = getDueStatus(urgent?.nextDueDate);
            return `
              <div class="pillar-card">
                <div class="pillar-top">
                  <div class="pillar-icon" style="width:32px;height:32px;flex-shrink:0;">${icon(cat.icon)}</div>
                  <span class="badge ${status.badgeClass}">${escapeHtml(status.label)}</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px;">
                  <span style="font-weight:700;font-size:0.94rem;">${escapeHtml(cat.shortLabel)}</span>
                  <button
                    type="button"
                    class="info-q-btn"
                    data-care-info="${escapeHtml(cat.id)}"
                    title="About ${escapeHtml(cat.label)}"
                    aria-label="Learn about ${escapeHtml(cat.label)}"
                  >${icon('info')}</button>
                </div>
                <div class="pillar-dates">
                  <span>Last done: <strong>${urgent ? formatDate(urgent.date) : 'Not logged'}</strong></span>
                  <span>Next due: <strong>${urgent?.nextDueDate ? formatDate(urgent.nextDueDate) : formatIntervalHuman(cat.defaultIntervalDays)}</strong></span>
                  ${schedules.length > 1 ? `<span style="color:var(--hunter);font-weight:600;">Tracking ${schedules.length} active schedules</span>` : ''}
                </div>
                <div class="pillar-footer">
                  <span style="font-size:0.75rem;color:var(--text-light);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                    ${urgent ? escapeHtml(urgent.title) : formatIntervalHuman(cat.defaultIntervalDays)}
                  </span>
                  <button type="button" class="btn btn-secondary btn-sm" data-log-cat="${escapeHtml(cat.id)}">
                    Log
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Saddle & Tack Fitting + Vet & Vitals Companion Strip -->
        ${(() => {
          const saddleMeta = getCategoryMeta('saddle');
          const saddleSchedules = getActiveSchedulesForCategory('saddle', horse.id);
          const saddleUrgent = saddleSchedules[0] || null;
          const saddleStatus = getDueStatus(saddleUrgent?.nextDueDate);

          const vetMeta = getCategoryMeta('vet');
          const vetRecords = allRecords.filter((r) => r.category === 'vet');
          const latestVet = vetRecords[0] || null;
          return `
            <div class="grid-2" style="margin-bottom:20px;gap:14px;">
              <div class="card" style="padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
                  <div class="pillar-icon" style="width:36px;height:36px;flex-shrink:0;">${icon('saddle')}</div>
                  <div style="min-width:0;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <span style="font-weight:700;font-size:0.93rem;">Saddle &amp; Tack Fitting</span>
                      <button
                        type="button"
                        class="info-q-btn"
                        data-care-info="saddle"
                        title="About Saddle & Tack Fitting"
                        aria-label="Learn about Saddle and Tack Fitting"
                      >${icon('info')}</button>
                      <span class="badge ${saddleStatus.badgeClass}">${escapeHtml(saddleStatus.label)}</span>
                    </div>
                    <div style="font-size:0.8rem;color:var(--text-muted);margin-top:2px;">
                      ${
                        saddleUrgent
                          ? `Last: <strong>${formatDate(saddleUrgent.date)}</strong>${saddleUrgent.nextDueDate ? ` · Due: <strong>${formatDate(saddleUrgent.nextDueDate)}</strong>` : ''}`
                          : `Recommended every 6 months as ${escapeHtml(horse.name)}’s topline changes.`
                      }
                    </div>
                  </div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-log-cat="${escapeHtml(saddleMeta.id)}">
                  ${icon('plus')} Log Tack Fit
                </button>
              </div>

              <div class="card" style="padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
                  <div class="pillar-icon" style="width:36px;height:36px;flex-shrink:0;">${icon('stethoscope')}</div>
                  <div style="min-width:0;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <span style="font-weight:700;font-size:0.93rem;">Vet &amp; Vitals</span>
                      <button
                        type="button"
                        class="info-q-btn"
                        data-care-info="vet"
                        title="Normal resting Temp / Pulse / Breathing & Vet checks"
                        aria-label="Learn about Vet and Vitals"
                      >${icon('info')}</button>
                    </div>
                    <div style="font-size:0.8rem;color:var(--text-muted);margin-top:2px;">
                      ${
                        latestVet
                          ? `Last: <strong>${formatDate(latestVet.date)}</strong> — ${escapeHtml(latestVet.title)}`
                          : `Log resting Temp / Pulse / Breathing, vet visits, bloods, or bodywork.`
                      }
                    </div>
                  </div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-log-cat="${escapeHtml(vetMeta.id)}">
                  ${icon('plus')} Log Vet / Vitals
                </button>
              </div>
            </div>
          `;
        })()}

        <!-- Category Filter Pills -->
        <div class="pill-bar">
          <button type="button" class="pill-btn ${activeFilter === 'all' ? 'active' : ''}" data-filter="all">
            All (${allRecords.length})
          </button>
          ${CARE_CATEGORIES.map((cat) => {
            const count = allRecords.filter((r) => r.category === cat.id).length;
            return `
              <button type="button" class="pill-btn ${activeFilter === cat.id ? 'active' : ''}" data-filter="${escapeHtml(cat.id)}">
                ${escapeHtml(cat.shortLabel)} (${count})
              </button>
            `;
          }).join('')}
        </div>

        <!-- Care Records List -->
        ${
          filtered.length
            ? `<div class="record-list">
                ${filtered
                  .map((rec) => {
                    const meta = getCategoryMeta(rec.category);
                    const isActiveSchedule = activeScheduleIds.has(rec.id);
                    const status = getDueStatus(rec.nextDueDate);
                    const cleanCost = sanitizeCost(rec.cost);
                    return `
                      <article class="record-row">
                        <div class="record-main">
                          <div class="pillar-icon" style="flex-shrink:0;">${icon(meta.icon)}</div>
                          <div style="min-width:0;flex:1;">
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                              <span class="record-title">${escapeHtml(rec.title)}</span>
                              <span class="badge badge-neutral">${escapeHtml(meta.shortLabel)}</span>
                              ${
                                rec.nextDueDate
                                  ? isActiveSchedule
                                    ? `<span class="badge ${status.badgeClass}">Next: ${formatDate(rec.nextDueDate)}</span>`
                                    : `<span class="badge badge-neutral">Past entry</span>`
                                  : ''
                              }
                            </div>
                            <div class="record-meta">
                              Logged <strong>${formatDate(rec.date)}</strong>
                              ${rec.provider ? ` • ${escapeHtml(rec.provider)}` : ''}
                              ${cleanCost ? ` • $${escapeHtml(cleanCost)}` : ''}
                            </div>
                            ${rec.notes ? `<div class="record-notes">${escapeHtml(rec.notes)}</div>` : ''}
                          </div>
                        </div>
                        <div class="record-actions">
                          <button type="button" class="icon-btn" data-edit-rec="${escapeHtml(rec.id)}" title="Edit record">
                            ${icon('edit')}
                          </button>
                          <button type="button" class="icon-btn" data-delete-rec="${escapeHtml(rec.id)}" title="Delete record">
                            ${icon('trash')}
                          </button>
                        </div>
                      </article>
                    `;
                  })
                  .join('')}
              </div>`
            : `<div class="card" style="text-align:center;padding:36px 20px;">
                <p style="font-weight:700;font-size:1.02rem;margin-bottom:6px;">No records in this category yet</p>
                <p style="color:var(--text-muted);font-size:0.89rem;margin-bottom:16px;">Log your horse’s last treatment and EquiCare will track upcoming due dates automatically.</p>
                <button type="button" class="btn btn-primary" id="empty-add-care-btn">${icon('plus')} Log First Entry</button>
              </div>`
        }
      `
        : `
        <!-- Tab 2: Unified Chronological Health Timeline -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <span style="font-size:0.86rem;color:var(--text-muted);">
            All care records, weekly check-ins, symptom checks, and movement logs for <strong>${escapeHtml(horse.name)}</strong> in one place.
          </span>
          <button type="button" class="btn btn-primary btn-sm" data-action="start-checkin">
            ${icon('heart')} Log Weekly Check-In
          </button>
        </div>
        ${
          trends.length
            ? `<div class="callout callout-info" style="margin-bottom:16px;">
                ${icon('heart')}
                <div>
                  <strong>Trends noticed for ${escapeHtml(horse.name)}:</strong>
                  <ul class="bullet-list" style="margin-top:4px;font-size:0.85rem;">
                    ${trends.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
                  </ul>
                </div>
              </div>`
            : ''
        }
        ${
          timelineEvents.length
            ? `<div class="record-list">
                ${timelineEvents
                  .map(
                    (ev) => `
                  <article class="record-row">
                    <div class="record-main" ${ev.kind === 'wound' || ev.kind === 'gait' ? `style="cursor:pointer;" data-open-tl="${ev.kind}:${escapeHtml(ev.id)}"` : ''}>
                      <div class="pillar-icon" style="flex-shrink:0;">${icon(ev.iconName)}</div>
                      <div style="min-width:0;flex:1;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <span class="record-title">${escapeHtml(ev.title)}</span>
                          <span class="badge ${ev.badgeClass}">${escapeHtml(ev.badge)}</span>
                        </div>
                        <div class="record-meta">
                          <strong>${escapeHtml(ev.dateLabel)}</strong>${ev.meta ? ` • ${escapeHtml(ev.meta)}` : ''}
                        </div>
                        ${ev.notes ? `<div class="record-notes">${escapeHtml(ev.notes)}</div>` : ''}
                      </div>
                    </div>
                    <div class="record-actions">
                      ${
                        ev.kind === 'care'
                          ? `<button type="button" class="icon-btn" data-edit-rec="${escapeHtml(ev.id)}" title="Edit">${icon('edit')}</button>
                             <button type="button" class="icon-btn" data-delete-rec="${escapeHtml(ev.id)}" title="Delete">${icon('trash')}</button>`
                          : ev.kind === 'checkin'
                          ? `<button type="button" class="icon-btn" data-del-checkin="${escapeHtml(ev.id)}" title="Delete check-in">${icon('trash')}</button>`
                          : `<button type="button" class="btn btn-ghost btn-sm" data-open-tl="${ev.kind}:${escapeHtml(ev.id)}">Open →</button>`
                      }
                    </div>
                  </article>
                `
                  )
                  .join('')}
              </div>`
            : `<div class="card" style="text-align:center;padding:36px 20px;">
                <p style="font-weight:700;font-size:1.02rem;margin-bottom:6px;">No health history yet</p>
                <p style="color:var(--text-muted);font-size:0.89rem;margin-bottom:16px;">Log a care record or a 30-second weekly check-in to start building ${escapeHtml(horse.name)}’s health timeline.</p>
                <button type="button" class="btn btn-primary" data-action="start-checkin">${icon('heart')} Log Weekly Check-In</button>
              </div>`
        }
      `
    }
  `;

  container.querySelectorAll('[data-care-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCareTab = btn.dataset.careTab;
      app.refreshNav();
      renderCareTracker(container, app);
    });
  });

  container.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      renderCareTracker(container, app);
    });
  });

  container.querySelectorAll('[data-action="start-checkin"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.openWeeklyCheckinModal();
    });
  });

  container.querySelector('#print-health-report-btn')?.addEventListener('click', () => {
    app.openHealthReport();
  });

  container.querySelector('#empty-add-care-btn')?.addEventListener('click', () => {
    app.openCareModal({ category: activeFilter === 'all' ? 'hooves' : activeFilter });
  });

  container.querySelectorAll('[data-care-info]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      app.openCareInfoModal(btn.dataset.careInfo);
    });
  });

  container.querySelectorAll('[data-log-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const catId = btn.dataset.logCat;
      const meta = getCategoryMeta(catId);
      const isOneOffVet = catId === 'vet';
      const latest = !isOneOffVet ? getMostUrgentRecordForCategory(catId, horse.id) : null;
      const today = todayISO();
      const interval = latest?.intervalDays ?? meta.defaultIntervalDays;
      app.openCareModal({
        category: catId,
        title: latest?.title || '',
        date: today,
        intervalDays: interval,
        nextDueDate: interval > 0 ? addDaysISO(today, interval) : '',
        provider: latest?.provider || '',
        cost: sanitizeCost(latest?.cost || ''),
        notes: '',
      });
    });
  });

  container.querySelectorAll('[data-edit-rec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = allRecords.find((r) => r.id === btn.dataset.editRec);
      if (rec) app.openCareModal(rec);
    });
  });

  container.querySelectorAll('[data-delete-rec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (confirm('Delete this care record?')) {
        deleteCareRecord(btn.dataset.deleteRec);
        app.toast('Care record deleted.');
      }
    });
  });

  container.querySelectorAll('[data-del-checkin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (confirm('Delete this weekly check-in?')) {
        deleteHealthCheckin(btn.dataset.delCheckin);
        app.toast('Weekly check-in deleted.');
      }
    });
  });

  container.querySelectorAll('[data-open-tl]').forEach((el) => {
    el.addEventListener('click', () => {
      const [kind, id] = el.dataset.openTl.split(':');
      app.openSavedCheck(kind === 'wound' ? 'wounds' : 'gait', id);
    });
  });

  container.querySelector('#copy-vet-summary-btn')?.addEventListener('click', () => {
    const lines = [
      `EQUICARE HEALTH SUMMARY — ${horse.name}`,
      `Breed: ${horse.breed || '—'} | Age: ${horse.age || '—'} | Sex: ${horse.sex || '—'} | Height: ${horse.height || '—'}`,
      horse.microchip ? `Microchip/ID: ${horse.microchip}` : '',
      '',
      'ACTIVE CARE SCHEDULES:',
      ...[...CORE_CARE_CATEGORIES, getCategoryMeta('saddle')].flatMap((cat) => {
        const schedules = getActiveSchedulesForCategory(cat.id, horse.id);
        if (!schedules.length) return [`- ${cat.label}: Not recorded`];
        return schedules.map(
          (rec) =>
            `- ${cat.label}: ${rec.title} on ${formatDate(rec.date)} | Next due: ${rec.nextDueDate ? formatDate(rec.nextDueDate) : '—'}`
        );
      }),
      '',
      horse.notes ? `Notes: ${horse.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    copyTextResilient(lines, app, 'Copy Vet Health Summary');
  });
}
