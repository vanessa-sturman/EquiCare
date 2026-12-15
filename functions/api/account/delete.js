// Cloudflare Pages Function: POST /api/account/delete
// Required by Apple App Store & NZ Privacy Act: lets a signed-in user permanently delete their account and all cascaded data.

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function onRequestPost({ request, env }) {
  try {
    const authHeader = request.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonResp({ error: 'Sign in required.' }, 401);
    }
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResp({ error: 'Cloud account service not configured.' }, 503);
    }

    // 1. Verify caller identity via their JWT
    const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: {
        Authorization: authHeader,
        apikey: env.SUPABASE_ANON_KEY,
      },
    });
    if (!userRes.ok) return jsonResp({ error: 'Invalid session.' }, 401);
    const user = await userRes.json();
    if (!user?.id) return jsonResp({ error: 'User not found.' }, 404);

    // 2. Permanently delete auth user (ON DELETE CASCADE removes public.user_states & public.ai_usage)
    const delRes = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
      method: 'DELETE',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
    });
    if (!delRes.ok) {
      const errText = await delRes.text().catch(() => '');
      return jsonResp({ error: `Could not delete account: ${errText.slice(0, 160)}` }, 500);
    }

    return jsonResp({ ok: true, deleted: true });
  } catch (err) {
    return jsonResp({ error: err.message || 'Account deletion failed.' }, 500);
  }
}
