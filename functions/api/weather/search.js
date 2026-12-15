// Cloudflare Pages Function: GET /api/weather/search?q=...
// NZ-first town & region autocomplete proxy (comma-safe).

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}

export async function onRequestGet({ request }) {
  try {
    const url = new URL(request.url);
    const rawQ = (url.searchParams.get('q') || '').trim().slice(0, 80);
    const cleanQ = rawQ.split(',')[0].trim() || rawQ;
    if (cleanQ.length < 2) {
      return jsonResp({ ok: true, results: [] });
    }

    const qEnc = encodeURIComponent(cleanQ);
    const urls = [
      `https://geocoding-api.open-meteo.com/v1/search?name=${qEnc}&count=6&countryCode=NZ&language=en&format=json`,
      `https://geocoding-api.open-meteo.com/v1/search?name=${qEnc}&count=6&language=en&format=json`,
    ];

    const combined = [];
    const seen = new Set();
    let anyOk = false;

    for (const target of urls) {
      try {
        const res = await fetch(target);
        if (!res.ok) continue;
        const geo = await res.json();
        anyOk = true;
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
          if (combined.length >= 6) return jsonResp({ ok: true, results: combined });
        }
      } catch {
        continue;
      }
    }

    if (!anyOk) return jsonResp({ error: 'Location search unavailable', results: [] }, 502);
    return jsonResp({ ok: true, results: combined });
  } catch (err) {
    return jsonResp({ error: err.message, results: [] }, 502);
  }
}
