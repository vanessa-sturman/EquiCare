import { EQUINE_AILMENTS } from '../data/ailments.js';
import {
  clearSharedWeatherCache,
  COAT_PROFILES,
  evaluateRugAdvice,
  fetchLiveWeather,
  getCachedWeather,
  getHorseRugProfile,
  getSavedWeatherPlace,
  OFFLINE_WEATHER_PRESETS,
  saveHorseRugProfile,
  saveWeatherLocation,
  saveWeatherPlace,
  searchLocations,
  SHELTER_OPTIONS,
} from '../data/rugGuide.js';
import { CORE_CARE_CATEGORIES, getCategoryMeta } from '../data/seedData.js';
import { icon } from '../icons.js';
import {
  getActiveHorse,
  getActiveSchedulesForCategory,
  getAllActiveScheduledRecords,
  getHorseCareRecords,
  getHorseHealthTrends,
  getMostUrgentRecordForCategory,
  getOtherHorsesOverdueSummary,
  getState,
  resetToSampleData,
  setActiveHorse,
} from '../services/storage.js';
import {
  addDaysISO,
  escapeHtml,
  formatDate,
  formatDateTime,
  formatIntervalHuman,
  getDueStatus,
  safeImageUrl,
  sanitizeCost,
  sanitizePhoneHref,
  todayISO,
} from '../utils/dates.js';

let manualPresetKey = '';
let weatherRenderGen = 0;

function renderWeatherLiveBody(bodyEl, horse, stateObj) {
  const { loading, weather, error, locQuery, profile } = stateObj;
  const advice = weather ? evaluateRugAdvice(weather, profile, horse.name) : null;
  const cur = weather?.current;
  const n12 = weather?.next12h;

  bodyEl.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <div class="pillar-icon" style="width:36px;height:36px;flex-shrink:0;">${icon('cloudSun')}</div>
        <div style="min-width:0;">
          <div style="font-weight:700;font-size:0.96rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>Weather &amp; Rugging Advisor</span>
            ${
              cur
                ? `<span style="font-weight:600;font-size:0.84rem;color:var(--text-muted);">${escapeHtml(weather.locationName)} · <strong>${cur.tempC}°C</strong> (${escapeHtml(cur.condition)}, wind ${cur.windKmh} km/h)</span>`
                : `<span style="font-weight:500;font-size:0.82rem;color:var(--text-muted);">${loading ? `Checking weather for ${escapeHtml(locQuery)}...` : escapeHtml(locQuery)}</span>`
            }
            <button type="button" class="info-text-link" id="wx-quick-change-btn" style="font-size:0.76rem;padding:1px 6px;">Change town</button>
          </div>
        </div>
      </div>
      ${
        advice
          ? `<span class="badge ${advice.badgeClass}" style="font-size:0.8rem;padding:6px 11px;">${escapeHtml(advice.rugLabel)}</span>`
          : loading
          ? `<span class="badge badge-neutral">Loading forecast...</span>`
          : `<span class="badge badge-neutral">Offline Mode</span>`
      }
    </div>

    ${
      advice?.alertMessage
        ? `<div class="callout ${advice.alertType === 'warn' ? 'callout-warn' : 'callout-info'}" style="margin-top:12px;padding:10px 12px;font-size:0.84rem;">
            ${icon(advice.alertType === 'warn' ? 'alert' : 'cloudSun')}
            <div><strong>Weather Heads-Up:</strong> ${escapeHtml(advice.alertMessage)}</div>
          </div>`
        : ''
    }

    ${
      advice?.dailyPlan?.length
        ? `<div class="rug-plan-grid" style="margin-top:10px;">
            ${advice.dailyPlan
              .map(
                (p) => `
              <div class="rug-plan-tile ${p.isNow ? 'is-now' : ''}">
                <div class="rug-plan-top">
                  <span>${escapeHtml(p.slot)}${p.isNow ? ' · Now' : ''}</span>
                  <span>${escapeHtml(p.temp)}</span>
                </div>
                ${p.hoursHint ? `<div class="rug-plan-hours">${escapeHtml(p.hoursHint)}</div>` : ''}
                <div class="rug-plan-rug">${escapeHtml(p.rug)}</div>
              </div>
            `
              )
              .join('')}
          </div>`
        : ''
    }

    ${
      advice
        ? `<p style="font-size:0.85rem;color:var(--text-muted);margin-top:10px;line-height:1.45;">
            ${escapeHtml(advice.summary)}
            ${
              n12
                ? `<span style="display:block;font-size:0.78rem;color:var(--text-light);margin-top:4px;">Next 12h: ${n12.minTempC}–${n12.maxTempC}°C · Rain chance ${n12.maxRainProb}% · Wind up to ${n12.maxWindKmh} km/h${n12.maxUv ? ` · Peak UV ${n12.maxUv}` : ''}</span>`
                : ''
            }
          </p>
          <div style="font-size:0.77rem;color:var(--text-light);margin-top:6px;">
            ${escapeHtml(advice.checks[0])}
          </div>
          ${
            manualPresetKey
              ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;">
                  <span style="font-size:0.75rem;color:var(--text-muted);font-weight:600;">Manual preset:</span>
                  <button type="button" class="zone-pill ${manualPresetKey === 'cold-rain' ? 'selected' : ''}" data-offline-wx="cold-rain">Cold &amp; Rainy</button>
                  <button type="button" class="zone-pill ${manualPresetKey === 'cool-breezy' ? 'selected' : ''}" data-offline-wx="cool-breezy">Cool &amp; Breezy</button>
                  <button type="button" class="zone-pill ${manualPresetKey === 'mild-dry' ? 'selected' : ''}" data-offline-wx="mild-dry">Mild &amp; Dry</button>
                  <button type="button" class="zone-pill ${manualPresetKey === 'hot-sunny' ? 'selected' : ''}" data-offline-wx="hot-sunny">Hot &amp; Sunny</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="retry-live-wx-btn" style="padding:3px 8px;font-size:0.75rem;">Retry Live Weather</button>
                </div>`
              : ''
          }`
        : error
        ? `<p style="font-size:0.84rem;color:var(--text-muted);margin-top:10px;">
            ${escapeHtml(error)} Pick today’s conditions below for offline rugging advice:
          </p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
            <button type="button" class="zone-pill" data-offline-wx="cold-rain">Cold &amp; Rainy (8°C)</button>
            <button type="button" class="zone-pill" data-offline-wx="cool-breezy">Cool &amp; Breezy (13°C)</button>
            <button type="button" class="zone-pill" data-offline-wx="mild-dry">Mild &amp; Dry (18°C)</button>
            <button type="button" class="zone-pill" data-offline-wx="hot-sunny">Hot &amp; Sunny (26°C)</button>
          </div>`
        : ''
    }
  `;
}

function mountWeatherCard(slot, horse, app) {
  if (!slot) return;
  const savedPlace = getSavedWeatherPlace();
  const profile = getHorseRugProfile(horse.id);
  const currentState = {
    loading: false,
    weather: null,
    error: '',
    locQuery: savedPlace.displayName || savedPlace.name || 'Palmerston North',
    profile,
  };

  // Persistent card shell: updating #wx-live-body NEVER destroys or interrupts the <details> town/coat form!
  slot.innerHTML = `
    <div class="card" style="margin-top:16px;padding:16px 18px;">
      <div id="wx-live-body"></div>
      <details id="wx-settings-details" style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);">
        <summary style="cursor:pointer;font-size:0.79rem;font-weight:700;color:var(--hunter);list-style:none;">
          Coat type, shelter &amp; town settings ▾
        </summary>
        <form id="weather-settings-form" class="form-grid" style="margin-top:10px;" autocomplete="off">
          <div class="field">
            <label for="wx-town-input">Town / Region (start typing &amp; pick from list)</label>
            <div class="loc-autocomplete-wrap" id="wx-ac-wrap">
              <div style="display:flex;gap:6px;">
                <input id="wx-town-input" class="input" value="${escapeHtml(savedPlace.name || 'Palmerston North')}" placeholder="e.g., Cambridge, Hamilton, Christchurch" autocomplete="off" />
                <button type="submit" class="btn btn-secondary btn-sm">Update</button>
              </div>
              <div id="wx-loc-dropdown" class="loc-suggestions hidden" role="listbox" aria-label="Matching locations"></div>
            </div>
          </div>
          <div class="field">
            <label for="wx-coat-select">${escapeHtml(horse.name)}’s Coat</label>
            <select id="wx-coat-select" class="select">
              ${COAT_PROFILES.map(
                (c) => `<option value="${c.id}" ${profile.coat === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field full">
            <label for="wx-shelter-select">Paddock Shelter</label>
            <select id="wx-shelter-select" class="select">
              ${SHELTER_OPTIONS.map(
                (s) => `<option value="${s.id}" ${profile.shelter === s.id ? 'selected' : ''}>${escapeHtml(s.label)}</option>`
              ).join('')}
            </select>
          </div>
        </form>
      </details>
    </div>
  `;

  const bodyEl = slot.querySelector('#wx-live-body');
  const detailsEl = slot.querySelector('#wx-settings-details');
  const acWrap = slot.querySelector('#wx-ac-wrap');
  const townInput = slot.querySelector('#wx-town-input');
  const dropdown = slot.querySelector('#wx-loc-dropdown');
  let searchTimer = null;
  let searchSeq = 0;

  const paintBody = () => {
    renderWeatherLiveBody(bodyEl, horse, currentState);
    bodyEl.querySelector('#wx-quick-change-btn')?.addEventListener('click', () => {
      if (detailsEl) {
        detailsEl.open = true;
        townInput?.focus();
        townInput?.select();
      }
    });
    bodyEl.querySelectorAll('[data-offline-wx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        manualPresetKey = btn.dataset.offlineWx;
        currentState.loading = false;
        currentState.error = '';
        currentState.weather = OFFLINE_WEATHER_PRESETS[manualPresetKey];
        paintBody();
      });
    });
    bodyEl.querySelector('#retry-live-wx-btn')?.addEventListener('click', () => {
      manualPresetKey = '';
      clearSharedWeatherCache();
      refreshWeather(true);
    });
  };

  const hideDropdown = () => {
    clearTimeout(searchTimer);
    dropdown?.classList.add('hidden');
  };

  const selectSuggestion = (chosen) => {
    if (!chosen) return;
    saveWeatherPlace(chosen);
    if (townInput) townInput.value = chosen.name;
    manualPresetKey = '';
    clearSharedWeatherCache();
    hideDropdown();
    refreshWeather(true);
  };

  const renderSuggestions = (items) => {
    if (!dropdown || !acWrap?.contains(document.activeElement)) return;
    if (!items || !items.length) {
      dropdown.innerHTML = `<div class="loc-suggestion-empty">No matching town found — try a nearby NZ city or region.</div>`;
      dropdown.classList.remove('hidden');
      return;
    }
    dropdown.innerHTML = items
      .map(
        (item, idx) => `
        <button type="button" class="loc-suggestion-item" data-loc-idx="${idx}" role="option">
          <span class="loc-suggestion-name">${escapeHtml(item.name)}</span>
          <span class="loc-suggestion-sub">${escapeHtml([item.admin1, item.countryCode].filter(Boolean).join(', '))}</span>
        </button>
      `
      )
      .join('');
    dropdown.classList.remove('hidden');

    dropdown.querySelectorAll('[data-loc-idx]').forEach((btn) => {
      const idx = Number(btn.dataset.locIdx);
      btn.addEventListener('click', () => {
        selectSuggestion(items[idx]);
      });
    });
  };

  const runSearch = async (val, isFocus = false) => {
    const seq = ++searchSeq;
    const savedNow = getSavedWeatherPlace();
    // On initial focus when input equals current town, show popular NZ towns so user can pick a new one right away
    const queryToUse =
      isFocus && val.trim().toLowerCase() === (savedNow.name || '').toLowerCase() ? '' : val;
    const matches = await searchLocations(queryToUse);
    if (seq !== searchSeq || !slot.isConnected || !acWrap?.contains(document.activeElement)) return;
    renderSuggestions(matches);
  };

  townInput?.addEventListener('focus', () => {
    runSearch(townInput.value, true);
  });

  townInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const val = townInput.value;
    searchTimer = setTimeout(() => runSearch(val, false), 180);
  });

  acWrap?.addEventListener('focusout', () => {
    clearTimeout(searchTimer);
    setTimeout(() => {
      if (!acWrap.contains(document.activeElement)) {
        hideDropdown();
      }
    }, 140);
  });

  townInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideDropdown();
  });

  slot.querySelector('#weather-settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    hideDropdown();
    const typed = townInput?.value.trim() || 'Palmerston North';
    const currentSaved = getSavedWeatherPlace();
    if (
      typed.toLowerCase() === (currentSaved.name || '').toLowerCase() ||
      typed.toLowerCase() === (currentSaved.displayName || '').toLowerCase()
    ) {
      saveWeatherPlace(currentSaved);
    } else {
      saveWeatherLocation(typed);
    }
    manualPresetKey = '';
    clearSharedWeatherCache();
    refreshWeather(true);
  });

  const onProfileChange = () => {
    const nextProfile = {
      coat: slot.querySelector('#wx-coat-select')?.value || 'natural',
      shelter: slot.querySelector('#wx-shelter-select')?.value || 'trees',
    };
    saveHorseRugProfile(horse.id, nextProfile);
    currentState.profile = nextProfile;
    paintBody();
  };
  slot.querySelector('#wx-coat-select')?.addEventListener('change', onProfileChange);
  slot.querySelector('#wx-shelter-select')?.addEventListener('change', onProfileChange);

  const refreshWeather = async (force = false) => {
    const myGen = ++weatherRenderGen;
    const place = getSavedWeatherPlace();
    currentState.locQuery = place.displayName || place.name || 'Palmerston North';
    currentState.profile = getHorseRugProfile(horse.id);

    if (manualPresetKey && OFFLINE_WEATHER_PRESETS[manualPresetKey] && !force) {
      currentState.loading = false;
      currentState.error = '';
      currentState.weather = OFFLINE_WEATHER_PRESETS[manualPresetKey];
      paintBody();
      return;
    }

    const cachedData = !force ? getCachedWeather() : null;
    if (cachedData) {
      currentState.loading = false;
      currentState.error = '';
      currentState.weather = cachedData;
      currentState.locQuery = cachedData.locationName || currentState.locQuery;
      paintBody();
      return;
    }

    currentState.loading = true;
    currentState.error = '';
    paintBody();

    try {
      const data = await fetchLiveWeather(force);
      if (myGen !== weatherRenderGen || !slot.isConnected) return;
      currentState.loading = false;
      currentState.error = '';
      currentState.weather = data;
      currentState.locQuery = data.locationName || currentState.locQuery;
      currentState.profile = getHorseRugProfile(horse.id);
      paintBody();
    } catch (err) {
      if (myGen !== weatherRenderGen || !slot.isConnected) return;
      currentState.loading = false;
      currentState.weather = null;
      currentState.error = err.message || 'Live weather unavailable offline.';
      currentState.profile = getHorseRugProfile(horse.id);
      paintBody();
    }
  };

  refreshWeather(false);
}

export function renderDashboard(container, app) {
  const horse = getActiveHorse();
  if (!horse) {
    container.innerHTML = `
      <div class="card" style="text-align:center;padding:44px 24px;margin-bottom:24px;">
        <div class="dropzone-icon" style="margin:0 auto 14px;width:54px;height:54px;">${icon('heart')}</div>
        <h1 style="font-size:1.55rem;margin-bottom:8px;">Welcome to EquiCare</h1>
        <p style="color:var(--text-muted);max-width:440px;margin:0 auto 20px;font-size:0.93rem;">
          You don’t have any horse profiles right now. Add your horse to track vaccines, hooves, worming, health checks, and movement videos.
        </p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="empty-add-horse-btn">${icon('plus')} Add Your Horse</button>
          <button type="button" class="btn btn-secondary" id="empty-load-sample-btn">Load Sample Horse (Willow)</button>
        </div>
      </div>

      <div class="section-heading">
        <h2>Learn &amp; Reference</h2>
      </div>
      <div class="grid-2">
        <div class="card card-interactive" data-nav="feed" style="display:flex;align-items:center;gap:14px;padding:16px 18px;">
          <div class="ai-feature-icon green" style="flex-shrink:0;">${icon('wheat')}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:1rem;">Feed &amp; Nutrition Guide</div>
            <p style="font-size:0.83rem;color:var(--text-muted);margin-top:2px;">Build a safe forage-first daily ration, check vitamins &amp; NZ pasture guides.</p>
          </div>
          <span style="color:var(--hunter);flex-shrink:0;">${icon('arrowRight')}</span>
        </div>
        <div class="card card-interactive" data-nav="ailments" style="display:flex;align-items:center;gap:14px;padding:16px 18px;">
          <div class="ai-feature-icon green" style="flex-shrink:0;">${icon('book')}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:1rem;">Equine Ailments Library</div>
            <p style="font-size:0.83rem;color:var(--text-muted);margin-top:2px;">Search ${EQUINE_AILMENTS.length} plain-English horse health guides &amp; care glossary.</p>
          </div>
          <span style="color:var(--hunter);flex-shrink:0;">${icon('arrowRight')}</span>
        </div>
      </div>
    `;
    container.querySelector('#empty-add-horse-btn')?.addEventListener('click', () => app.openHorseModal());
    container.querySelector('#empty-load-sample-btn')?.addEventListener('click', () => {
      resetToSampleData();
      app.toast('Sample horse (Willow) loaded.');
    });
    container.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => app.navigate(el.dataset.nav));
    });
    return;
  }

  const state = getState();
  const careRecords = getHorseCareRecords(horse.id);
  const gaitHistory = state.gaitAnalyses.filter((g) => g.horseId === horse.id);
  const woundHistory = state.woundAssessments.filter((w) => w.horseId === horse.id);
  const otherOverdue = getOtherHorsesOverdueSummary(horse.id);
  const trends = getHorseHealthTrends(horse.id);

  // Inspect core schedules + any scheduled vet follow-ups
  const missingCategories = [];
  const alerts = [];
  for (const cat of CORE_CARE_CATEGORIES) {
    if (!getActiveSchedulesForCategory(cat.id, horse.id).length) {
      missingCategories.push(cat);
    }
  }
  for (const rec of getAllActiveScheduledRecords(horse.id)) {
    const status = getDueStatus(rec.nextDueDate);
    if (status.key === 'overdue' || status.key === 'due-soon') {
      alerts.push({ cat: getCategoryMeta(rec.category), rec, status });
    }
  }
  const cleanVetPhone = sanitizePhoneHref(horse.vetPhone);
  const cleanFarrierPhone = sanitizePhoneHref(horse.farrierPhone);

  const initials = (horse.name || 'H')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const safeAvatar = safeImageUrl(horse.avatarDataUrl);

  // Only show a callout when something actually needs attention or setup
  const statusBannerHtml = alerts.length
    ? `<div class="callout ${alerts.some((a) => a.status.key === 'overdue') ? 'callout-danger' : 'callout-warn'}" style="margin-top:18px;">
        ${icon('alert')}
        <div style="flex:1;">
          <strong>Care Reminders for ${escapeHtml(horse.name)}</strong>
          <div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:8px;">
            ${alerts
              .map(
                ({ cat, status }) =>
                  `<span><strong>${escapeHtml(cat.shortLabel)}:</strong> ${escapeHtml(status.label)}</span>`
              )
              .join(' · ')}
          </div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-nav="care">View Schedule</button>
      </div>`
    : missingCategories.length > 0
    ? `<div class="callout callout-info" style="margin-top:18px;">
        ${icon('clock')}
        <div style="flex:1;">
          <strong>Finish setting up ${escapeHtml(horse.name)}’s care schedule:</strong>
          Log your last ${missingCategories.map((c) => c.shortLabel.toLowerCase()).join(', ')} dates so EquiCare can calculate reminders automatically.
        </div>
        <button type="button" class="btn btn-secondary btn-sm" data-nav="care">Set Up</button>
      </div>`
    : '';

  container.innerHTML = `
    <section class="horse-hero">
      <div class="horse-hero-left">
        <button type="button" class="horse-avatar horse-avatar-btn" data-action="edit-horse" title="Add or change ${escapeHtml(horse.name)}’s profile photo">
          ${safeAvatar ? `<img src="${safeAvatar}" alt="${escapeHtml(horse.name)}" />` : escapeHtml(initials)}
          <span class="horse-avatar-cam" aria-hidden="true">${icon('camera')}</span>
        </button>
        <div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h1>${escapeHtml(horse.name)}</h1>
            ${
              horse.isSample
                ? `<span class="badge" style="background:rgba(255,255,255,0.18);color:#fbf8f3;">Sample Horse</span>
                   <button type="button" class="btn btn-hero-glass btn-sm" data-action="add-horse" style="padding:4px 10px;font-size:0.75rem;">+ Add Your Horse</button>`
                : ''
            }
          </div>
          <div class="horse-meta">
            ${horse.breed ? `<span>${escapeHtml(horse.breed)}</span>` : ''}
            ${horse.age ? `<span>• ${escapeHtml(horse.age)}</span>` : ''}
            ${horse.sex ? `<span>• ${escapeHtml(horse.sex)}</span>` : ''}
            ${horse.height ? `<span title="hh = hands high (1 hand = 10.16 cm)">• ${escapeHtml(horse.height)}</span>` : ''}
            ${horse.color ? `<span>• ${escapeHtml(horse.color)}</span>` : ''}
          </div>
          ${
            horse.notes
              ? `<p style="font-size:0.81rem;opacity:0.86;margin-top:6px;max-width:560px;line-height:1.4;">${escapeHtml(horse.notes)}</p>`
              : ''
          }
          <div class="horse-contacts">
            ${
              cleanVetPhone
                ? `<a class="contact-chip" href="tel:${escapeHtml(cleanVetPhone)}">${icon('phone')} Vet: ${escapeHtml(horse.vetName || horse.vetPhone)}</a>`
                : ''
            }
            ${
              cleanFarrierPhone
                ? `<a class="contact-chip" href="tel:${escapeHtml(cleanFarrierPhone)}">${icon('hoof')} Farrier: ${escapeHtml(horse.farrierName || horse.farrierPhone)}</a>`
                : ''
            }
          </div>
        </div>
      </div>

      <div class="horse-hero-actions">
        <button type="button" class="btn btn-hero-light" data-action="quick-add-care">
          ${icon('plus')} Log Care
        </button>
        <button type="button" class="btn btn-hero-glass" data-action="edit-horse">
          ${icon('edit')} Edit Profile
        </button>
      </div>
    </section>

    ${statusBannerHtml}

    ${
      otherOverdue.length
        ? `<div class="callout callout-info" style="margin-top:12px;padding:10px 14px;font-size:0.83rem;align-items:center;">
            ${icon('clock')}
            <div style="flex:1;">
              <strong>Also overdue on your other horses:</strong>
              ${otherOverdue
                .map(
                  (o) =>
                    `<button type="button" class="zone-pill" style="margin-left:6px;" data-switch-horse="${escapeHtml(o.horse.id)}">${escapeHtml(o.horse.name)} (${escapeHtml(o.items.join(', '))})</button>`
                )
                .join('')}
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-nav="herd">All Horses</button>
          </div>`
        : ''
    }

    ${
      trends.length
        ? `<div class="callout callout-info" style="margin-top:12px;padding:10px 14px;font-size:0.83rem;">
            ${icon('heart')}
            <div><strong>Health Trend:</strong> ${escapeHtml(trends[0])}</div>
          </div>`
        : ''
    }

    <div id="weather-rug-card-slot"></div>

    <div class="section-heading">
      <h2>Core Care Schedule</h2>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary btn-sm" data-action="weekly-checkin">${icon('heart')} Weekly Check-In</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="open-timeline">Open Timeline ${icon('arrowRight')}</button>
      </div>
    </div>

    <div class="grid-4">
      ${CORE_CARE_CATEGORIES.map((cat) => {
        const schedules = getActiveSchedulesForCategory(cat.id, horse.id);
        const latest = schedules[0] || null;
        const status = getDueStatus(latest?.nextDueDate);
        return `
          <article class="pillar-card">
            <div class="pillar-top">
              <div class="pillar-icon">${icon(cat.icon)}</div>
              <span class="badge ${status.badgeClass}">${escapeHtml(status.label)}</span>
            </div>
            <div class="pillar-title" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span>${escapeHtml(cat.label)}</span>
              <button
                type="button"
                class="info-q-btn"
                data-care-info="${escapeHtml(cat.id)}"
                title="About ${escapeHtml(cat.label)}"
                aria-label="Learn about ${escapeHtml(cat.label)}"
              >${icon('info')}</button>
            </div>
            <div class="pillar-dates">
              <span>Last done: <strong>${latest ? formatDate(latest.date) : 'Not logged'}</strong></span>
              <span>Next due: <strong>${latest?.nextDueDate ? formatDate(latest.nextDueDate) : '—'}</strong></span>
            </div>
            <div class="pillar-footer">
              <span style="font-size:0.76rem;color:var(--text-light);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                ${latest ? escapeHtml(latest.title) : formatIntervalHuman(cat.defaultIntervalDays)}
              </span>
              <button type="button" class="btn btn-secondary btn-sm" data-log-cat="${escapeHtml(cat.id)}">
                Log
              </button>
            </div>
          </article>
        `;
      }).join('')}
    </div>

    <div class="section-heading">
      <h2>Recent Activity</h2>
    </div>

    <div class="split-layout">
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;gap:8px;flex-wrap:wrap;">
          <h3 style="font-size:1.06rem;">Latest Care Records</h3>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-ghost btn-sm" data-action="print-report">${icon('download')} PDF Report</button>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="care">See All</button>
          </div>
        </div>
        ${
          careRecords.length
            ? `<div class="record-list">
                ${careRecords
                  .slice(0, 4)
                  .map((rec) => {
                    const meta = getCategoryMeta(rec.category);
                    return `
                      <div class="record-row card-interactive" style="padding:12px;cursor:pointer;" data-edit-dash-care="${escapeHtml(rec.id)}">
                        <div class="record-main">
                          <div class="pillar-icon" style="width:34px;height:34px;flex-shrink:0;">${icon(meta.icon)}</div>
                          <div style="min-width:0;">
                            <div class="record-title">${escapeHtml(rec.title)}</div>
                            <div class="record-meta">${escapeHtml(meta.shortLabel)} • ${formatDate(rec.date)}${rec.provider ? ` • ${escapeHtml(rec.provider)}` : ''}</div>
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : `<p style="color:var(--text-muted);font-size:0.9rem;">No care records yet. Tap “Log Care” above to get started.</p>`
        }
      </div>

      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <h3 style="font-size:1.06rem;">Saved Gait &amp; Symptom Checks</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="wounds">New Check</button>
        </div>
        ${
          gaitHistory.length || woundHistory.length
            ? `<div class="record-list">
                ${[
                  ...gaitHistory.map((g) => ({
                    type: 'gait',
                    id: g.id,
                    createdAt: g.createdAt,
                    title: g.result.summaryTitle,
                    badge:
                      g.result.observationLevel === 'even'
                        ? 'Even stride'
                        : g.result.observationLevel === 'subtle'
                        ? 'Worth watching'
                        : g.result.observationLevel === 'clear'
                        ? 'Vet check'
                        : g.result.observationLevel === 'unclear'
                        ? 'Clip unclear'
                        : 'Slow-Mo Log',
                  })),
                  ...woundHistory.map((w) => ({
                    type: 'wounds',
                    id: w.id,
                    createdAt: w.createdAt,
                    title: w.result.headline,
                    badge: w.intake.location || 'Check',
                  })),
                ]
                  .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
                  .slice(0, 4)
                  .map(
                    (item) => `
                    <div class="record-row" style="padding:11px;cursor:pointer;" data-open-report="${item.type}:${escapeHtml(item.id)}">
                      <div class="record-main" style="align-items:center;">
                        <div class="pillar-icon" style="width:32px;height:32px;">${icon(item.type === 'gait' ? 'video' : 'stethoscope')}</div>
                        <div>
                          <div class="record-title" style="font-size:0.88rem;">${escapeHtml(item.title)}</div>
                          <div class="record-meta">${formatDateTime(item.createdAt)}</div>
                        </div>
                      </div>
                      <span class="badge badge-neutral">${escapeHtml(item.badge)}</span>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
            : `<p style="color:var(--text-muted);font-size:0.88rem;">Saved gait video checks and symptom checks appear here—tap any item to reopen it.</p>`
        }
      </div>
    </div>

    <div class="section-heading">
      <h2>Health Tools &amp; Guides</h2>
    </div>

    <div class="quick-tools-strip">
      <button type="button" class="quick-tool-tile" data-nav="assistant">
        <div class="ai-feature-icon green" style="width:36px;height:36px;">${icon('sparkles')}</div>
        <div class="quick-tool-text">
          <strong>Ask EquiCare AI</strong>
          <span>Tailored Q&amp;A · ${EQUINE_AILMENTS.length} guides</span>
        </div>
      </button>

      <button type="button" class="quick-tool-tile" data-nav="wounds">
        <div class="ai-feature-icon saddle" style="width:36px;height:36px;">${icon('stethoscope')}</div>
        <div class="quick-tool-text">
          <strong>Symptom Checker</strong>
          <span>${woundHistory.length} saved check${woundHistory.length === 1 ? '' : 's'}</span>
        </div>
      </button>

      <button type="button" class="quick-tool-tile" data-nav="gait">
        <div class="ai-feature-icon green" style="width:36px;height:36px;">${icon('video')}</div>
        <div class="quick-tool-text">
          <strong>Gait &amp; Movement Video</strong>
          <span>${gaitHistory.length} saved check${gaitHistory.length === 1 ? '' : 's'}</span>
        </div>
      </button>

      <button type="button" class="quick-tool-tile" data-nav="feed">
        <div class="ai-feature-icon green" style="width:36px;height:36px;">${icon('wheat')}</div>
        <div class="quick-tool-text">
          <strong>Feed &amp; Nutrition</strong>
          <span>Forage guide &amp; NZ pasture</span>
        </div>
      </button>

      <button type="button" class="quick-tool-tile" data-nav="ailments">
        <div class="ai-feature-icon green" style="width:36px;height:36px;">${icon('book')}</div>
        <div class="quick-tool-text">
          <strong>Ailments Library</strong>
          <span>${EQUINE_AILMENTS.length} plain-English guides</span>
        </div>
      </button>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      if (el.dataset.nav === 'care') {
        app.openCareCategory('all');
      } else {
        app.navigate(el.dataset.nav);
      }
    });
  });

  container.querySelectorAll('[data-open-report]').forEach((el) => {
    el.addEventListener('click', () => {
      const [nav, itemId] = el.dataset.openReport.split(':');
      app.openSavedCheck(nav, itemId);
    });
  });

  container.querySelectorAll('[data-care-info]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      app.openCareInfoModal(btn.dataset.careInfo);
    });
  });

  container.querySelectorAll('[data-log-cat]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const catId = btn.dataset.logCat;
      const meta = getCategoryMeta(catId);
      const latest = getMostUrgentRecordForCategory(catId, horse.id);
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

  container.querySelector('[data-action="quick-add-care"]')?.addEventListener('click', () => app.openCareModal());
  container.querySelector('[data-action="weekly-checkin"]')?.addEventListener('click', () => app.openWeeklyCheckinModal());
  container.querySelector('[data-action="open-timeline"]')?.addEventListener('click', () => app.openCareTimeline());
  container.querySelector('[data-action="print-report"]')?.addEventListener('click', () => app.openHealthReport());
  container.querySelector('[data-action="add-horse"]')?.addEventListener('click', () => app.openHorseModal());
  container.querySelectorAll('[data-action="edit-horse"]').forEach((btn) => {
    btn.addEventListener('click', () => app.openHorseModal(horse));
  });
  container.querySelectorAll('[data-switch-horse]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveHorse(btn.dataset.switchHorse);
      app.openCareCategory('all');
    });
  });

  container.querySelectorAll('[data-edit-dash-care]').forEach((el) => {
    el.addEventListener('click', () => {
      const rec = careRecords.find((r) => r.id === el.dataset.editDashCare);
      if (rec) app.openCareModal(rec);
    });
  });

  mountWeatherCard(container.querySelector('#weather-rug-card-slot'), horse, app);
}
