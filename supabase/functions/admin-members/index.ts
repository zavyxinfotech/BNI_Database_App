import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { getCorsHeaders } from '../_shared/cors.ts';

function normalizeMobile(raw: string): string {
  return raw.replace(/\D/g, '');
}

function generateTempPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);

  const chars = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
    symbols[bytes[3] % symbols.length],
  ];
  for (let i = 4; i < length; i++) {
    chars.push(all[bytes[i] % all.length]);
  }
  return chars.sort(() => (crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 0 ? 1 : -1)).join('');
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  const jsonResponse = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse({ error: 'Server configuration incomplete' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return jsonResponse({ error: 'Missing authorization token' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify caller identity directly via Supabase Auth using their JWT
    const {
      data: { user: caller },
      error: authError,
    } = await adminClient.auth.getUser(jwt);

    if (authError || !caller) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401);
    }

    // Verify caller is an active admin in profiles
    const { data: callerProfile, error: profileErr } = await adminClient
      .from('profiles')
      .select('id, role, active')
      .eq('id', caller.id)
      .single();

    if (profileErr || !callerProfile || callerProfile.role !== 'admin' || !callerProfile.active) {
      return jsonResponse({ error: 'Forbidden: Admin privileges required' }, 403);
    }

    let payload: Record<string, unknown>;
    try {
      payload = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body' }, 400);
    }
    const { action } = payload ?? {};

    if (action === 'create') {
      const fullName = String(payload.full_name ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
      const rawMobile = String(payload.mobile ?? '').trim();
      const mobile = normalizeMobile(rawMobile);
      const email = payload.email ? String(payload.email).trim().toLowerCase() : null;
      const role = payload.role === 'admin' ? 'admin' : 'member';
      const active = payload.active !== false;
      const providedPassword = payload.initial_password ? String(payload.initial_password) : '';
      const mustChangePassword =
        typeof payload.must_change_password === 'boolean' ? payload.must_change_password : true;

      if (fullName.length < 2) {
        return jsonResponse({ error: 'Full name must be at least 2 characters' }, 400);
      }
      if (mobile.length < 8 || mobile.length > 15) {
        return jsonResponse({ error: 'Valid mobile number (8-15 digits) is required' }, 400);
      }
      if (providedPassword && providedPassword.length < 8) {
        return jsonResponse({ error: 'Password must be at least 8 characters' }, 400);
      }

      // Check duplicate mobile
      const { data: existingMobile } = await adminClient
        .from('profiles')
        .select('id')
        .eq('mobile', mobile)
        .maybeSingle();

      if (existingMobile) {
        return jsonResponse({ error: 'A member with this mobile number already exists' }, 409);
      }

      // Check duplicate email if provided
      if (email) {
        const { data: existingEmail } = await adminClient
          .from('profiles')
          .select('id')
          .eq('email', email)
          .maybeSingle();

        if (existingEmail) {
          return jsonResponse({ error: 'A member with this email address already exists' }, 409);
        }
      }

      const tempPassword =
        providedPassword || (role === 'admin' ? generateTempPassword(12) : mobile);
      const authEmail = email || `${mobile}@member.bnitycoon.local`;

      const { data: createdUser, error: createUserErr } = await adminClient.auth.admin.createUser({
        email: authEmail,
        password: tempPassword,
        email_confirm: true,
        ban_duration: active ? 'none' : '876000h',
        user_metadata: { full_name: fullName, mobile },
      });

      if (createUserErr || !createdUser.user) {
        return jsonResponse({ error: createUserErr?.message || 'Failed to create auth user' }, 400);
      }

      const { data: newProfile, error: insertErr } = await adminClient
        .from('profiles')
        .insert({
          id: createdUser.user.id,
          full_name: fullName,
          mobile,
          email,
          role,
          active,
          must_change_password: mustChangePassword,
        })
        .select()
        .single();

      if (insertErr) {
        await adminClient.auth.admin.deleteUser(createdUser.user.id);
        return jsonResponse({ error: 'Failed to create member profile' }, 500);
      }

      await adminClient.from('activity_logs').insert({
        actor_id: caller.id,
        action: 'member_created',
        entity_type: 'profile',
        entity_id: newProfile.id,
        metadata: { full_name: fullName, role, active },
      });

      return jsonResponse({ member: newProfile, temporaryPassword: tempPassword }, 201);
    }

    if (action === 'update') {
      const memberId = String(payload.id ?? '');
      if (!memberId) {
        return jsonResponse({ error: 'Member id is required' }, 400);
      }

      const fullName = String(payload.full_name ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
      const mobile = normalizeMobile(String(payload.mobile ?? ''));
      const email = payload.email ? String(payload.email).trim().toLowerCase() : null;
      const role = payload.role === 'admin' ? 'admin' : 'member';
      const active = Boolean(payload.active);

      if (memberId === caller.id && (!active || role !== 'admin')) {
        return jsonResponse({ error: 'You cannot deactivate or demote your own admin account' }, 400);
      }

      const { data: targetProfile } = await adminClient
        .from('profiles')
        .select('mobile')
        .eq('id', memberId)
        .maybeSingle();

      if (targetProfile?.mobile === '7550067707' && (!active || role !== 'admin')) {
        return jsonResponse(
          { error: 'The permanent chapter Admin (Sakthivel M) cannot be demoted or deactivated' },
          400
        );
      }

      if (fullName.length < 2 || mobile.length < 8) {
        return jsonResponse({ error: 'Valid name and mobile number are required' }, 400);
      }

      // Duplicate checks excluding current member
      const { data: dupMobile } = await adminClient
        .from('profiles')
        .select('id')
        .eq('mobile', mobile)
        .neq('id', memberId)
        .maybeSingle();

      if (dupMobile) {
        return jsonResponse({ error: 'Another member already uses this mobile number' }, 409);
      }

      if (email) {
        const { data: dupEmail } = await adminClient
          .from('profiles')
          .select('id')
          .eq('email', email)
          .neq('id', memberId)
          .maybeSingle();

        if (dupEmail) {
          return jsonResponse({ error: 'Another member already uses this email address' }, 409);
        }
      }

      const authEmail = email || `${mobile}@member.bnitycoon.local`;
      const { error: authUpdateErr } = await adminClient.auth.admin.updateUserById(memberId, {
        email: authEmail,
        email_confirm: true,
        ban_duration: active ? 'none' : '876000h',
        user_metadata: { full_name: fullName, mobile },
      });

      if (authUpdateErr) {
        return jsonResponse({ error: authUpdateErr.message }, 400);
      }

      const { data: updatedProfile, error: updateErr } = await adminClient
        .from('profiles')
        .update({
          full_name: fullName,
          mobile,
          email,
          role,
          active,
        })
        .eq('id', memberId)
        .select()
        .single();

      if (updateErr) {
        return jsonResponse({ error: 'Failed to update member profile' }, 500);
      }

      await adminClient.from('activity_logs').insert({
        actor_id: caller.id,
        action: 'member_updated',
        entity_type: 'profile',
        entity_id: memberId,
        metadata: { full_name: fullName, role, active },
      });

      return jsonResponse({ member: updatedProfile });
    }

    if (action === 'reset_password') {
      const memberId = String(payload.id ?? '');
      if (!memberId) {
        return jsonResponse({ error: 'Member id is required' }, 400);
      }

      const { data: targetMember, error: targetErr } = await adminClient
        .from('profiles')
        .select('id, mobile, role')
        .eq('id', memberId)
        .maybeSingle();

      if (targetErr || !targetMember) {
        return jsonResponse({ error: 'Member not found' }, 404);
      }

      const mode = String(payload.mode ?? 'random');
      const providedPassword = payload.new_password ? String(payload.new_password).trim() : '';

      let tempPassword = '';
      let mustChangePassword = true;

      if (mode === 'mobile') {
        if (targetMember.role === 'admin') {
          return jsonResponse(
            { error: 'Admin password cannot be reset to a mobile number' },
            400
          );
        }
        const mobileDigits = normalizeMobile(String(targetMember.mobile ?? ''));
        if (mobileDigits.length < 8) {
          return jsonResponse({ error: 'Member mobile number is invalid for password reset' }, 400);
        }
        tempPassword = mobileDigits;
        mustChangePassword = payload.force_change === false ? false : true;
      } else if (providedPassword) {
        if (providedPassword.length < 8) {
          return jsonResponse({ error: 'Password must be at least 8 characters' }, 400);
        }
        tempPassword = providedPassword;
      } else {
        tempPassword = generateTempPassword(12);
      }

      const { error: resetErr } = await adminClient.auth.admin.updateUserById(memberId, {
        password: tempPassword,
      });

      if (resetErr) {
        return jsonResponse({ error: resetErr.message }, 400);
      }

      await adminClient
        .from('profiles')
        .update({ must_change_password: mustChangePassword })
        .eq('id', memberId);

      await adminClient.from('activity_logs').insert({
        actor_id: caller.id,
        action: 'member_password_reset',
        entity_type: 'profile',
        entity_id: memberId,
        metadata: { must_change_password: mustChangePassword, mode },
      });

      return jsonResponse({
        success: true,
        temporaryPassword: tempPassword,
        mustChangePassword,
      });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch (err) {
    console.error('admin-members error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
