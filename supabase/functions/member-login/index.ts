import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { getCorsHeaders } from '../_shared/cors.ts';

function jsonResponse(body: unknown, status: number, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  // Handle CORS preflight before any auth or body validation
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error('member-login: missing required Supabase environment variables');
      return jsonResponse({ error: 'Server configuration incomplete' }, 500, corsHeaders);
    }

    let payload: Record<string, unknown>;
    try {
      payload = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400, corsHeaders);
    }

    const rawId = String(payload?.identifier ?? '').trim();
    const secret = String(payload?.password ?? '');

    if (!rawId || !secret) {
      return jsonResponse(
        { error: 'Mobile number or email and password are required' },
        400,
        corsHeaders
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const isEmail = rawId.includes('@');
    const normalizedMobile = rawId.replace(/\D/g, '');

    if (!isEmail && (normalizedMobile.length < 8 || normalizedMobile.length > 15)) {
      return jsonResponse({ error: 'Invalid mobile/email or password' }, 401, corsHeaders);
    }

    let profile: { id: string; active: boolean } | null = null;
    if (isEmail) {
      const { data, error: profErr } = await adminClient
        .from('profiles')
        .select('id, active')
        .eq('email', rawId.toLowerCase())
        .maybeSingle();
      if (profErr) console.error('member-login profile lookup error:', profErr.message);
      profile = data;
    } else {
      // Match exact normalized mobile or last 10 digits if country code was included
      const last10 = normalizedMobile.length > 10 ? normalizedMobile.slice(-10) : normalizedMobile;
      const { data, error: profErr } = await adminClient
        .from('profiles')
        .select('id, active')
        .or(`mobile.eq.${normalizedMobile},mobile.eq.${last10}`)
        .limit(1)
        .maybeSingle();
      if (profErr) console.error('member-login profile lookup error:', profErr.message);
      profile = data;
    }

    if (!profile) {
      console.warn('member-login: profile not found', { isEmail });
      return jsonResponse({ error: 'Invalid mobile/email or password' }, 401, corsHeaders);
    }

    if (!profile.active) {
      console.warn('member-login: inactive profile blocked', { profileId: profile.id });
      return jsonResponse(
        { error: 'Your account has been deactivated. Please contact your chapter Admin.' },
        403,
        corsHeaders
      );
    }

    const { data: authData, error: authUserErr } = await adminClient.auth.admin.getUserById(
      profile.id
    );

    if (authUserErr || !authData.user?.email) {
      console.error('member-login: auth user lookup failed', { profileId: profile.id });
      return jsonResponse({ error: 'Invalid mobile/email or password' }, 401, corsHeaders);
    }

    const anonClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: signInData, error: signInErr } = await anonClient.auth.signInWithPassword({
      email: authData.user.email,
      password: secret,
    });

    if (signInErr || !signInData.session) {
      console.warn('member-login: password verification failed', {
        profileId: profile.id,
        code: signInErr?.code ?? 'no_session',
      });
      return jsonResponse({ error: 'Invalid mobile/email or password' }, 401, corsHeaders);
    }

    console.info('member-login: authenticated', { profileId: profile.id });

    return jsonResponse(
      {
        session: signInData.session,
      },
      200,
      corsHeaders
    );
  } catch (err) {
    console.error('member-login unexpected error:', err);
    return jsonResponse({ error: 'Authentication failed' }, 500, corsHeaders);
  }
});
