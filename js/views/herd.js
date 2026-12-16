import { getCategoryMeta } from '../data/seedData.js';
import { icon } from '../icons.js';
import {
  getAllActiveScheduledRecords,
  getHorseCareRecords,
  getHorseCheckins,
  getMostUrgentRecordForCategory,
  getState,
  resetToSampleData,
  setActiveHorse,
} from '../services/storage.js';
import { addDaysISO, escapeHtml, formatDate, getDueStatus, isoToLocalDate, sanitizeCost, todayISO } from '../utils/dates.js';
import { safeImageUrl } from '../utils/dates.js';

let herdAttentionOnly = false;
let calYear = null;
let calMonth = null; // 0-indexed
let selectedDateIso = '';

export function resetHerdCalendarToToday() {
  const today = todayISO();
  const [y, m] = today.split('-').map(Number);
  calYear = y;
  calMonth = m - 1;
  selectedDateIso = today;
}

function ensureCalendarInit() {
  if (calYear === null || calMonth === null || !selectedDateIso) {
    resetHerdCalendarToToday();
  }
}

function toIsoDate(year, monthZeroIdx, day) {
  const mm = String(monthZeroIdx + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function getMonthLabel(year, monthZeroIdx) {
  const dt = new Date(year, monthZeroIdx, 1);
  return dt.toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' });
}

function buildAllHorsesCalendarEvents(state) {
  const horses = state.horses || [];
  const today = todayISO();
  const events = [];

  horses.forEach((horse) => {
    // 1. Incoming & overdue scheduled appointments (Vaccines, Teeth, Worming, Hooves, Saddle & Tack, Vet)
    const activeSchedules = getAllActiveScheduledRecords(horse.id);
    activeSchedules.forEach((rec) => {
      if (!rec.nextDueDate) return;
      const cat = getCategoryMeta(rec.category);
      const isOverdue = rec.nextDueDate < today;
      events.push({
        date: rec.nextDueDate,
        kind: isOverdue ? 'overdue' : 'upcoming',
        isSchedule: true,
        horseId: horse.id,
        horseName: horse.name,
        pillLabel: `${horse.name} · ${cat.shortLabel}`,
        title: `${cat.label}: ${rec.title}`,
        subtitle: isOverdue ? `Overdue (${formatDate(rec.nextDueDate)})` : `Due reminder`,
        notes: rec.provider ? `Provider: ${rec.provider}` : '',
        category: rec.category,
        targetType: 'log-care',
        targetId: rec.category,
        targetRecId: rec.id,
        actionLabel: `Log ${cat.shortLabel}`,
      });
    });

    // 2. Logged care records
    const careRecords = getHorseCareRecords(horse.id);
    careRecords.forEach((rec) => {
      if (!rec.date) return;
      const cat = getCategoryMeta(rec.category);
      events.push({
        date: rec.date,
        kind: 'update',
        isSchedule: false,
        horseId: horse.id,
        horseName: horse.name,
        pillLabel: `${horse.name} · ${cat.shortLabel}`,
        title: `Logged ${cat.shortLabel}: ${rec.title}`,
        subtitle: rec.provider ? `By ${rec.provider}` : 'Care completed',
        notes: rec.notes || '',
        targetType: 'care-cat',
        targetId: rec.category,
        actionLabel: `View ${cat.shortLabel}`,
      });
    });

    // 3. Weekly Health Check-Ins
    const checkins = getHorseCheckins(horse.id);
    checkins.forEach((c) => {
      if (!c.date) return;
      const keys = ['appetite', 'drinking', 'manure', 'legsLumps', 'movement'];
      const hasConcern = keys.some((k) => c[k] === 'off');
      const hasWatch = keys.some((k) => c[k] === 'watch');
      const details = [
        c.weightKg ? `${c.weightKg} kg` : '',
        c.bcs ? `BCS ${c.bcs}/9` : '',
        hasConcern ? 'Concern noted' : hasWatch ? 'Watch item noted' : 'All normal',
      ]
        .filter(Boolean)
        .join(' · ');
      events.push({
        date: c.date,
        kind: hasConcern ? 'overdue' : 'update',
        isSchedule: false,
        horseId: horse.id,
        horseName: horse.name,
        pillLabel: `${horse.name} · Check-in`,
        title: `Weekly Health Check-In`,
        subtitle: details,
        notes: c.notes || '',
        targetType: 'timeline',
        targetId: '',
        actionLabel: 'View Timeline',
      });
    });

    // 4. Symptom Checks (using canonical storage.js schema: w.result & w.intake)
    (state.woundAssessments || [])
      .filter((w) => w.horseId === horse.id)
      .forEach((w) => {
        const d = isoToLocalDate(w.createdAt);
        if (!d) return;
        const urgency = w.result?.urgency || '';
        const urgent = urgency === 'emergency' || urgency === 'vet-soon';
        const locLabel = w.intake?.location || w.intake?.issueType || 'General';
        events.push({
          date: d,
          kind: urgent ? 'overdue' : 'update',
          isSchedule: false,
          horseId: horse.id,
          horseName: horse.name,
          pillLabel: `${horse.name} · Health check`,
          title: `Symptom Check: ${locLabel}`,
          subtitle: w.result?.urgencyLabel || w.result?.headline || 'Saved observation',
          notes: w.intake?.description || '',
          targetType: 'wound',
          targetId: w.id,
          actionLabel: 'View Symptom Check',
        });
      });

    // 5. Gait Video Checks (using canonical storage.js schema: g.result & g.context)
    (state.gaitAnalyses || [])
      .filter((g) => g.horseId === horse.id)
      .forEach((g) => {
        const d = isoToLocalDate(g.createdAt);
        if (!d) return;
        const level = g.result?.observationLevel || '';
        events.push({
          date: d,
          kind: level === 'clear' ? 'overdue' : 'update',
          isSchedule: false,
          horseId: horse.id,
          horseName: horse.name,
          pillLabel: `${horse.name} · Gait check`,
          title: g.result?.summaryTitle || 'Movement / Gait Check',
          subtitle: g.result?.observationLabel || 'Movement log saved',
          notes: g.context?.notes || '',
          targetType: 'gait',
          targetId: g.id,
          actionLabel: 'View Gait Check',
        });
      });
  });

  // Sort day events: overdue first, then upcoming, then health updates
  const kindOrder = { overdue: 0, upcoming: 1, update: 2 };
  events.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (kindOrder[a.kind] ?? 3) - (kindOrder[b.kind] ?? 3);
  });

  return events;
}

function isoToLocalSortKey(isoStr, fallbackDate = '') {
  if (isoStr) {
    const dt = new Date(isoStr);
    if (!Number.isNaN(dt.getTime())) {
      const hh = String(dt.getHours()).padStart(2, '0');
      const mm = String(dt.getMinutes()).padStart(2, '0');
      const ss = String(dt.getSeconds()).padStart(2, '0');
      return `${isoToLocalDate(isoStr)}T${hh}:${mm}:${ss}`;
    }
  }
  return `${fallbackDate || ''}T11:00:00`;
}

function getHorseLatestHealthUpdate(horse, state) {
  const candidates = [];

  getHorseCheckins(horse.id).forEach((c) => {
    const keys = ['appetite', 'drinking', 'manure', 'legsLumps', 'movement'];
    const hasConcern = keys.some((k) => c[k] === 'off');
    const summary = [
      c.weightKg ? `${c.weightKg} kg` : '',
      c.bcs ? `BCS ${c.bcs}/9` : '',
      hasConcern ? 'Concern noted' : 'All normal',
    ]
      .filter(Boolean)
      .join(' · ');
    candidates.push({
      date: c.date || '',
      sortKey: isoToLocalSortKey(c.createdAt, c.date),
      label: `Weekly Check-In (${summary})`,
      isAlert: hasConcern,
    });
  });

  (state.woundAssessments || [])
    .filter((w) => w.horseId === horse.id)
    .forEach((w) => {
      const urgency = w.result?.urgency || '';
      const locLabel = w.intake?.location || w.intake?.issueType || 'General';
      const d = isoToLocalDate(w.createdAt);
      candidates.push({
        date: d,
        sortKey: isoToLocalSortKey(w.createdAt, d),
        label: `Symptom Check — ${locLabel}${w.result?.urgencyLabel ? ` (${w.result.urgencyLabel})` : ''}`,
        isAlert: urgency === 'emergency' || urgency === 'vet-soon',
      });
    });

  (state.gaitAnalyses || [])
    .filter((g) => g.horseId === horse.id)
    .forEach((g) => {
      const d = isoToLocalDate(g.createdAt);
      candidates.push({
        date: d,
        sortKey: isoToLocalSortKey(g.createdAt, d),
        label: `Gait Check (${g.result?.observationLabel || g.result?.summaryTitle || 'Logged'})`,
        isAlert: g.result?.observationLevel === 'clear',
      });
    });

  getHorseCareRecords(horse.id).forEach((rec) => {
    const cat = getCategoryMeta(rec.category);
    candidates.push({
      date: rec.date || '',
      sortKey: `${rec.date || ''}T00:00:00`,
      label: `${cat.shortLabel}: ${rec.title}`,
      isAlert: false,
    });
  });

  candidates.sort(
    (a, b) =>
      (b.date || '').localeCompare(a.date || '') ||
      (b.sortKey || '').localeCompare(a.sortKey || '')
  );
  return candidates[0] || null;
}

function getHorseAttentionSummary(horse, state) {
  const scheduled = getAllActiveScheduledRecords(horse.id).map((r) => ({
    record: r,
    status: getDueStatus(r.nextDueDate),
  }));
  const overdue = scheduled.filter((x) => x.status.key === 'overdue');
  const dueSoon = scheduled.filter((x) => x.status.key === 'due-soon');
  const upcoming = scheduled.filter((x) => x.status.key === 'ok');

  const checkins = getHorseCheckins(horse.id);
  const latestCheckin = checkins[0] || null;
  const hasConcernCheckin =
    latestCheckin &&
    ['appetite', 'drinking', 'manure', 'legsLumps', 'movement'].some((k) => latestCheckin[k] === 'off');

  const latestUpdate = getHorseLatestHealthUpdate(horse, state);
  const hasUrgentUpdate = Boolean(latestUpdate?.isAlert);
  const urgencyRank =
    overdue.length > 0 ? 0 : hasConcernCheckin || hasUrgentUpdate ? 1 : dueSoon.length > 0 ? 2 : 3;

  return {
    overdue,
    dueSoon,
    upcoming,
    hasConcernCheckin,
    hasUrgentUpdate,
    latestUpdate,
    urgencyRank,
  };
}

export function renderHerdOverview(container, app) {
  ensureCalendarInit();
  const state = getState();
  const horses = state.horses || [];
  const today = todayISO();

  if (!horses.length) {
    container.innerHTML = `
      <div class="card" style="text-align:center;padding:44px 24px;max-width:560px;margin:24px auto;">
        <div class="dropzone-icon" style="margin:0 auto 14px;">${icon('calendar')}</div>
        <h1 style="font-size:1.45rem;margin-bottom:8px;">Calendar &amp; Bulk Overview</h1>
        <p style="color:var(--text-muted);font-size:0.9rem;margin-bottom:20px;">
          Add your horses to view a shared calendar of upcoming due reminders and latest health updates across your whole yard.
        </p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="herd-add-first">${icon('plus')} Add Your Horse</button>
          <button type="button" class="btn btn-secondary" id="herd-load-sample">Load Sample Horse (Willow)</button>
        </div>
      </div>
    `;
    container.querySelector('#herd-add-first')?.addEventListener('click', () => app.openHorseModal());
    container.querySelector('#herd-load-sample')?.addEventListener('click', () => {
      resetToSampleData();
      app.toast('Sample horse (Willow) loaded.');
    });
    return;
  }

  // Build shared yard calendar events across all horses
  const allEvents = buildAllHorsesCalendarEvents(state);
  const eventsByDate = new Map();
  allEvents.forEach((ev) => {
    if (!eventsByDate.has(ev.date)) eventsByDate.set(ev.date, []);
    eventsByDate.get(ev.date).push(ev);
  });

  // Compute Monday-start calendar cells for calYear / calMonth
  const firstOfMonth = new Date(calYear, calMonth, 1);
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const startDow = (firstOfMonth.getDay() + 6) % 7; // 0 = Mon, 6 = Sun
  const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;

  const calCells = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startDow + 1;
    if (dayNum < 1 || dayNum > daysInMonth) {
      calCells.push({ empty: true });
    } else {
      const iso = toIsoDate(calYear, calMonth, dayNum);
      calCells.push({
        empty: false,
        dayNum,
        iso,
        isToday: iso === today,
        isSelected: iso === selectedDateIso,
        events: eventsByDate.get(iso) || [],
      });
    }
  }

  const selectedDayEvents = eventsByDate.get(selectedDateIso) || [];
  // Only show genuine scheduled care due reminders (never historical check-ins or symptom checks!)
  const nextUpcomingAll = allEvents.filter((ev) => ev.isSchedule).slice(0, 4);

  // Build horse cards sorted by attention priority
  const summaries = horses
    .map((horse) => ({ horse, ...getHorseAttentionSummary(horse, state) }))
    .sort((a, b) => {
      if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
      if (b.overdue.length !== a.overdue.length) return b.overdue.length - a.overdue.length;
      return a.horse.name.localeCompare(b.horse.name);
    });

  const attentionCount = summaries.filter(
    (s) => s.overdue.length > 0 || s.dueSoon.length > 0 || s.hasConcernCheckin || s.hasUrgentUpdate
  ).length;

  // Prevent getting trapped on an empty filtered grid when attention items clear or horse count drops
  if (herdAttentionOnly && (horses.length < 2 || attentionCount === 0)) {
    herdAttentionOnly = false;
  }

  const visible = summaries.filter((s) => {
    if (herdAttentionOnly) {
      return s.overdue.length > 0 || s.dueSoon.length > 0 || s.hasConcernCheckin || s.hasUrgentUpdate;
    }
    return true;
  });

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Calendar &amp; Bulk Overview</h1>
        <p class="page-subtitle">
          Upcoming due reminders, latest health updates, and bulk care logging across all your horses.
        </p>
      </div>
      <div class="herd-header-actions">
        <button type="button" class="btn btn-primary" id="herd-bulk-care-btn">
          ${icon('clipboard')} ${horses.length > 1 ? 'Log Bulk Care' : 'Log Care'}
        </button>
        <button type="button" class="btn btn-secondary" id="herd-add-horse-btn">
          ${icon('plus')} Add Horse
        </button>
      </div>
    </div>

    <!-- Shared Yard Calendar: Incoming Appointments & Latest Health Updates -->
    <section class="card yard-cal-card">
      <div class="yard-cal-header">
        <div>
          <h2 style="font-size:1.15rem;margin:0;">${escapeHtml(getMonthLabel(calYear, calMonth))}</h2>
          <div class="yard-cal-legend">
            <span class="yard-legend-item"><span class="yard-dot yard-dot-overdue"></span> Overdue / Urgent</span>
            <span class="yard-legend-item"><span class="yard-dot yard-dot-upcoming"></span> Due Reminder</span>
            <span class="yard-legend-item"><span class="yard-dot yard-dot-update"></span> Health Update / Logged</span>
          </div>
        </div>
        <div class="yard-cal-nav">
          <button type="button" class="btn btn-secondary btn-sm" id="yard-cal-today">Today</button>
          <div class="yard-cal-arrows" role="group" aria-label="Change month">
            <button type="button" class="yard-arrow-btn" id="yard-cal-prev" aria-label="Previous month" title="Previous month">${icon('chevronLeft')}</button>
            <button type="button" class="yard-arrow-btn" id="yard-cal-next" aria-label="Next month" title="Next month">${icon('chevronRight')}</button>
          </div>
        </div>
      </div>

      <div class="yard-cal-weekdays">
        <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
      </div>

      <div class="yard-cal-grid">
        ${calCells
          .map((cell) => {
            if (cell.empty) {
              return `<div class="yard-cal-cell yard-cal-empty"></div>`;
            }
            const shown = cell.events.slice(0, 2);
            const extra = cell.events.length - shown.length;
            return `
              <button
                type="button"
                class="yard-cal-cell ${cell.isToday ? 'is-today' : ''} ${cell.isSelected ? 'is-selected' : ''}"
                data-cal-date="${cell.iso}"
              >
                <span class="yard-cal-daynum">${cell.dayNum}</span>
                <div class="yard-cal-pills">
                  ${shown
                    .map(
                      (ev) =>
                        `<span class="yard-cal-pill yard-pill-${ev.kind}" title="${escapeHtml(ev.title)}">${escapeHtml(ev.pillLabel)}</span>`
                    )
                    .join('')}
                  ${extra > 0 ? `<span class="yard-cal-more">+${extra} more</span>` : ''}
                </div>
                ${
                  cell.events.length
                    ? `<div class="yard-cal-mobile-dots" aria-hidden="true">
                        ${cell.events
                          .slice(0, 4)
                          .map((ev) => `<span class="yard-dot yard-dot-${ev.kind}"></span>`)
                          .join('')}
                      </div>`
                    : ''
                }
              </button>
            `;
          })
          .join('')}
      </div>

      <!-- Selected Day Details Panel -->
      <div class="yard-day-panel">
        <div class="yard-day-panel-head">
          <div>
            <strong>${formatDate(selectedDateIso)}${selectedDateIso === today ? ' (Today)' : ''}</strong>
            <span style="font-size:0.8rem;color:var(--text-muted);margin-left:8px;">
              ${
                selectedDayEvents.length
                  ? `${selectedDayEvents.length} item${selectedDayEvents.length === 1 ? '' : 's'}`
                  : 'Nothing scheduled or logged on this day'
              }
            </span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="yard-log-selected-day">
            ${icon('plus')} ${selectedDateIso > today ? 'Log Care' : `Log Care (${formatDate(selectedDateIso)})`}
          </button>
        </div>

        ${
          selectedDayEvents.length
            ? `<div class="yard-day-list">
                ${selectedDayEvents
                  .map(
                    (ev) => `
                  <div class="yard-day-row">
                    <div style="min-width:0;flex:1;">
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span class="badge ${
                          ev.kind === 'overdue'
                            ? 'badge-danger'
                            : ev.kind === 'upcoming'
                            ? 'badge-warn'
                            : 'badge-hunter'
                        }" style="font-size:0.72rem;">${escapeHtml(ev.horseName)}</span>
                        <span style="font-weight:700;font-size:0.88rem;">${escapeHtml(ev.title)}</span>
                      </div>
                      <div style="font-size:0.8rem;color:var(--text-muted);margin-top:3px;">
                        ${escapeHtml(ev.subtitle)}${ev.notes ? ` · ${escapeHtml(ev.notes.slice(0, 90))}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      data-open-event-horse="${escapeHtml(ev.horseId)}"
                      data-open-event-type="${escapeHtml(ev.targetType || 'dashboard')}"
                      data-open-event-id="${escapeHtml(ev.targetId || '')}"
                      data-open-event-rec="${escapeHtml(ev.targetRecId || '')}"
                    >
                      ${escapeHtml(ev.actionLabel || `Open ${ev.horseName}`)} ${icon('arrowRight')}
                    </button>
                  </div>
                `
                  )
                  .join('')}
              </div>`
            : nextUpcomingAll.length
            ? `<div class="yard-upcoming-strip">
                <div style="font-size:0.78rem;font-weight:700;color:var(--text-light);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;">
                  Next Care Due Across All Horses
                </div>
                <div class="yard-day-list">
                  ${nextUpcomingAll
                    .map(
                      (ev) => `
                    <div class="yard-day-row">
                      <div style="min-width:0;flex:1;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <button type="button" class="badge ${ev.kind === 'overdue' ? 'badge-danger' : 'badge-warn'}" style="font-size:0.72rem;border:none;cursor:pointer;" data-jump-date="${escapeHtml(ev.date)}" title="Show on calendar">
                            ${formatDate(ev.date)}
                          </button>
                          <strong style="font-size:0.86rem;">${escapeHtml(ev.horseName)}</strong>
                          <span style="font-size:0.85rem;color:var(--text-muted);">${escapeHtml(ev.title)}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        class="btn btn-secondary btn-sm"
                        data-open-event-horse="${escapeHtml(ev.horseId)}"
                        data-open-event-type="${escapeHtml(ev.targetType || 'dashboard')}"
                        data-open-event-id="${escapeHtml(ev.targetId || '')}"
                        data-open-event-rec="${escapeHtml(ev.targetRecId || '')}"
                      >
                        ${escapeHtml(ev.actionLabel || `Open ${ev.horseName}`)} ${icon('arrowRight')}
                      </button>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>
    </section>

    <!-- Horses & Care Status -->
    <div class="section-heading">
      <h2>Horses &amp; Care Status</h2>
      ${
        horses.length >= 2 && attentionCount > 0
          ? `<div class="herd-filter-group">
              <button type="button" class="pill-btn ${!herdAttentionOnly ? 'active' : ''}" id="herd-filter-all">All Horses</button>
              <button type="button" class="pill-btn ${herdAttentionOnly ? 'active' : ''}" id="herd-filter-attention">Needs Attention (${attentionCount})</button>
            </div>`
          : ''
      }
    </div>

    <div class="herd-grid">
      ${visible
        .map((s) => {
          const { horse, overdue, dueSoon, upcoming, hasConcernCheckin, hasUrgentUpdate, latestUpdate } = s;
          const safeAv = safeImageUrl(horse.avatarDataUrl);
          const initials = horse.name
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
          const isActive = horse.id === state.activeHorseId;

          const statusBadge =
            overdue.length > 0
              ? `<span class="badge badge-danger">${overdue.length} Overdue</span>`
              : hasConcernCheckin
              ? `<span class="badge badge-warn">Check-In Flag</span>`
              : hasUrgentUpdate
              ? `<span class="badge badge-warn">Health Flag</span>`
              : dueSoon.length > 0
              ? `<span class="badge badge-warn">${dueSoon.length} Due Soon</span>`
              : `<span class="badge badge-ok">All Up to Date</span>`;

          const focusItems = [...overdue, ...dueSoon].slice(0, 3);
          const nextUp = !focusItems.length ? upcoming[0] : null;

          return `
            <article class="card herd-card ${isActive ? 'herd-card-active' : ''}">
              <div class="herd-card-top">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                  <div class="herd-avatar">
                    ${safeAv ? `<img src="${escapeHtml(safeAv)}" alt="${escapeHtml(horse.name)}" />` : escapeHtml(initials)}
                  </div>
                  <div style="min-width:0;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <h3 style="font-size:1.08rem;margin:0;">${escapeHtml(horse.name)}</h3>
                      ${isActive ? `<span class="badge badge-hunter" style="font-size:0.68rem;padding:2px 8px;">Active</span>` : ''}
                    </div>
                    <div style="font-size:0.81rem;color:var(--text-muted);margin-top:2px;">
                      ${escapeHtml([horse.breed, horse.age, horse.height].filter(Boolean).join(' · ') || 'Horse profile')}
                    </div>
                  </div>
                </div>
                <div style="flex-shrink:0;">${statusBadge}</div>
              </div>

              <!-- Upcoming / Attention Appointments -->
              <div class="herd-attention-box">
                ${
                  focusItems.length
                    ? focusItems
                        .map((item) => {
                          const catMeta = getCategoryMeta(item.record.category);
                          const isOver = item.status.key === 'overdue';
                          return `
                            <button
                              type="button"
                              class="herd-task-row herd-task-link"
                              data-open-event-horse="${escapeHtml(horse.id)}"
                              data-open-event-type="care-cat"
                              data-open-event-id="${escapeHtml(item.record.category)}"
                              title="Open ${escapeHtml(horse.name)}’s ${escapeHtml(catMeta.label)}"
                            >
                              <span style="font-weight:600;color:${isOver ? 'var(--danger)' : 'var(--warn)'};text-align:left;">
                                ${escapeHtml(catMeta.shortLabel)}: ${escapeHtml(item.record.title)}
                              </span>
                              <span class="badge ${item.status.badgeClass}" style="font-size:0.71rem;padding:3px 8px;flex-shrink:0;">
                                ${escapeHtml(item.status.label)}
                              </span>
                            </button>
                          `;
                        })
                        .join('')
                    : nextUp
                    ? `<button
                        type="button"
                        class="herd-task-row herd-task-link"
                        data-open-event-horse="${escapeHtml(horse.id)}"
                        data-open-event-type="care-cat"
                        data-open-event-id="${escapeHtml(nextUp.record.category)}"
                        title="Open ${escapeHtml(horse.name)}’s ${escapeHtml(getCategoryMeta(nextUp.record.category).label)}"
                      >
                        <span style="color:var(--text-muted);text-align:left;">
                          Next due: <strong style="color:var(--text);">${escapeHtml(getCategoryMeta(nextUp.record.category).shortLabel)}</strong> — ${escapeHtml(nextUp.record.title)}
                        </span>
                        <span style="font-size:0.79rem;color:var(--hunter);font-weight:700;flex-shrink:0;">${formatDate(nextUp.record.nextDueDate)}</span>
                      </button>`
                    : `<div style="font-size:0.83rem;color:var(--text-muted);">No care reminders scheduled yet — log hooves, teeth, worming, vaccines, or tack fit.</div>`
                }
              </div>

              <!-- Latest Health Update -->
              <div class="herd-latest-update">
                <span style="font-size:0.76rem;font-weight:700;color:var(--text-light);text-transform:uppercase;letter-spacing:0.03em;">Latest Health Update</span>
                <div style="font-size:0.83rem;color:${latestUpdate?.isAlert ? 'var(--danger)' : 'var(--text-muted)'};margin-top:2px;">
                  ${
                    latestUpdate
                      ? `<strong>${formatDate(latestUpdate.date)}</strong> · ${escapeHtml(latestUpdate.label)}`
                      : 'No health updates logged yet.'
                  }
                </div>
              </div>

              <!-- Spaced Footer Actions -->
              <div class="herd-card-actions">
                <button type="button" class="btn btn-primary btn-sm" data-open-horse="${escapeHtml(horse.id)}">
                  Open Dashboard
                </button>
                <button type="button" class="btn btn-secondary btn-sm" data-log-horse-care="${escapeHtml(horse.id)}">
                  ${icon('plus')} Log Care
                </button>
                <button type="button" class="btn btn-secondary btn-sm" data-checkin-horse="${escapeHtml(horse.id)}">
                  Check-In
                </button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  // Header Actions
  container.querySelector('#herd-bulk-care-btn')?.addEventListener('click', () => {
    app.openCareModal({ bulkMode: horses.length > 1 });
  });
  container.querySelector('#herd-add-horse-btn')?.addEventListener('click', () => {
    app.openHorseModal();
  });

  // Calendar Navigation & Selection
  container.querySelector('#yard-cal-prev')?.addEventListener('click', () => {
    calMonth -= 1;
    if (calMonth < 0) {
      calMonth = 11;
      calYear -= 1;
    }
    renderHerdOverview(container, app);
  });
  container.querySelector('#yard-cal-next')?.addEventListener('click', () => {
    calMonth += 1;
    if (calMonth > 11) {
      calMonth = 0;
      calYear += 1;
    }
    renderHerdOverview(container, app);
  });
  container.querySelector('#yard-cal-today')?.addEventListener('click', () => {
    const [y, m] = today.split('-').map(Number);
    calYear = y;
    calMonth = m - 1;
    selectedDateIso = today;
    renderHerdOverview(container, app);
  });

  container.querySelectorAll('[data-cal-date]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDateIso = btn.dataset.calDate;
      renderHerdOverview(container, app);
    });
  });

  container.querySelectorAll('[data-jump-date]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.jumpDate;
      if (!target) return;
      const [y, m] = target.split('-').map(Number);
      calYear = y;
      calMonth = m - 1;
      selectedDateIso = target;
      renderHerdOverview(container, app);
    });
  });

  container.querySelector('#yard-log-selected-day')?.addEventListener('click', () => {
    const safeDate = selectedDateIso && selectedDateIso <= today ? selectedDateIso : today;
    app.openCareModal({ date: safeDate });
  });

  // Filter pills
  container.querySelector('#herd-filter-all')?.addEventListener('click', () => {
    herdAttentionOnly = false;
    renderHerdOverview(container, app);
  });
  container.querySelector('#herd-filter-attention')?.addEventListener('click', () => {
    herdAttentionOnly = true;
    renderHerdOverview(container, app);
  });

  // Deep-link or open Log Care directly in place on the Yard Calendar
  container.querySelectorAll('[data-open-event-horse]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const horseId = btn.dataset.openEventHorse;
      const targetType = btn.dataset.openEventType;
      const targetId = btn.dataset.openEventId;
      const targetRecId = btn.dataset.openEventRec;
      if (targetType === 'log-care') {
        const catId = targetId || 'hooves';
        const meta = getCategoryMeta(catId);
        // Use the exact clicked schedule record if available (important for multi-schedule vaccines!)
        const exactRec = targetRecId
          ? getHorseCareRecords(horseId).find((r) => r.id === targetRecId)
          : null;
        const baseRec = exactRec || (horseId ? getMostUrgentRecordForCategory(catId, horseId) : null);
        const interval = baseRec?.intervalDays ?? meta.defaultIntervalDays;
        app.openCareModal({
          horseId,
          category: catId,
          title: baseRec?.title || '',
          date: today,
          intervalDays: interval,
          nextDueDate: interval > 0 ? addDaysISO(today, interval) : '',
          provider: baseRec?.provider || '',
          cost: sanitizeCost(baseRec?.cost || ''),
          notes: '',
        });
        return;
      }
      if (horseId) setActiveHorse(horseId);
      if (targetType === 'care-cat') {
        app.openCareCategory(targetId || 'all');
      } else if (targetType === 'timeline') {
        app.openCareTimeline();
      } else if (targetType === 'wound' && targetId) {
        app.openSavedCheck('wounds', targetId);
      } else if (targetType === 'gait' && targetId) {
        app.openSavedCheck('gait', targetId);
      } else {
        app.navigate('dashboard');
      }
    });
  });

  // Horse Card Actions
  container.querySelectorAll('[data-open-horse]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveHorse(btn.dataset.openHorse);
      app.navigate('dashboard');
    });
  });
  container.querySelectorAll('[data-log-horse-care]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.openCareModal({ horseId: btn.dataset.logHorseCare });
    });
  });
  container.querySelectorAll('[data-checkin-horse]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.openWeeklyCheckinModal(btn.dataset.checkinHorse);
    });
  });
}
