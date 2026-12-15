// Smart Horse Weather & Daily Rugging Advisor (NZ-aware: rain, wind chill, UV & coat profile)
import {
  getRugProfilePref,
  getWeatherPlacePref,
  setRugProfilePref,
  setWeatherPlacePref,
} from '../services/storage.js';

export const COMMON_NZ_LOCATIONS = [
  { name: 'Palmerston North', admin1: 'Manawatu-Wanganui', countryCode: 'NZ', displayName: 'Palmerston North, Manawatu-Wanganui, NZ', lat: -40.3564, lon: 175.6111 },
  { name: 'Cambridge', admin1: 'Waikato', countryCode: 'NZ', displayName: 'Cambridge, Waikato, NZ', lat: -37.8782, lon: 175.4402 },
  { name: 'Hamilton', admin1: 'Waikato', countryCode: 'NZ', displayName: 'Hamilton, Waikato, NZ', lat: -37.787, lon: 175.2793 },
  { name: 'Pukekohe', admin1: 'Auckland', countryCode: 'NZ', displayName: 'Pukekohe, Auckland, NZ', lat: -37.2033, lon: 174.9044 },
  { name: 'Auckland', admin1: 'Auckland', countryCode: 'NZ', displayName: 'Auckland, Auckland, NZ', lat: -36.8485, lon: 174.7633 },
  { name: 'Whangarei', admin1: 'Northland', countryCode: 'NZ', displayName: 'Whangarei, Northland, NZ', lat: -35.7275, lon: 174.3166 },
  { name: 'Tauranga', admin1: 'Bay of Plenty', countryCode: 'NZ', displayName: 'Tauranga, Bay of Plenty, NZ', lat: -37.6878, lon: 176.1651 },
  { name: 'Rotorua', admin1: 'Bay of Plenty', countryCode: 'NZ', displayName: 'Rotorua, Bay of Plenty, NZ', lat: -38.1368, lon: 176.2497 },
  { name: 'Taupo', admin1: 'Waikato', countryCode: 'NZ', displayName: 'Taupo, Waikato, NZ', lat: -38.6857, lon: 176.0702 },
  { name: 'Hastings', admin1: "Hawke's Bay", countryCode: 'NZ', displayName: "Hastings, Hawke's Bay, NZ", lat: -39.6381, lon: 176.8492 },
  { name: 'Napier', admin1: "Hawke's Bay", countryCode: 'NZ', displayName: "Napier, Hawke's Bay, NZ", lat: -39.4928, lon: 176.912 },
  { name: 'New Plymouth', admin1: 'Taranaki', countryCode: 'NZ', displayName: 'New Plymouth, Taranaki, NZ', lat: -39.0556, lon: 174.0752 },
  { name: 'Masterton', admin1: 'Wellington', countryCode: 'NZ', displayName: 'Masterton, Wellington, NZ', lat: -40.9511, lon: 175.6573 },
  { name: 'Wellington', admin1: 'Wellington', countryCode: 'NZ', displayName: 'Wellington, Wellington, NZ', lat: -41.2865, lon: 174.7762 },
  { name: 'Nelson', admin1: 'Nelson', countryCode: 'NZ', displayName: 'Nelson, Nelson, NZ', lat: -41.2706, lon: 173.284 },
  { name: 'Blenheim', admin1: 'Marlborough', countryCode: 'NZ', displayName: 'Blenheim, Marlborough, NZ', lat: -41.5134, lon: 173.9612 },
  { name: 'Christchurch', admin1: 'Canterbury', countryCode: 'NZ', displayName: 'Christchurch, Canterbury, NZ', lat: -43.5321, lon: 172.6362 },
  { name: 'Rangiora', admin1: 'Canterbury', countryCode: 'NZ', displayName: 'Rangiora, Canterbury, NZ', lat: -43.3036, lon: 172.5967 },
  { name: 'Ashburton', admin1: 'Canterbury', countryCode: 'NZ', displayName: 'Ashburton, Canterbury, NZ', lat: -43.9022, lon: 171.7495 },
  { name: 'Timaru', admin1: 'Canterbury', countryCode: 'NZ', displayName: 'Timaru, Canterbury, NZ', lat: -44.397, lon: 171.255 },
  { name: 'Dunedin', admin1: 'Otago', countryCode: 'NZ', displayName: 'Dunedin, Otago, NZ', lat: -45.8788, lon: 170.5028 },
  { name: 'Invercargill', admin1: 'Southland', countryCode: 'NZ', displayName: 'Invercargill, Southland, NZ', lat: -46.4132, lon: 168.3538 },
];

export const COAT_PROFILES = [
  { id: 'natural', label: 'Natural / Unclipped Coat', offsetC: 0 },
  { id: 'clipped-partial', label: 'Trace / Partial Clip', offsetC: -4 },
  { id: 'clipped-full', label: 'Full Clip (Needs Extra Warmth)', offsetC: -6 },
  { id: 'senior-thin', label: 'Thin-Skinned / Senior / Hard Keeper', offsetC: -4 },
  { id: 'hardy-easy', label: 'Hardy / Thick Coat / Overweight Easy Keeper', offsetC: 4 },
];

export const SHELTER_OPTIONS = [
  { id: 'trees', label: 'Trees / Windbreak / Shelter in Paddock', offsetC: 1 },
  { id: 'exposed', label: 'Open / Exposed Paddock (Windy)', offsetC: -2 },
];

export const OFFLINE_WEATHER_PRESETS = {
  'cold-rain': {
    locationName: 'Manual Check (Cold & Rainy)',
    currentHour: 10,
    current: { tempC: 8, feelsLikeC: 4, windKmh: 28, rainMm: 2.5, condition: 'Cold rain', isRaining: true },
    periods: {
      morning: { minTempC: 6, maxTempC: 8, avgTempC: 7, minFeelsLikeC: 3, avgFeelsLikeC: 4, maxRainProb: 85, totalRainMm: 4.5, maxWindKmh: 30, maxUv: 1 },
      midday: { minTempC: 8, maxTempC: 10, avgTempC: 9, minFeelsLikeC: 5, avgFeelsLikeC: 6, maxRainProb: 90, totalRainMm: 5.5, maxWindKmh: 35, maxUv: 2 },
      evening: { minTempC: 4, maxTempC: 7, avgTempC: 5.5, minFeelsLikeC: 1, avgFeelsLikeC: 2.5, maxRainProb: 80, totalRainMm: 3.5, maxWindKmh: 28, maxUv: 0 },
    },
    next12h: { minTempC: 5, maxTempC: 10, minFeelsLikeC: 2, maxRainProb: 90, totalRainMm: 10, maxWindKmh: 35, maxUv: 2, rainSoonHours: null },
    next24h: { minTempC: 4, maxTempC: 11 },
  },
  'cool-breezy': {
    locationName: 'Manual Check (Cool & Breezy)',
    currentHour: 10,
    current: { tempC: 13, feelsLikeC: 10, windKmh: 22, rainMm: 0, condition: 'Partly cloudy', isRaining: false },
    periods: {
      morning: { minTempC: 9, maxTempC: 13, avgTempC: 11, minFeelsLikeC: 7, avgFeelsLikeC: 9, maxRainProb: 25, totalRainMm: 0, maxWindKmh: 22, maxUv: 3 },
      midday: { minTempC: 13, maxTempC: 15, avgTempC: 14, minFeelsLikeC: 11, avgFeelsLikeC: 12, maxRainProb: 45, totalRainMm: 0.8, maxWindKmh: 26, maxUv: 4 },
      evening: { minTempC: 7, maxTempC: 11, avgTempC: 9, minFeelsLikeC: 5, avgFeelsLikeC: 7, maxRainProb: 55, totalRainMm: 1.5, maxWindKmh: 24, maxUv: 0 },
    },
    next12h: { minTempC: 8, maxTempC: 15, minFeelsLikeC: 6, maxRainProb: 45, totalRainMm: 1, maxWindKmh: 26, maxUv: 4, rainSoonHours: 5 },
    next24h: { minTempC: 7, maxTempC: 16 },
  },
  'mild-dry': {
    locationName: 'Manual Check (Mild & Dry)',
    currentHour: 13,
    current: { tempC: 18, feelsLikeC: 18, windKmh: 10, rainMm: 0, condition: 'Mainly clear', isRaining: false },
    periods: {
      morning: { minTempC: 12, maxTempC: 16, avgTempC: 14, minFeelsLikeC: 12, avgFeelsLikeC: 14, maxRainProb: 10, totalRainMm: 0, maxWindKmh: 10, maxUv: 4 },
      midday: { minTempC: 17, maxTempC: 20, avgTempC: 18.5, minFeelsLikeC: 17, avgFeelsLikeC: 18.5, maxRainProb: 15, totalRainMm: 0, maxWindKmh: 14, maxUv: 6 },
      evening: { minTempC: 11, maxTempC: 16, avgTempC: 13.5, minFeelsLikeC: 11, avgFeelsLikeC: 13, maxRainProb: 10, totalRainMm: 0, maxWindKmh: 10, maxUv: 0 },
    },
    next12h: { minTempC: 12, maxTempC: 20, minFeelsLikeC: 12, maxRainProb: 15, totalRainMm: 0, maxWindKmh: 14, maxUv: 6, rainSoonHours: null },
    next24h: { minTempC: 10, maxTempC: 21 },
  },
  'hot-sunny': {
    locationName: 'Manual Check (Hot & High UV)',
    currentHour: 14,
    current: { tempC: 26, feelsLikeC: 27, windKmh: 12, rainMm: 0, condition: 'Clear sky', isRaining: false },
    periods: {
      morning: { minTempC: 17, maxTempC: 23, avgTempC: 20, minFeelsLikeC: 17, avgFeelsLikeC: 20, maxRainProb: 5, totalRainMm: 0, maxWindKmh: 10, maxUv: 6 },
      midday: { minTempC: 24, maxTempC: 28, avgTempC: 26, minFeelsLikeC: 25, avgFeelsLikeC: 27, maxRainProb: 5, totalRainMm: 0, maxWindKmh: 16, maxUv: 9 },
      evening: { minTempC: 16, maxTempC: 22, avgTempC: 19, minFeelsLikeC: 16, avgFeelsLikeC: 19, maxRainProb: 5, totalRainMm: 0, maxWindKmh: 12, maxUv: 0 },
    },
    next12h: { minTempC: 16, maxTempC: 28, minFeelsLikeC: 16, maxRainProb: 5, totalRainMm: 0, maxWindKmh: 16, maxUv: 9, rainSoonHours: null },
    next24h: { minTempC: 15, maxTempC: 28 },
  },
};

const sharedWeatherCache = new Map();

function parseOptionalCoord(val) {
  if (val === null || val === undefined || typeof val === 'boolean' || String(val).trim() === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function getSavedWeatherPlace() {
  const fromState = getWeatherPlacePref();
  if (fromState && fromState.name) {
    return {
      name: fromState.name,
      displayName: fromState.displayName || fromState.name,
      lat: parseOptionalCoord(fromState.lat),
      lon: parseOptionalCoord(fromState.lon),
    };
  }
  return COMMON_NZ_LOCATIONS[0];
}

export function saveWeatherPlace(place) {
  const rawName = String(place?.name || place?.displayName || '').trim() || 'Palmerston North';
  const cleanName = rawName.split(',')[0].trim() || rawName;
  const normalized = {
    name: cleanName,
    displayName: String(place?.displayName || cleanName).trim(),
    lat: parseOptionalCoord(place?.lat),
    lon: parseOptionalCoord(place?.lon),
  };
  return setWeatherPlacePref(normalized) || normalized;
}

export function getSavedWeatherLocation() {
  const place = getSavedWeatherPlace();
  return place.displayName || place.name || 'Palmerston North';
}

export function saveWeatherLocation(loc) {
  const clean = String(loc || '').trim() || 'Palmerston North';
  const townOnly = clean.split(',')[0].trim() || clean;
  const known = COMMON_NZ_LOCATIONS.find(
    (l) => l.name.toLowerCase() === townOnly.toLowerCase() || l.displayName.toLowerCase() === clean.toLowerCase()
  );
  if (known) {
    return saveWeatherPlace(known);
  }
  return saveWeatherPlace({ name: townOnly, displayName: clean, lat: null, lon: null });
}

export function clearSharedWeatherCache() {
  sharedWeatherCache.clear();
}

function getPlaceCacheKey(place) {
  return place.lat !== null && place.lon !== null
    ? `coords:${place.lat},${place.lon}`
    : (place.name || place.displayName || 'palmerston north').toLowerCase();
}

export function getCachedWeather() {
  const place = getSavedWeatherPlace();
  const cached = sharedWeatherCache.get(getPlaceCacheKey(place));
  if (cached && Date.now() - cached.ts < 600000) {
    return cached.data;
  }
  return null;
}

const WMO_CONDITIONS_DIRECT = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Frosty fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Heavy freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Sleet',
  80: 'Passing showers', 81: 'Rain showers', 82: 'Heavy showers',
  95: 'Thunderstorm', 96: 'Thunderstorm & hail', 99: 'Severe thunderstorm',
};

function isStaticGithubHost() {
  const host = (window.location?.hostname || '').toLowerCase();
  return host.endsWith('.github.io') || window.location?.protocol === 'file:';
}

async function searchOpenMeteoDirect(query) {
  const cleanQ = String(query || '').trim().split(',')[0].trim();
  if (cleanQ.length < 2) return [];
  const qEnc = encodeURIComponent(cleanQ);
  const urls = [
    `https://geocoding-api.open-meteo.com/v1/search?name=${qEnc}&count=6&countryCode=NZ&language=en&format=json`,
    `https://geocoding-api.open-meteo.com/v1/search?name=${qEnc}&count=6&language=en&format=json`,
  ];
  const combined = [];
  const seen = new Set();
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const geo = await res.json();
      for (const p of geo?.results || []) {
        const name = String(p.name || '').trim();
        const admin1 = String(p.admin1 || '').trim();
        const cc = String(p.country_code || '').trim();
        const lat = Number(p.latitude);
        const lon = Number(p.longitude);
        if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const key = `${name.toLowerCase()}|${admin1.toLowerCase()}|${cc.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        combined.push({
          name,
          admin1,
          countryCode: cc,
          displayName: [name, admin1, cc].filter(Boolean).join(', '),
          lat: Math.round(lat * 10000) / 10000,
          lon: Math.round(lon * 10000) / 10000,
        });
        if (combined.length >= 6) return combined;
      }
    } catch {
      continue;
    }
  }
  return combined;
}

async function fetchOpenMeteoDirect(place) {
  let latVal = place.lat;
  let lonVal = place.lon;
  let displayName = place.displayName || place.name || 'Palmerston North';

  if (latVal === null || lonVal === null) {
    const matches = await searchOpenMeteoDirect(place.name || 'Palmerston North');
    if (!matches.length) {
      throw new Error(`Could not find weather location '${place.name}'. Pick a town from the dropdown list.`);
    }
    latVal = matches[0].lat;
    lonVal = matches[0].lon;
    displayName = matches[0].displayName;
  }

  const fcUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latVal}&longitude=${lonVal}` +
    '&current=temperature_2m,apparent_temperature,precipitation,rain,wind_speed_10m,weather_code' +
    '&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,wind_speed_10m,uv_index' +
    '&forecast_days=2&timezone=auto';

  const res = await fetch(fcUrl);
  if (!res.ok) throw new Error('Could not reach live weather.');
  const fc = await res.json();
  const cur = fc?.current || {};
  const hourly = fc?.hourly || {};
  const times = hourly.time || [];
  const temps = hourly.temperature_2m || [];
  const feels = hourly.apparent_temperature || [];
  const rainProbs = hourly.precipitation_probability || [];
  const precips = hourly.precipitation || [];
  const winds = hourly.wind_speed_10m || [];
  const uvs = hourly.uv_index || [];

  const safeNum = (v, fb = 0) => (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : fb);
  const safeSlice = (arr, idxs, fb = 0) => {
    const vals = idxs.filter((i) => i >= 0 && i < arr.length && arr[i] !== null && arr[i] !== undefined).map((i) => Number(arr[i]));
    return vals.length ? vals : [fb];
  };

  const curTime = String(cur.time || '').slice(0, 13);
  const curDate = String(cur.time || '').slice(0, 10);
  const currentHour = curTime.length >= 13 ? parseInt(curTime.slice(11, 13), 10) || 12 : 12;

  let startIdx = 0;
  for (let i = 0; i < times.length; i++) {
    if (String(times[i]).slice(0, 13) >= curTime) {
      startIdx = i;
      break;
    }
  }
  const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
  const win12 = range(startIdx, Math.min(startIdx + 12, times.length));
  const win24 = range(startIdx, Math.min(startIdx + 24, times.length));

  const curTemp = safeNum(cur.temperature_2m, 15);
  const curFeels = safeNum(cur.apparent_temperature, curTemp);
  const curWind = safeNum(cur.wind_speed_10m, 0);
  const curRain = safeNum(cur.precipitation, safeNum(cur.rain, 0));
  const curCode = cur.weather_code !== null && cur.weather_code !== undefined ? Number(cur.weather_code) : 0;
  const isRainingNow = curRain >= 0.2 || [51, 53, 55, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(curCode);

  const t12 = safeSlice(temps, win12, curTemp);
  const f12 = safeSlice(feels, win12, curFeels);
  const rp12 = safeSlice(rainProbs, win12, 0);
  const pr12 = safeSlice(precips, win12, 0);
  const w12 = safeSlice(winds, win12, curWind);
  const uv12 = safeSlice(uvs, win12, 0);
  const t24 = safeSlice(temps, win24, t12[0]);

  let rainSoonHours = null;
  if (!isRainingNow) {
    for (let off = 1; off < win12.length; off++) {
      const idx = win12[off];
      if (safeNum(rainProbs[idx], 0) >= 55 || safeNum(precips[idx], 0) >= 0.6) {
        rainSoonHours = off;
        break;
      }
    }
  }

  const buildPeriod = (hStart, hEnd, includeOvernight = false) => {
    let idxs = [];
    let dayBase = 0;
    if (curDate) {
      const found = times.findIndex((t) => String(t).slice(0, 10) === curDate);
      if (found >= 0) dayBase = found;
    }
    if (includeOvernight) {
      for (let off = hStart; off < 30; off++) {
        if (dayBase + off < times.length) idxs.push(dayBase + off);
      }
    } else {
      for (let i = 0; i < times.length; i++) {
        const ts = String(times[i]);
        if (curDate && ts.slice(0, 10) !== curDate) continue;
        const hr = parseInt(ts.slice(11, 13), 10);
        if (hr >= hStart && hr < hEnd) idxs.push(i);
      }
    }
    if (!idxs.length) idxs = [startIdx];
    const pt = safeSlice(temps, idxs, curTemp);
    const pf = safeSlice(feels, idxs, curFeels);
    const prp = safeSlice(rainProbs, idxs, 0);
    const ppr = safeSlice(precips, idxs, 0);
    const pw = safeSlice(winds, idxs, curWind);
    const puv = safeSlice(uvs, idxs, 0);
    return {
      minTempC: Math.round(Math.min(...pt) * 10) / 10,
      maxTempC: Math.round(Math.max(...pt) * 10) / 10,
      avgTempC: Math.round((pt.reduce((a, b) => a + b, 0) / pt.length) * 10) / 10,
      minFeelsLikeC: Math.round(Math.min(...pf) * 10) / 10,
      avgFeelsLikeC: Math.round((pf.reduce((a, b) => a + b, 0) / pf.length) * 10) / 10,
      maxRainProb: Math.round(Math.max(...prp)),
      totalRainMm: Math.round(ppr.reduce((a, b) => a + b, 0) * 10) / 10,
      maxWindKmh: Math.round(Math.max(...pw)),
      maxUv: Math.round(Math.max(...puv) * 10) / 10,
    };
  };

  return {
    ok: true,
    locationName: displayName,
    query: place.name || displayName,
    lat: Math.round(latVal * 10000) / 10000,
    lon: Math.round(lonVal * 10000) / 10000,
    currentHour,
    fetchedAt: new Date().toISOString(),
    current: {
      tempC: Math.round(curTemp * 10) / 10,
      feelsLikeC: Math.round(curFeels * 10) / 10,
      windKmh: Math.round(curWind),
      rainMm: Math.round(curRain * 10) / 10,
      weatherCode: curCode,
      condition: WMO_CONDITIONS_DIRECT[curCode] || 'Changeable',
      isRaining: isRainingNow,
    },
    periods: {
      morning: buildPeriod(6, 12),
      midday: buildPeriod(12, 17),
      evening: buildPeriod(17, 24, true),
    },
    next12h: {
      minTempC: Math.round(Math.min(...t12) * 10) / 10,
      maxTempC: Math.round(Math.max(...t12) * 10) / 10,
      minFeelsLikeC: Math.round(Math.min(...f12) * 10) / 10,
      maxRainProb: Math.round(Math.max(...rp12)),
      totalRainMm: Math.round(pr12.reduce((a, b) => a + b, 0) * 10) / 10,
      maxWindKmh: Math.round(Math.max(...w12)),
      maxUv: Math.round(Math.max(...uv12) * 10) / 10,
      rainSoonHours,
    },
    next24h: {
      minTempC: Math.round(Math.min(...t24) * 10) / 10,
      maxTempC: Math.round(Math.max(...t24) * 10) / 10,
    },
  };
}

export async function fetchLiveWeather(force = false) {
  const place = getSavedWeatherPlace();
  const cacheKey = getPlaceCacheKey(place);

  const cached = sharedWeatherCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.ts < 600000) {
    return cached.data;
  }

  let data = null;
  if (!isStaticGithubHost()) {
    try {
      const params = new URLSearchParams({ location: place.name || 'Palmerston North' });
      if (place.lat !== null && place.lon !== null) {
        params.set('lat', String(place.lat));
        params.set('lon', String(place.lon));
        if (place.displayName) params.set('display', place.displayName);
      }
      const res = await fetch(`/api/weather?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.ok) {
        data = json;
      } else if (res.status !== 404 && json?.error) {
        throw new Error(json.error);
      }
    } catch (err) {
      if (err?.message && !/fetch|network/i.test(err.message)) {
        throw err;
      }
    }
  }

  if (!data) {
    data = await fetchOpenMeteoDirect(place);
  }

  sharedWeatherCache.set(cacheKey, { ts: Date.now(), data });
  return data;
}

export async function searchLocations(query) {
  const q = String(query || '').trim();
  const qLower = q.toLowerCase();

  const localMatches = COMMON_NZ_LOCATIONS.filter(
    (loc) =>
      !qLower ||
      loc.name.toLowerCase().includes(qLower) ||
      loc.admin1.toLowerCase().includes(qLower) ||
      loc.displayName.toLowerCase().includes(qLower)
  ).slice(0, 6);

  if (q.length < 2) return localMatches;

  if (!isStaticGithubHost()) {
    try {
      const res = await fetch(`/api/weather/search?q=${encodeURIComponent(q)}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data?.results) && data.results.length) {
        return data.results;
      }
    } catch {
      // fall through to direct Open-Meteo
    }
  }

  const direct = await searchOpenMeteoDirect(q);
  return direct.length ? direct : localMatches;
}

export function getHorseRugProfile(horseId) {
  const saved = getRugProfilePref(horseId) || {};
  return {
    coat: COAT_PROFILES.some((c) => c.id === saved.coat) ? saved.coat : 'natural',
    shelter: SHELTER_OPTIONS.some((s) => s.id === saved.shelter) ? saved.shelter : 'trees',
  };
}

export function saveHorseRugProfile(horseId, profile) {
  setRugProfilePref(horseId, profile);
}

/**
 * Single unified rug decision function used by BOTH the main current badge AND every period tile,
 * guaranteeing the top badge and highlighted "Now" tile can NEVER contradict each other!
 */
function classifyRugWindow({ tempC, effectiveTemp, isWet, isWindy, maxUv, isDaytime, coat }) {
  const needsWarm = coat === 'clipped-full' || coat === 'clipped-partial' || coat === 'senior-thin';
  const isHardy = coat === 'hardy-easy';

  // 1. Hot / High-UV dry conditions (never fires in rain or at night!)
  if (!isWet && (tempC >= 23 || (isDaytime && tempC >= 19 && maxUv >= 7))) {
    const highUvOrHot = maxUv >= 7 || (isDaytime && tempC >= 24);
    return {
      tier: 'hot',
      badgeLabel: highUvOrHot ? 'No Heavy Cover — Light UV / Mesh Sunshade' : 'Unrugged or Light Fly Mesh Sheet',
      shortLabel: highUvOrHot ? 'No heavy cover · UV mesh' : 'Unrugged / light fly mesh',
      badgeClass: tempC >= 25 ? 'badge-warn' : 'badge-ok',
    };
  }

  // 2. Freezing / Frosty / Driving Cold Rain
  if (effectiveTemp <= 3 || (effectiveTemp <= 6 && isWet && isWindy)) {
    return {
      tier: 'freezing',
      badgeLabel: needsWarm
        ? 'Heavy Waterproof + Neck Cover (300g+)'
        : isHardy
        ? 'Light–Medium Waterproof (100g)'
        : 'Medium Waterproof + Neck (200g)',
      shortLabel: needsWarm ? 'Heavy 300g+ & neck' : isHardy ? 'Light–Med 100g' : 'Medium 200g & neck',
      badgeClass: 'badge-danger',
    };
  }

  // 3. Cold (4–9°C effective, or chilly windy rain)
  if (effectiveTemp <= 9 || (effectiveTemp <= 10 && isWet && isWindy)) {
    if (needsWarm) {
      return {
        tier: 'cold',
        badgeLabel: isWet ? 'Medium Waterproof (200g)' : 'Light–Medium Rug (100–200g)',
        shortLabel: isWet ? 'Medium 200g waterproof' : 'Light–Med 100–200g',
        badgeClass: 'badge-hunter',
      };
    }
    if (isHardy) {
      return {
        tier: 'cold',
        badgeLabel: isWet ? 'Unlined Waterproof Rain Sheet (0g)' : 'Unrugged or Light Rain Sheet (0g)',
        shortLabel: isWet ? 'Unlined rain sheet (0g)' : 'Unrugged / 0g sheet',
        badgeClass: 'badge-hunter',
      };
    }
    return {
      tier: 'cold',
      badgeLabel: isWet ? 'Lightweight Waterproof (50–100g)' : 'Lightweight Cover (50–100g) or Unrugged',
      shortLabel: isWet ? 'Light 50–100g waterproof' : 'Light 50–100g or naked',
      badgeClass: 'badge-hunter',
    };
  }

  // 4. Cool, Mild, or Windy Rain (uses both tempC and effectiveTemp consistently!)
  if (isWet && (tempC <= 18 || effectiveTemp <= 15 || (isWindy && tempC <= 20))) {
    const needsFill = needsWarm && effectiveTemp <= 11;
    const isHardyWarm = isHardy && tempC >= 16;
    return {
      tier: 'wet',
      needsFill,
      badgeLabel: needsFill
        ? 'Lightweight Waterproof (50–100g)'
        : isHardyWarm
        ? 'Unrugged or Unlined Rain Sheet (0g)'
        : 'Unlined Waterproof Rain Sheet (0g)',
      shortLabel: needsFill
        ? 'Light 50–100g waterproof'
        : isHardyWarm
        ? 'Unrugged / 0g rain sheet'
        : 'Unlined rain sheet (0g)',
      badgeClass: 'badge-hunter',
    };
  }

  // 5. Warm Rain (>18–20°C and wet) — no heavy cover, breathable/unrugged
  if (isWet) {
    return {
      tier: 'warm-wet',
      badgeLabel: 'Unrugged (Warm Rain — Avoid Trapping Heat)',
      shortLabel: 'Unrugged (warm rain)',
      badgeClass: 'badge-ok',
    };
  }

  // 6. Mild & Comfortable dry weather
  return {
    tier: 'mild',
    badgeLabel: isDaytime && maxUv >= 7 ? 'Unrugged or Light Mesh Sunshade' : 'Unrugged (No Cover Needed)',
    shortLabel: isDaytime && maxUv >= 7 ? 'Unrugged or UV mesh' : 'Unrugged (no cover)',
    badgeClass: 'badge-ok',
  };
}

/**
 * Computes calm, practical daily horse rugging advice + Morning/Midday/Evening plan
 * using one shared decision engine so the main badge and active "Now" tile always agree.
 */
export function evaluateRugAdvice(weather, horseProfile = { coat: 'natural', shelter: 'trees' }, horseName = 'your horse') {
  const cur = weather?.current || {};
  const n12 = weather?.next12h || {};
  const n24 = weather?.next24h || {};

  const coatMeta = COAT_PROFILES.find((c) => c.id === horseProfile.coat) || COAT_PROFILES[0];
  const shelterMeta = SHELTER_OPTIONS.find((s) => s.id === horseProfile.shelter) || SHELTER_OPTIONS[0];
  const offset = coatMeta.offsetC + shelterMeta.offsetC;

  const tempNow = Number(cur.tempC ?? 15);
  const feelsNow = Number(cur.feelsLikeC ?? tempNow);
  const windNow = Number(cur.windKmh ?? 0);
  const isRaining = Boolean(cur.isRaining);
  const curHr = Number.isFinite(Number(weather?.currentHour)) ? Number(weather.currentHour) : new Date().getHours();
  const isDaytime = curHr >= 8 && curHr < 18;

  const min12 = Number(n12.minTempC ?? tempNow);
  const max12 = Number(n12.maxTempC ?? tempNow);
  const maxRainProb = Number(n12.maxRainProb ?? 0);
  const maxWind12 = Number(n12.maxWindKmh ?? windNow);
  const activeUv = isDaytime ? Number(n12.maxUv ?? 0) : 0;
  const rainSoonHours = n12.rainSoonHours;
  const min24 = Number(n24.minTempC ?? min12);
  const max24 = Number(n24.maxTempC ?? max12);

  const effectiveNow = feelsNow + offset;
  const windyNow = windNow >= 25;
  const windySoon = windNow >= 25 || maxWind12 >= 30;
  const needsWarm =
    horseProfile.coat === 'clipped-full' ||
    horseProfile.coat === 'clipped-partial' ||
    horseProfile.coat === 'senior-thin';

  const nowDecision = classifyRugWindow({
    tempC: tempNow,
    effectiveTemp: effectiveNow,
    isWet: isRaining,
    isWindy: windyNow,
    maxUv: activeUv,
    isDaytime,
    coat: horseProfile.coat,
  });

  const rugLabel = nowDecision.badgeLabel;
  const badgeClass = nowDecision.badgeClass;
  let summary = '';
  let alertType = '';
  let alertMessage = '';

  if (nowDecision.tier === 'hot') {
    summary = `Warm conditions right now (${tempNow}°C${max12 > tempNow + 1 ? `, climbing to ${max12}°C` : ''}${activeUv >= 6 ? `, UV ${activeUv}` : ''}). Heavy or lined covers trap heat fast — leave ${horseName} unrugged or use a breathable light cotton/mesh sunshade for flies or sunburn.`;
    if (tempNow >= 24 || (isDaytime && max12 >= 25)) {
      alertType = 'warn';
      alertMessage = `Heating up (high ${max12}°C${activeUv >= 6 ? `, UV ${activeUv}` : ''}) — remove any warm or waterproof covers early and use shade or a breathable mesh sunshade instead.`;
    } else if (activeUv >= 7) {
      alertType = 'info';
      alertMessage = `High NZ UV (${activeUv}) — a light breathable mesh sunshade or pink-nose sunscreen helps protect fair-skinned horses.`;
    }
  } else if (nowDecision.tier === 'freezing') {
    summary = `Very cold conditions right now (${tempNow}°C, feels like ${feelsNow}°C${isRaining ? ' with rain' : ''}${windyNow ? `, wind ${windNow} km/h` : ''}). Put a warm waterproof cover on ${horseName} and feed extra evening hay to help keep them warm from the inside.`;
    alertType = 'warn';
    alertMessage = `Cold snap (dipping to ${min12}°C) — make sure ${horseName} has a dry waterproof cover and plenty of forage.`;
  } else if (nowDecision.tier === 'cold') {
    summary = isRaining
      ? `Chilly and wet right now (${tempNow}°C, feels like ${feelsNow}°C with rain). A breathable waterproof cover keeps rain and wind chill off ${horseName}’s back.`
      : `Crisp, chilly air right now (${tempNow}°C, feels like ${feelsNow}°C). ${needsWarm ? `A warm breathable rug helps keep ${horseName} comfortable.` : `A lightweight cover keeps the chill off without overheating.`}`;
  } else if (nowDecision.tier === 'wet') {
    summary = nowDecision.needsFill
      ? `Cool, wet${windyNow ? ' and windy' : ''} right now (${tempNow}°C, feels like ${feelsNow}°C). A lightweight 50–100g waterproof rug keeps ${horseName} dry and warm without overheating.`
      : `Wet${windyNow ? ' and windy' : ''} right now (${tempNow}°C${windyNow ? `, wind ${windNow} km/h` : ''}). An unlined waterproof rain sheet keeps driving rain off ${horseName}’s back without making them sweat.`;
  } else if (nowDecision.tier === 'warm-wet') {
    summary = `Warm rain right now (${tempNow}°C). Putting a heavy or non-breathable cover on in warm rain traps sweat and humidity — leave ${horseName} unrugged unless they’re clipped or shivering.`;
  } else {
    summary = `Comfortable paddock temperature right now (${tempNow}°C, next 12h ${min12}–${max12}°C). Horses regulate best around 5–20°C when dry — no heavy cover needed right now.`;
  }

  // Proactive swing alerts for big NZ weather changes ahead (rain later, midday heat, overnight frost)
  if (!alertMessage) {
    if (isDaytime && max12 >= 23 && tempNow <= 16) {
      alertType = 'warn';
      alertMessage = `Big temperature swing today (${tempNow}°C now → ${max12}°C later) — take off any warm morning cover before midday so ${horseName} doesn’t sweat.`;
    } else if (!isRaining && Number.isFinite(rainSoonHours) && (min12 <= 16 || windySoon || maxRainProb >= 60)) {
      alertType = 'warn';
      alertMessage = `Rain moving in (~${rainSoonHours}h, ${maxRainProb}% rain${min12 <= 14 ? `, dipping to ${min12}°C` : ''}) — consider popping a waterproof cover on ${horseName} before it starts.`;
    } else if (min24 <= 5 && tempNow >= 12) {
      alertType = 'info';
      alertMessage = `Chilly overnight drop ahead (down to ${min24}°C) — plan a dry cover for tonight if ${horseName} is clipped or feels the cold.`;
    }
  }

  // Daily 3-part suggestion strip in true chronological order!
  const periods = weather?.periods || {};
  const isEarlyMorning = curHr < 6;

  const buildPeriodTile = (slot, hoursHint, pData, fallbackTemp, isNow, allowUv) => {
    const pMin = Number(pData?.minTempC ?? fallbackTemp);
    const pMax = Number(pData?.maxTempC ?? fallbackTemp);
    const pTemp = isNow ? tempNow : Number(pData?.avgTempC ?? pMax);
    const pFeels = isNow ? feelsNow : Number(pData?.avgFeelsLikeC ?? pData?.minFeelsLikeC ?? pMin);
    const pRainProb = Number(pData?.maxRainProb ?? 0);
    const pRainMm = Number(pData?.totalRainMm ?? 0);
    const pWind = isNow ? windNow : Number(pData?.maxWindKmh ?? windNow);
    const pUv = isNow ? activeUv : allowUv ? Number(pData?.maxUv ?? 0) : 0;
    const isWet = isNow ? isRaining : pRainProb >= 55 || pRainMm >= 1.2;
    const isWindy = pWind >= 25;

    const decision = isNow
      ? nowDecision
      : classifyRugWindow({
          tempC: pTemp,
          effectiveTemp: pFeels + offset,
          isWet,
          isWindy,
          maxUv: pUv,
          isDaytime: allowUv,
          coat: horseProfile.coat,
        });

    const tempRange = Math.round(pMin) === Math.round(pMax) ? `${Math.round(pMax)}°C` : `${Math.round(pMin)}–${Math.round(pMax)}°C`;
    const tag = isWet ? ' · Rain' : pUv >= 7 ? ` · UV ${Math.round(pUv)}` : '';

    return {
      slot,
      hoursHint,
      isNow,
      temp: `${tempRange}${tag}`,
      rug: decision.shortLabel,
    };
  };

  const morningTile = buildPeriodTile('Morning', '6am–12pm', periods.morning, Math.min(tempNow, max12 - 2), curHr >= 6 && curHr < 12, false);
  const middayTile = buildPeriodTile('Midday', '12–5pm', periods.midday, max24, curHr >= 12 && curHr < 17, true);
  const eveningTile = buildPeriodTile(
    isEarlyMorning ? 'Overnight' : 'Evening / Night',
    isEarlyMorning ? 'Now–6am' : '5pm–night',
    isEarlyMorning
      ? { minTempC: Math.min(tempNow, min12), maxTempC: tempNow, avgFeelsLikeC: feelsNow, maxRainProb: isRaining ? 90 : maxRainProb, maxWindKmh: windNow }
      : periods.evening,
    min24,
    curHr >= 17 || isEarlyMorning,
    false
  );

  // Before 6am, show Overnight · Now FIRST in natural chronological order (Overnight -> Morning -> Midday)
  const dailyPlan = isEarlyMorning ? [eveningTile, morningTile, middayTile] : [morningTile, middayTile, eveningTile];

  return {
    rugLabel,
    badgeClass,
    summary,
    alertType,
    alertMessage,
    dailyPlan,
    checks: [
      'Hand test: slide your hand under the rug behind the shoulder — warm and dry is right; sweaty or clammy means the cover is too heavy.',
      'Check rug straps, chest buckles, and withers daily to prevent rubs (especially after rain).',
    ],
  };
}
