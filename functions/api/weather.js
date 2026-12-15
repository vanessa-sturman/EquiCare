// Cloudflare Pages Function: GET /api/weather
// Mirrors server.py's live Open-Meteo weather proxy (Morning / Midday / Evening & Night) for hosted Cloud Beta.

const WMO_CONDITIONS = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Frosty fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Heavy freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Sleet',
  80: 'Passing showers', 81: 'Rain showers', 82: 'Heavy showers',
  95: 'Thunderstorm', 96: 'Thunderstorm & hail', 99: 'Severe thunderstorm',
};

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}

function safeNum(val, fallback = 0) {
  return val !== null && val !== undefined && Number.isFinite(Number(val)) ? Number(val) : fallback;
}

function safeSlice(arr, idxs, fallback = 0) {
  const vals = idxs
    .filter((i) => i >= 0 && i < arr.length && arr[i] !== null && arr[i] !== undefined)
    .map((i) => Number(arr[i]));
  return vals.length ? vals : [fallback];
}

export async function onRequestGet({ request }) {
  try {
    const url = new URL(request.url);
    const rawLoc = (url.searchParams.get('location') || 'Palmerston North').trim().slice(0, 80) || 'Palmerston North';
    const latRaw = url.searchParams.get('lat');
    const lonRaw = url.searchParams.get('lon');
    const dispOverride = (url.searchParams.get('display') || '').trim().slice(0, 100);

    let latVal = null;
    let lonVal = null;
    let displayName = dispOverride || rawLoc;

    if (latRaw !== null && lonRaw !== null) {
      const lc = Number(latRaw);
      const lo = Number(lonRaw);
      if (!Number.isFinite(lc) || !Number.isFinite(lo) || lc < -90 || lc > 90 || lo < -180 || lo > 180) {
        return jsonResp({ error: 'Invalid weather coordinates.' }, 400);
      }
      latVal = lc;
      lonVal = lo;
    } else {
      const townOnly = rawLoc.split(',')[0].trim() || rawLoc;
      const q = encodeURIComponent(townOnly);
      let geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${q}&count=1&countryCode=NZ&language=en&format=json`).then((r) => r.json());
      let results = geo?.results || [];
      if (!results.length) {
        geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${q}&count=1&language=en&format=json`).then((r) => r.json());
        results = geo?.results || [];
      }
      if (!results.length) {
        return jsonResp({ error: `Could not find weather location '${rawLoc}'. Pick a town from the dropdown list.` }, 404);
      }
      const p = results[0];
      latVal = p.latitude;
      lonVal = p.longitude;
      displayName = [p.name, p.admin1, p.country_code].filter(Boolean).join(', ') || rawLoc;
    }

    const fcUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${latVal}&longitude=${lonVal}` +
      '&current=temperature_2m,apparent_temperature,precipitation,rain,wind_speed_10m,weather_code' +
      '&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,wind_speed_10m,uv_index' +
      '&forecast_days=2&timezone=auto';

    const fc = await fetch(fcUrl).then((r) => r.json());
    const cur = fc?.current || {};
    const hourly = fc?.hourly || {};
    const times = hourly.time || [];
    const temps = hourly.temperature_2m || [];
    const feels = hourly.apparent_temperature || [];
    const rainProbs = hourly.precipitation_probability || [];
    const precips = hourly.precipitation || [];
    const winds = hourly.wind_speed_10m || [];
    const uvs = hourly.uv_index || [];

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

    return jsonResp({
      ok: true,
      locationName: displayName,
      query: rawLoc,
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
        condition: WMO_CONDITIONS[curCode] || 'Changeable',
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
    });
  } catch (err) {
    return jsonResp({ error: `Weather service unavailable: ${err.message}` }, 502);
  }
}
