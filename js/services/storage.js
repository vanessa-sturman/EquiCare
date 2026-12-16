import { CARE_CATEGORIES, createSeedData, getCategoryMeta } from '../data/seedData.js';
import { daysBetween, formatDate, generateId, isSafeImageUrl, isoToLocalDate, sanitizeCost, todayISO } from '../utils/dates.js';

const STORAGE_KEY = 'equicare_app_state_v2';
const LEGACY_KEY = 'equicare_app_state_v1';
const ACTIVE_HORSE_KEY = 'equicare_local_active_horse';
const RECOVERY_KEY = 'equicare_corrupt_backup';

const listeners = new Set();
let errorHandler = null;
let serverVersion = 0;
let syncQueue = Promise.resolve();
let hubInitialized = false;

let aiStatus = {
  configured: false,
  model: 'gemini-3.5-flash-lite',
  keyPreview: '',
  authorized: true,
};

let hubStatus = {
  connected: false,
  needsPairing: false,
  lastSavedAt: '',
  lastError: '',
};

function isValidISODate(str) {
  return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str);
}

function sanitizeHorse(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('horse');
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Unnamed Horse';
  return {
    id,
    name,
    breed: String(raw.breed || ''),
    age: String(raw.age || ''),
    sex: String(raw.sex || 'Mare'),
    color: String(raw.color || ''),
    height: String(raw.height || ''),
    microchip: String(raw.microchip || ''),
    vetName: String(raw.vetName || ''),
    vetPhone: String(raw.vetPhone || ''),
    farrierName: String(raw.farrierName || ''),
    farrierPhone: String(raw.farrierPhone || ''),
    notes: String(raw.notes || ''),
    avatarDataUrl: isSafeImageUrl(raw.avatarDataUrl) ? raw.avatarDataUrl.trim() : '',
    isSample: Boolean(raw.isSample),
  };
}

function sanitizeCareRecord(raw, fallbackHorseId) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim();
  if (!title) return null;
  const rawDate = String(raw.date || '').trim();
  const rawNext = String(raw.nextDueDate || '').trim();
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('rec'),
    horseId: typeof raw.horseId === 'string' && raw.horseId.trim() ? raw.horseId.trim() : fallbackHorseId,
    category: String(raw.category || 'vet'),
    title,
    date: isValidISODate(rawDate) ? rawDate : todayISO(),
    nextDueDate: isValidISODate(rawNext) ? rawNext : '',
    intervalDays: Number.isFinite(Number(raw.intervalDays)) ? Math.max(0, Number(raw.intervalDays)) : 0,
    provider: String(raw.provider || ''),
    cost: sanitizeCost(raw.cost || ''),
    notes: String(raw.notes || ''),
  };
}

function mapLegacyGradeToObservation(mode, grade, rawObsLevel, rawObsLabel) {
  if (rawObsLevel && ['even', 'subtle', 'clear', 'unclear'].includes(rawObsLevel)) {
    return {
      observationLevel: rawObsLevel,
      observationLabel:
        rawObsLabel ||
        (rawObsLevel === 'even'
          ? 'No clear unevenness seen'
          : rawObsLevel === 'subtle'
          ? 'Subtle unevenness — worth watching'
          : rawObsLevel === 'clear'
          ? 'Clear unevenness — book a vet check'
          : 'Clip unclear — try refilming'),
    };
  }
  if (mode !== 'gemini' || grade === null) {
    return { observationLevel: 'manual', observationLabel: 'Owner slow-motion log' };
  }
  if (grade >= 3) return { observationLevel: 'clear', observationLabel: 'Clear unevenness — book a vet check' };
  if (grade >= 1) return { observationLevel: 'subtle', observationLabel: 'Subtle unevenness — worth watching' };
  return { observationLevel: 'even', observationLabel: 'No clear unevenness seen' };
}

function sanitizeCheckinItem(raw, fallbackHorseId) {
  if (!raw || typeof raw !== 'object') return null;
  const pick = (v) => (['normal', 'watch', 'off'].includes(v) ? v : 'normal');
  const wNum = Number(raw.weightKg);
  const weightKg = Number.isFinite(wNum) && wNum >= 100 && wNum <= 1100 ? Math.round(wNum) : null;
  const bcsNum = Number(raw.bcs);
  const bcs = Number.isFinite(bcsNum) && bcsNum >= 1 && bcsNum <= 9 ? Math.round(bcsNum * 2) / 2 : null;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('chk'),
    horseId: typeof raw.horseId === 'string' && raw.horseId.trim() ? raw.horseId.trim() : fallbackHorseId,
    date: isoToLocalDate(raw.date) || todayISO(),
    createdAt: String(raw.createdAt || new Date().toISOString()),
    appetite: pick(raw.appetite),
    drinking: pick(raw.drinking),
    manure: pick(raw.manure),
    legsLumps: pick(raw.legsLumps),
    movement: pick(raw.movement),
    weightKg,
    bcs,
    notes: String(raw.notes || '').trim(),
  };
}

function sanitizeGaitItem(raw, fallbackHorseId) {
  if (!raw || typeof raw !== 'object' || !raw.result || typeof raw.result !== 'object') return null;
  const mode = String(raw.result.mode || 'manual');
  const rawGrade = raw.result.aaepGrade;
  const grade =
    mode === 'manual' || rawGrade === null || rawGrade === undefined || rawGrade === ''
      ? null
      : Math.max(0, Math.min(5, Number(rawGrade) || 0));
  const obs = mapLegacyGradeToObservation(mode, grade, raw.result.observationLevel, raw.result.observationLabel);

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('gait'),
    horseId: typeof raw.horseId === 'string' && raw.horseId.trim() ? raw.horseId.trim() : fallbackHorseId,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    fileName: String(raw.fileName || 'Movement clip'),
    context: {
      gait: String(raw.context?.gait || 'Trot'),
      surface: String(raw.context?.surface || ''),
      notes: String(raw.context?.notes || ''),
      rhythmSymmetry: raw.context?.rhythmSymmetry || null,
    },
    result: {
      mode,
      summaryTitle: String(raw.result.summaryTitle || 'Movement Observation'),
      observationLevel: obs.observationLevel,
      observationLabel: obs.observationLabel,
      aaepGrade: grade,
      aaepLabel: String(raw.result.aaepLabel || ''),
      confidence: String(raw.result.confidence || 'Moderate'),
      suspectedLimb: String(raw.result.suspectedLimb || 'None obvious'),
      urgency: ['routine', 'vet-soon', 'urgent'].includes(raw.result.urgency) ? raw.result.urgency : 'routine',
      urgencyLabel: String(raw.result.urgencyLabel || 'Routine Monitoring'),
      observations: Array.isArray(raw.result.observations) ? raw.result.observations.map(String) : [],
      possibleCauses: Array.isArray(raw.result.possibleCauses) ? raw.result.possibleCauses.map(String) : [],
      nextSteps: Array.isArray(raw.result.nextSteps) ? raw.result.nextSteps.map(String) : [],
      filmingFeedback: String(raw.result.filmingFeedback || ''),
      vetNote: String(raw.result.vetNote || ''),
      safetyOverrideReason: String(raw.result.safetyOverrideReason || ''),
    },
  };
}

function sanitizeWoundItem(raw, fallbackHorseId) {
  if (!raw || typeof raw !== 'object' || !raw.result || typeof raw.result !== 'object') return null;
  const mediaUrl = isSafeImageUrl(raw.mediaUrl)
    ? raw.mediaUrl.trim()
    : isSafeImageUrl(raw.thumbDataUrl)
    ? raw.thumbDataUrl.trim()
    : '';
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('wound'),
    horseId: typeof raw.horseId === 'string' && raw.horseId.trim() ? raw.horseId.trim() : fallbackHorseId,
    createdAt: String(raw.createdAt || new Date().toISOString()),
    mediaUrl,
    comparedWithId: String(raw.comparedWithId || ''),
    intake: {
      issueType: String(raw.intake?.issueType || ''),
      location: String(raw.intake?.location || ''),
      quickChecks:
        raw.intake?.quickChecks && typeof raw.intake.quickChecks === 'object'
          ? {
              weightBearing: String(raw.intake.quickChecks.weightBearing || ''),
              brightAndEating: String(raw.intake.quickChecks.brightAndEating || ''),
              noHeavyBleeding: String(raw.intake.quickChecks.noHeavyBleeding || ''),
              surfaceOnly: String(raw.intake.quickChecks.surfaceOnly || ''),
            }
          : {},
      signs: Array.isArray(raw.intake?.signs) ? raw.intake.signs.map(String) : [],
      description: String(raw.intake?.description || ''),
    },
    result: {
      mode: String(raw.result.mode || 'offline-triage'),
      headline: String(raw.result.headline || 'Lump & Wound Triage'),
      urgency: ['routine', 'vet-soon', 'emergency'].includes(raw.result.urgency) ? raw.result.urgency : 'vet-soon',
      urgencyLabel: String(raw.result.urgencyLabel || 'Vet Review Advised'),
      visualFindings: String(raw.result.visualFindings || ''),
      possibleConditions: Array.isArray(raw.result.possibleConditions)
        ? raw.result.possibleConditions
            .filter((c) => c && typeof c === 'object')
            .map((c) => ({
              name: String(c.name || 'Condition'),
              likelihood: String(c.likelihood || 'Possible'),
              reason: String(c.reason || ''),
              relatedAilmentId: String(c.relatedAilmentId || ''),
            }))
        : [],
      safeFirstAid: Array.isArray(raw.result.safeFirstAid) ? raw.result.safeFirstAid.map(String) : [],
      avoidDoing: Array.isArray(raw.result.avoidDoing) ? raw.result.avoidDoing.map(String) : [],
      monitoringPlan: Array.isArray(raw.result.monitoringPlan) ? raw.result.monitoringPlan.map(String) : [],
      targetedBarnChecks: Array.isArray(raw.result.targetedBarnChecks)
        ? raw.result.targetedBarnChecks.map(String)
        : [],
      vetBrief: String(raw.result.vetBrief || ''),
      safetyOverrideReason: String(raw.result.safetyOverrideReason || ''),
    },
  };
}

function readLegacyLocalJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function sanitizeWeatherPlacePref(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || raw.displayName || '').trim().slice(0, 80);
  if (!name) return null;
  const parseC = (v) => {
    if (v === null || v === undefined || typeof v === 'boolean' || String(v).trim() === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  return {
    name: name.split(',')[0].trim() || name,
    displayName: String(raw.displayName || name).trim().slice(0, 120),
    lat: parseC(raw.lat),
    lon: parseC(raw.lon),
  };
}

function sanitizePreferences(rawPrefs, horseIds) {
  const src = rawPrefs && typeof rawPrefs === 'object' ? rawPrefs : {};

  // Auto-migrate legacy per-device localStorage prefs once if state.preferences is empty
  let weatherPlace = sanitizeWeatherPlacePref(src.weatherPlace);
  if (!weatherPlace && !rawPrefs) {
    const legacyPlace = readLegacyLocalJson('equicare_weather_place_v1');
    const legacyName = (() => {
      try {
        return localStorage.getItem('equicare_weather_location_v1') || '';
      } catch {
        return '';
      }
    })();
    weatherPlace = sanitizeWeatherPlacePref(legacyPlace || (legacyName ? { name: legacyName, displayName: legacyName } : null));
  }

  const rawRugs = (src.rugProfiles && typeof src.rugProfiles === 'object' ? src.rugProfiles : null) || (!rawPrefs ? readLegacyLocalJson('equicare_rug_profiles_v1') : null) || {};
  const rugProfiles = {};
  Object.entries(rawRugs).forEach(([hId, prof]) => {
    if (!horseIds.has(hId) || !prof || typeof prof !== 'object') return;
    rugProfiles[hId] = {
      coat: String(prof.coat || 'natural'),
      shelter: String(prof.shelter || 'trees'),
    };
  });

  const rawFeeds = (src.feedPrefs && typeof src.feedPrefs === 'object' ? src.feedPrefs : null) || (!rawPrefs ? readLegacyLocalJson('equicare_feed_prefs_v1') : null) || {};
  const feedPrefs = {};
  Object.entries(rawFeeds).forEach(([hId, fp]) => {
    if (!horseIds.has(hId) || !fp || typeof fp !== 'object') return;
    const w = Number(fp.weightKg);
    feedPrefs[hId] = {
      weightKg: Number.isFinite(w) && w >= 100 && w <= 1100 ? Math.round(w) : null,
      bcs: String(fp.bcs || 'ideal'),
      workload: String(fp.workload || 'light'),
      sensitivity: String(fp.sensitivity || 'none'),
    };
  });

  // Clean up migrated legacy preference keys so resetToSampleData() never re-imports stale values
  if (!rawPrefs) {
    try {
      localStorage.removeItem('equicare_weather_place_v1');
      localStorage.removeItem('equicare_weather_location_v1');
      localStorage.removeItem('equicare_rug_profiles_v1');
      localStorage.removeItem('equicare_feed_prefs_v1');
    } catch {
      // ignore
    }
  }

  return { weatherPlace, rugProfiles, feedPrefs };
}

function normalizeState(raw) {
  const seed = createSeedData();
  const hasExplicitList = Array.isArray(raw?.horses);
  const horses = hasExplicitList ? raw.horses.map(sanitizeHorse).filter(Boolean) : [];
  const validHorses = hasExplicitList ? horses : seed.horses;
  const horseIds = new Set(validHorses.map((h) => h.id));

  // Keep activeHorseId local to this device so switching horses on laptop never clobbers phone state
  const localSelected = localStorage.getItem(ACTIVE_HORSE_KEY);
  const activeHorseId = horseIds.has(localSelected)
    ? localSelected
    : horseIds.has(raw?.activeHorseId)
    ? raw.activeHorseId
    : validHorses[0]?.id || '';

  const careRecords = (Array.isArray(raw?.careRecords) ? raw.careRecords : [])
    .map((r) => sanitizeCareRecord(r, activeHorseId))
    .filter((r) => r && horseIds.has(r.horseId))
    .map((r) => (r.category === 'vitals' || r.category === 'feed' ? { ...r, category: 'vet' } : r));

  const gaitAnalyses = (Array.isArray(raw?.gaitAnalyses) ? raw.gaitAnalyses : [])
    .map((g) => sanitizeGaitItem(g, activeHorseId))
    .filter((g) => g && horseIds.has(g.horseId))
    .slice(0, 60);

  const woundAssessments = (Array.isArray(raw?.woundAssessments) ? raw.woundAssessments : [])
    .map((w) => sanitizeWoundItem(w, activeHorseId))
    .filter((w) => w && horseIds.has(w.horseId))
    .slice(0, 60);

  const healthCheckins = (Array.isArray(raw?.healthCheckins) ? raw.healthCheckins : [])
    .map((c) => sanitizeCheckinItem(c, activeHorseId))
    .filter((c) => c && horseIds.has(c.horseId))
    .slice(0, 200);

  const preferences = sanitizePreferences(raw?.preferences, horseIds);

  return {
    activeHorseId,
    horses: validHorses,
    careRecords,
    gaitAnalyses,
    woundAssessments,
    healthCheckins,
    preferences,
  };
}

function loadLocalFallback() {
  const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
  if (!raw) return createSeedData();
  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    try {
      localStorage.setItem(RECOVERY_KEY, raw);
    } catch {
      // ignore
    }
    notifyError('Local browser cache looked corrupted — saved a recovery copy and loaded defaults.');
    return createSeedData();
  }
}

let state = loadLocalFallback();

function notify() {
  listeners.forEach((fn) => fn(state));
}

function notifyError(msg) {
  hubStatus.lastError = msg;
  if (errorHandler) errorHandler(msg);
}

export function setStorageErrorHandler(fn) {
  errorHandler = fn;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function getAIStatus() {
  return aiStatus;
}

export function getHubStatus() {
  return hubStatus;
}

const BROWSER_GEMINI_KEY = 'equicare_browser_gemini_key_v1';

export function isStaticHosted() {
  const host = (window.location?.hostname || '').toLowerCase();
  return host.endsWith('.github.io') || window.location?.protocol === 'file:';
}

export function maskGeminiKey(key = '') {
  const clean = String(key || '').trim();
  if (!clean) return '';
  if (clean.length <= 10) return '••••';
  return `${clean.slice(0, 6)}…${clean.slice(-4)}`;
}

export function getBrowserGeminiKey() {
  try {
    return (localStorage.getItem(BROWSER_GEMINI_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setBrowserGeminiKey(key = '') {
  const clean = String(key || '')
    .trim()
    .replace(/^["'`]+|["'`,;\s]+$/g, '')
    .trim();
  try {
    if (clean) localStorage.setItem(BROWSER_GEMINI_KEY, clean);
    else localStorage.removeItem(BROWSER_GEMINI_KEY);
  } catch {
    // ignore
  }
  aiStatus = {
    configured: Boolean(clean),
    model: 'gemini-3.5-flash-lite',
    keyPreview: maskGeminiKey(clean),
    authorized: true,
  };
  notify();
  return aiStatus;
}

export async function refreshAIStatus() {
  if (isStaticHosted()) {
    const key = getBrowserGeminiKey();
    aiStatus = {
      configured: Boolean(key),
      model: 'gemini-3.5-flash-lite',
      keyPreview: maskGeminiKey(key),
      authorized: true,
    };
    notify();
    return aiStatus;
  }
  try {
    const res = await fetch('/api/ai/status', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      aiStatus = {
        configured: Boolean(data.configured),
        model: data.model || 'gemini-3.5-flash-lite',
        keyPreview: data.keyPreview || '',
        authorized: Boolean(data.authorized),
      };
      notify();
    }
  } catch {
    // ignore offline
  }
  return aiStatus;
}

export async function refreshStateFromHub(forceNotify = false) {
  if (isStaticHosted()) {
    hubStatus = { ...hubStatus, connected: false, needsPairing: false, lastError: '' };
    return;
  }
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (res.status === 401) {
      const changed = !hubStatus.needsPairing;
      hubStatus = { ...hubStatus, connected: true, needsPairing: true };
      if (changed || forceNotify) notify();
      return;
    }
    if (res.ok) {
      const data = await res.json();
      const prevNeedsPair = hubStatus.needsPairing;
      hubStatus = { ...hubStatus, connected: true, needsPairing: false, lastError: '' };
      if (data.empty) {
        serverVersion = 0;
        hubInitialized = true;
        await enqueueHubPush(state);
        notify();
      } else if (data.state) {
        const nextVer = Number(data.version || 1);
        const changed = !hubInitialized || nextVer !== serverVersion || prevNeedsPair;
        serverVersion = nextVer;
        hubInitialized = true;
        if (changed) {
          state = normalizeState(data.state);
          saveLocalCache(state);
          hubStatus.lastSavedAt = data.updatedAt || new Date().toISOString();
          notify();
        } else if (forceNotify) {
          notify();
        }
      }
    }
  } catch {
    hubStatus = { ...hubStatus, connected: false };
  }
}

export async function initStorage() {
  if (isStaticHosted()) {
    hubStatus = { ...hubStatus, connected: false, needsPairing: false, lastError: '' };
    await refreshAIStatus();
    return;
  }
  await refreshStateFromHub();
  await refreshAIStatus();

  // Pull fresh state whenever returning to tab so laptop & phone stay seamlessly synced
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      refreshStateFromHub();
    }
  });
}

export async function pairWithPin(pin) {
  const res = await fetch('/api/auth/pair', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Pairing failed.');
  }
  hubStatus.needsPairing = false;
  await refreshStateFromHub();
  await refreshAIStatus();
  return true;
}

function saveLocalCache(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    return true;
  } catch {
    notifyError('Browser cache is full — records are still saved in SQLite on your PC hub.');
    return false;
  }
}

function enqueueHubPush(snapshot) {
  if (isStaticHosted()) return syncQueue;
  const payloadSnapshot = JSON.parse(JSON.stringify(snapshot));
  syncQueue = syncQueue.then(async () => {
    try {
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: payloadSnapshot,
          baseVersion: hubInitialized ? serverVersion : null,
        }),
      });
      if (res.status === 401) {
        hubStatus.needsPairing = true;
        notify();
        return;
      }
      if (res.status === 409) {
        const conflict = await res.json().catch(() => ({}));
        if (conflict.state) {
          serverVersion = Number(conflict.version || serverVersion);
          state = normalizeState(conflict.state);
          saveLocalCache(state);
          notifyError('Another device updated records — refreshed to the latest data. Please re-apply your edit if needed.');
          notify();
        }
        return;
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        notifyError(`Could not save to SQLite hub: ${err.error || res.status}`);
        return;
      }
      const data = await res.json();
      serverVersion = Number(data.version || serverVersion + 1);
      hubInitialized = true;
      hubStatus = { ...hubStatus, connected: true, lastSavedAt: data.updatedAt || new Date().toISOString(), lastError: '' };
    } catch {
      notifyError('Could not reach the EquiCare Python hub — changes were cached in this browser only.');
    }
  });
  return syncQueue;
}

let silentSyncTimer = null;

function persist() {
  clearTimeout(silentSyncTimer);
  saveLocalCache(state);
  enqueueHubPush(state);
  notify();
}

function persistSilent() {
  saveLocalCache(state);
  clearTimeout(silentSyncTimer);
  silentSyncTimer = setTimeout(() => {
    enqueueHubPush(state);
  }, 250);
}

export function getWeatherPlacePref() {
  return state.preferences?.weatherPlace || null;
}

export function setWeatherPlacePref(place) {
  const sanitized = sanitizeWeatherPlacePref(place);
  state = {
    ...state,
    preferences: {
      ...(state.preferences || { weatherPlace: null, rugProfiles: {}, feedPrefs: {} }),
      weatherPlace: sanitized,
    },
  };
  persistSilent();
  return sanitized;
}

export function getRugProfilePref(horseId = state.activeHorseId) {
  return state.preferences?.rugProfiles?.[horseId] || null;
}

export function setRugProfilePref(horseId, profile) {
  if (!horseId || !profile) return;
  const prefs = state.preferences || { weatherPlace: null, rugProfiles: {}, feedPrefs: {} };
  state = {
    ...state,
    preferences: {
      ...prefs,
      rugProfiles: {
        ...(prefs.rugProfiles || {}),
        [horseId]: {
          coat: String(profile.coat || 'natural'),
          shelter: String(profile.shelter || 'trees'),
        },
      },
    },
  };
  persistSilent();
}

export function getFeedPrefs(horseId = state.activeHorseId) {
  return state.preferences?.feedPrefs?.[horseId] || null;
}

export function setFeedPrefs(horseId, fp) {
  if (!horseId || !fp) return;
  const prefs = state.preferences || { weatherPlace: null, rugProfiles: {}, feedPrefs: {} };
  const w = Number(fp.weightKg);
  state = {
    ...state,
    preferences: {
      ...prefs,
      feedPrefs: {
        ...(prefs.feedPrefs || {}),
        [horseId]: {
          weightKg: Number.isFinite(w) && w >= 100 && w <= 1100 ? Math.round(w) : null,
          bcs: String(fp.bcs || 'ideal'),
          workload: String(fp.workload || 'light'),
          sensitivity: String(fp.sensitivity || 'none'),
        },
      },
    },
  };
  persistSilent();
}

export async function uploadMediaImage(dataUrl) {
  if (!isSafeImageUrl(dataUrl)) {
    throw new Error('Invalid image format.');
  }
  if (isStaticHosted()) return dataUrl;
  try {
    const res = await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.url && isSafeImageUrl(data.url)) {
        return data.url;
      }
    }
  } catch {
    // Fallback to inline dataUrl if hub temporarily unreachable
  }
  return dataUrl;
}

export function deleteMediaFile(mediaUrl) {
  if (isStaticHosted() || typeof mediaUrl !== 'string' || !mediaUrl.startsWith('/media/')) return;
  fetch(mediaUrl, { method: 'DELETE' }).catch(() => {});
}

export function getActiveHorse() {
  return state.horses.find((h) => h.id === state.activeHorseId) || state.horses[0] || null;
}

export function setActiveHorse(horseId) {
  if (state.horses.some((h) => h.id === horseId)) {
    try {
      localStorage.setItem(ACTIVE_HORSE_KEY, horseId);
    } catch {
      // ignore
    }
    state = { ...state, activeHorseId: horseId };
    saveLocalCache(state);
    notify(); // Local device UI state only — never overwrites SQLite hub!
  }
}

export function upsertHorse(horseData) {
  const isEdit = Boolean(horseData.id && state.horses.some((h) => h.id === horseData.id));
  if (isEdit) {
    const prev = state.horses.find((h) => h.id === horseData.id);
    if (prev?.avatarDataUrl && prev.avatarDataUrl !== horseData.avatarDataUrl) {
      deleteMediaFile(prev.avatarDataUrl);
    }
    state = {
      ...state,
      horses: state.horses.map((h) =>
        h.id === horseData.id ? sanitizeHorse({ ...h, ...horseData, isSample: false }) : h
      ),
    };
  } else {
    const newHorse = sanitizeHorse({
      ...horseData,
      id: generateId('horse'),
      isSample: false,
    });
    try {
      localStorage.setItem(ACTIVE_HORSE_KEY, newHorse.id);
    } catch {
      // ignore
    }
    state = {
      ...state,
      horses: [...state.horses, newHorse],
      activeHorseId: newHorse.id,
    };
  }
  persist();
}

export function deleteHorse(horseId) {
  const target = state.horses.find((h) => h.id === horseId);
  if (!target) return false;
  if (target.avatarDataUrl) deleteMediaFile(target.avatarDataUrl);
  state.woundAssessments
    .filter((w) => w.horseId === horseId && w.mediaUrl)
    .forEach((w) => deleteMediaFile(w.mediaUrl));

  const remaining = state.horses.filter((h) => h.id !== horseId);
  const nextActive = state.activeHorseId === horseId ? remaining[0]?.id || '' : state.activeHorseId;
  try {
    if (nextActive) localStorage.setItem(ACTIVE_HORSE_KEY, nextActive);
    else localStorage.removeItem(ACTIVE_HORSE_KEY);
  } catch {
    // ignore
  }
  const prevPrefs = state.preferences || { weatherPlace: null, rugProfiles: {}, feedPrefs: {} };
  const nextRugs = { ...(prevPrefs.rugProfiles || {}) };
  const nextFeeds = { ...(prevPrefs.feedPrefs || {}) };
  delete nextRugs[horseId];
  delete nextFeeds[horseId];

  state = {
    ...state,
    horses: remaining,
    activeHorseId: nextActive,
    careRecords: state.careRecords.filter((r) => r.horseId !== horseId),
    gaitAnalyses: state.gaitAnalyses.filter((g) => g.horseId !== horseId),
    woundAssessments: state.woundAssessments.filter((w) => w.horseId !== horseId),
    healthCheckins: (state.healthCheckins || []).filter((c) => c.horseId !== horseId),
    preferences: { ...prevPrefs, rugProfiles: nextRugs, feedPrefs: nextFeeds },
  };
  persist();
  return true;
}

export function upsertCareRecord(record) {
  const sanitized = sanitizeCareRecord(record, record?.horseId || state.activeHorseId);
  if (!sanitized) return false;
  const isEdit = Boolean(record.id && state.careRecords.some((r) => r.id === record.id));
  if (isEdit) {
    state = {
      ...state,
      careRecords: state.careRecords.map((r) => (r.id === record.id ? sanitized : r)),
    };
  } else {
    state = {
      ...state,
      careRecords: [sanitized, ...state.careRecords],
    };
  }
  persist();
  return true;
}

export function upsertCareRecordsBatch(records) {
  const valid = (Array.isArray(records) ? records : [])
    .map((rec) => sanitizeCareRecord(rec, rec?.horseId || state.activeHorseId))
    .filter(Boolean);
  if (!valid.length) return 0;
  state = {
    ...state,
    careRecords: [...valid, ...state.careRecords],
  };
  persist();
  return valid.length;
}

export function deleteCareRecord(id) {
  state = {
    ...state,
    careRecords: state.careRecords.filter((r) => r.id !== id),
  };
  persist();
}

export function addGaitAnalysis(analysis) {
  const item = sanitizeGaitItem(
    {
      ...analysis,
      id: generateId('gait'),
      horseId: analysis.horseId || state.activeHorseId,
      createdAt: new Date().toISOString(),
    },
    state.activeHorseId
  );
  if (!item) return null;
  state = {
    ...state,
    gaitAnalyses: [item, ...state.gaitAnalyses].slice(0, 60),
  };
  persist();
  return item;
}

export function deleteGaitAnalysis(id) {
  state = {
    ...state,
    gaitAnalyses: state.gaitAnalyses.filter((g) => g.id !== id),
  };
  persist();
}

export function addWoundAssessment(assessment) {
  const item = sanitizeWoundItem(
    {
      ...assessment,
      id: generateId('wound'),
      horseId: assessment.horseId || state.activeHorseId,
      createdAt: new Date().toISOString(),
    },
    state.activeHorseId
  );
  if (!item) return null;
  const nextList = [item, ...state.woundAssessments];
  if (nextList.length > 60) {
    nextList.slice(60).forEach((evicted) => deleteMediaFile(evicted.mediaUrl));
  }
  state = {
    ...state,
    woundAssessments: nextList.slice(0, 60),
  };
  persist();
  return item;
}

export function deleteWoundAssessment(id) {
  const target = state.woundAssessments.find((w) => w.id === id);
  if (target?.mediaUrl) deleteMediaFile(target.mediaUrl);
  state = {
    ...state,
    woundAssessments: state.woundAssessments.filter((w) => w.id !== id),
  };
  persist();
}

export function addHealthCheckin(entry) {
  const item = sanitizeCheckinItem(
    {
      ...entry,
      id: generateId('chk'),
      horseId: entry.horseId || state.activeHorseId,
      createdAt: new Date().toISOString(),
    },
    state.activeHorseId
  );
  if (!item) return null;
  let nextPreferences = state.preferences || { weatherPlace: null, rugProfiles: {}, feedPrefs: {} };
  // Automatically sync newly logged Weekly Check-In weight into the Feed Guide preferences!
  if (Number.isFinite(item.weightKg)) {
    const prevFp = nextPreferences.feedPrefs?.[item.horseId] || {
      bcs: 'ideal',
      workload: 'light',
      sensitivity: 'none',
    };
    nextPreferences = {
      ...nextPreferences,
      feedPrefs: {
        ...(nextPreferences.feedPrefs || {}),
        [item.horseId]: { ...prevFp, weightKg: item.weightKg },
      },
    };
  }
  state = {
    ...state,
    healthCheckins: [item, ...(state.healthCheckins || [])].slice(0, 200),
    preferences: nextPreferences,
  };
  persist();
  return item;
}

export function deleteHealthCheckin(id) {
  state = {
    ...state,
    healthCheckins: (state.healthCheckins || []).filter((c) => c.id !== id),
  };
  persist();
}

export function getHorseCheckins(horseId = state.activeHorseId) {
  return (state.healthCheckins || [])
    .filter((c) => c.horseId === horseId)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export function getHorseHealthTrends(horseId = state.activeHorseId) {
  const checkins = getHorseCheckins(horseId);
  const trends = [];

  // Weight trend across recent logged weights
  const withWeight = checkins.filter((c) => Number.isFinite(c.weightKg));
  if (withWeight.length >= 2) {
    const newest = withWeight[0];
    const older = withWeight[Math.min(withWeight.length - 1, 4)];
    const diff = newest.weightKg - older.weightKg;
    if (Math.abs(diff) >= 15) {
      trends.push(
        diff < 0
          ? `Weight trend: down ${Math.abs(diff)} kg since ${formatDate(older.date)} (${older.weightKg} kg → ${newest.weightKg} kg). Keep an eye on forage, teeth, and worming.`
          : `Weight trend: up ${diff} kg since ${formatDate(older.date)} (${older.weightKg} kg → ${newest.weightKg} kg). Watch pasture sugar if prone to laminitis.`
      );
    }
  }

  // Repeated flags in last 4 check-ins
  const recent = checkins.slice(0, 4);
  if (recent.length >= 2) {
    const legFlags = recent.filter((c) => c.legsLumps !== 'normal').length;
    const moveFlags = recent.filter((c) => c.movement !== 'normal').length;
    if (legFlags >= 2) {
      trends.push(`Legs / lumps flagged on ${legFlags} of the last ${recent.length} check-ins — worth mentioning to your vet or farrier.`);
    }
    if (moveFlags >= 2) {
      trends.push(`Movement comfort flagged on ${moveFlags} of the last ${recent.length} check-ins — consider a slow-mo gait check or vet exam.`);
    }
  }

  return trends;
}

export function getOtherHorsesOverdueSummary(activeHorseId = state.activeHorseId) {
  const today = todayISO();
  const out = [];
  for (const h of state.horses) {
    if (h.id === activeHorseId) continue;
    const overdueItems = getAllActiveScheduledRecords(h.id)
      .filter((rec) => rec.nextDueDate && rec.nextDueDate < today)
      .map((rec) => getCategoryMeta(rec.category).shortLabel);
    if (overdueItems.length) {
      out.push({ horse: h, items: Array.from(new Set(overdueItems)) });
    }
  }
  return out;
}

export function exportBackupJson() {
  const safeCopy = {
    ...state,
    exportedAt: new Date().toISOString(),
    app: 'EquiCare',
    version: 2,
  };
  return JSON.stringify(safeCopy, null, 2);
}

export function importBackupJson(jsonString) {
  const parsed = JSON.parse(jsonString);
  if (!parsed || !Array.isArray(parsed.horses) || !parsed.horses.length) {
    throw new Error('Invalid EquiCare backup file (no horse profiles found).');
  }
  state = normalizeState(parsed);
  persist();
}

export function resetToSampleData() {
  state.horses.forEach((h) => deleteMediaFile(h.avatarDataUrl));
  state.woundAssessments.forEach((w) => deleteMediaFile(w.mediaUrl));
  state = createSeedData();
  try {
    localStorage.setItem(ACTIVE_HORSE_KEY, state.activeHorseId);
  } catch {
    // ignore
  }
  persist();
}

export function getHorseCareRecords(horseId = state.activeHorseId) {
  return state.careRecords
    .filter((r) => r.horseId === horseId)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function getLatestRecordByCategory(categoryId, horseId = state.activeHorseId) {
  return getHorseCareRecords(horseId).find((r) => r.category === categoryId) || null;
}

export function getActiveSchedulesForCategory(categoryId, horseId = state.activeHorseId) {
  const recs = getHorseCareRecords(horseId).filter((r) => r.category === categoryId);
  if (!recs.length) return [];

  const meta = getCategoryMeta(categoryId);
  if (meta.trackMultipleSchedules) {
    const byKey = new Map();
    for (const r of recs) {
      const key = r.title.toLowerCase().replace(/\s+/g, ' ').trim();
      if (!byKey.has(key)) byKey.set(key, r);
    }
    return Array.from(byKey.values()).sort((a, b) => {
      if (!a.nextDueDate && !b.nextDueDate) return 0;
      if (!a.nextDueDate) return 1;
      if (!b.nextDueDate) return -1;
      return a.nextDueDate.localeCompare(b.nextDueDate);
    });
  }

  // Ad-hoc one-off categories (e.g. Vet & Vitals with defaultIntervalDays === 0) group by normalized title
  // so logging a follow-up with the same title supersedes the old overdue reminder while keeping distinct follow-ups.
  if (meta.defaultIntervalDays === 0 && !meta.isCore) {
    const byKey = new Map();
    for (const r of recs) {
      const key = r.title.toLowerCase().replace(/\s+/g, ' ').trim();
      if (!byKey.has(key)) byKey.set(key, r);
    }
    return Array.from(byKey.values())
      .filter((r) => Boolean(r.nextDueDate))
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate));
  }

  return [recs[0]];
}

export function getAllActiveScheduledRecords(horseId = state.activeHorseId) {
  const active = [];
  for (const cat of CARE_CATEGORIES) {
    active.push(...getActiveSchedulesForCategory(cat.id, horseId));
  }
  return active;
}

export function getMostUrgentRecordForCategory(categoryId, horseId = state.activeHorseId) {
  const schedules = getActiveSchedulesForCategory(categoryId, horseId);
  return schedules[0] || getLatestRecordByCategory(categoryId, horseId);
}

export function getOverdueCount(horseId = state.activeHorseId) {
  const today = todayISO();
  let count = 0;
  for (const rec of getAllActiveScheduledRecords(horseId)) {
    if (rec.nextDueDate && rec.nextDueDate < today) {
      count += 1;
    }
  }
  return count;
}

export function getEstimatedHorseWeightKg(horseId = state.activeHorseId) {
  const checkins = getHorseCheckins(horseId);
  const latestWithWeight = checkins.find((c) => Number.isFinite(c.weightKg));
  if (latestWithWeight) return latestWithWeight.weightKg;

  const records = getHorseCareRecords(horseId);
  for (const r of records) {
    const match = /(\d{3,4})\s*kg/i.exec(`${r.title} ${r.notes}`);
    if (match) {
      const kg = Number(match[1]);
      if (kg >= 100 && kg <= 1100) return kg;
    }
  }
  return 500;
}

export function getClinicalContextForHorse(horseId = state.activeHorseId) {
  const horse = state.horses.find((h) => h.id === horseId) || getActiveHorse() || { id: '', name: 'your horse', color: '' };
  const records = horse.id ? getHorseCareRecords(horse.id) : [];
  const today = todayISO();

  const vaxRecs = records.filter((r) => r.category === 'vaccination');
  const tetanusRec = vaxRecs.find((r) => /tetanus|2-in-1|5-in-1/i.test(`${r.title} ${r.notes}`));
  let tetanusStatus = 'unknown';
  let tetanusDetail = 'Tetanus history not yet recorded — confirm protection with your vet for any break in the skin';
  if (tetanusRec) {
    const daysSince = daysBetween(tetanusRec.date, today);
    // Respect explicit multi-year nextDueDate (e.g. 2-year or 5-year Tetanus vaccines); only fall back to 365 days if no nextDueDate is set
    const isOverdue = tetanusRec.nextDueDate
      ? tetanusRec.nextDueDate < today
      : daysSince !== null && daysSince > 365;
    tetanusStatus = isOverdue ? 'overdue' : 'current';
    tetanusDetail = isOverdue
      ? `Tetanus may be overdue (last logged ${tetanusRec.date}) — check with your vet`
      : `Tetanus on schedule per your log (last given ${tetanusRec.date}; still confirm with your vet for deep or dirty wounds)`;
  }

  const farrierRec = records.find((r) => r.category === 'hooves') || null;
  const farrierDaysAgo = farrierRec ? daysBetween(farrierRec.date, today) : null;
  const vitalsRec =
    records.find((r) => /vital|temp|pulse|tpr/i.test(`${r.title} ${r.notes}`)) || null;

  const baselineGait =
    state.gaitAnalyses.find((g) => g.horseId === horse.id && g.result.mode === 'gemini') ||
    null;

  return {
    horse,
    isGreyHorse: /\bgrey\b|\bgray\b|\bfleabitten\b|\bdapple\b/i.test(horse.color || ''),
    tetanusStatus,
    tetanusDetail,
    farrierRec,
    farrierDaysAgo,
    vitalsRec,
    baselineGait,
  };
}
