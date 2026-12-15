// Cloudflare Pages Function: POST /api/gemini/generate
// Holds YOUR single GEMINI_API_KEY secretly on the server so beta testers NEVER enter an API key.
// Verifies the user's Supabase JWT and enforces a daily per-user request limit in public.ai_usage.

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

async function verifySupabaseUser(authHeader, env) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      Authorization: authHeader,
      apikey: env.SUPABASE_ANON_KEY,
    },
  });
  if (!res.ok) return null;
  const user = await res.json().catch(() => null);
  return user?.id ? user : null;
}

async function checkAndIncrementQuota(userId, env) {
  const dailyLimit = Math.max(1, Number(env.DAILY_AI_LIMIT || 15));
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { allowed: true, remaining: dailyLimit };
  }
  const today = new Date().toISOString().slice(0, 10);
  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
  };

  const getUrl = `${env.SUPABASE_URL}/rest/v1/ai_usage?user_id=eq.${encodeURIComponent(userId)}&usage_date=eq.${today}&select=text_requests`;
  const curRes = await fetch(getUrl, { headers });
  const rows = curRes.ok ? await curRes.json().catch(() => []) : [];
  const used = Number(rows?.[0]?.text_requests || 0);
  if (used >= dailyLimit) {
    return { allowed: false, used, dailyLimit };
  }

  await fetch(`${env.SUPABASE_URL}/rest/v1/ai_usage`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({
      user_id: userId,
      usage_date: today,
      text_requests: used + 1,
      updated_at: new Date().toISOString(),
    }),
  });
  return { allowed: true, used: used + 1, dailyLimit };
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.GEMINI_API_KEY) {
      return jsonResp({ error: 'Server AI key is not configured yet.' }, 503);
    }

    const user = await verifySupabaseUser(request.headers.get('Authorization'), env);
    if (!user) {
      return jsonResp({ error: 'Please sign in to use EquiCare AI.' }, 401);
    }

    const quota = await checkAndIncrementQuota(user.id, env);
    if (!quota.allowed) {
      return jsonResp(
        {
          error: `You’ve reached today’s beta AI allowance (${quota.dailyLimit} questions/day). Your offline guides and care tools still work anytime — quota resets tomorrow!`,
        },
        429
      );
    }

    const body = await request.json().catch(() => ({}));
    const parts = Array.isArray(body.parts) ? body.parts : [];
    if (!parts.length) {
      return jsonResp({ error: 'No prompt content provided.' }, 400);
    }

    const model = env.GEMINI_MODEL || DEFAULT_MODEL;
    const payload = {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    };
    if (body.systemInstruction) {
      payload.systemInstruction = { parts: [{ text: String(body.systemInstruction) }] };
    }

    const gemRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.GEMINI_API_KEY,
        },
        body: JSON.stringify(payload),
      }
    );

    const gemJson = await gemRes.json().catch(() => ({}));
    if (!gemRes.ok) {
      return jsonResp({ error: gemJson?.error?.message || `AI returned HTTP ${gemRes.status}` }, gemRes.status);
    }

    const text = (gemJson?.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || '')
      .join('\n')
      .trim();

    return jsonResp({ ok: true, text, remainingToday: Math.max(0, quota.dailyLimit - quota.used) });
  } catch (err) {
    return jsonResp({ error: err.message || 'AI request failed.' }, 500);
  }
}
