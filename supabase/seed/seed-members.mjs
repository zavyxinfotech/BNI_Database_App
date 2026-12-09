/**
 * Secure Initial Team Member Seed & Reconciliation Script
 *
 * Audits existing Supabase Auth users and public.profiles, reconciles the 12 BNI Tycoon
 * Growth Team members without creating duplicates, ensures Sakthivel M (7550067707) is
 * the sole admin, and provisions missing accounts with unique random temporary passwords.
 *
 * Never logs API keys or temporary passwords to stdout.
 *
 * Usage:
 *   SUPABASE_URL=https://nflhvdjsldhejuesmsxb.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
 *   ADMIN_MOBILE=7550067707 \
 *   node supabase/seed/seed-members.mjs
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const INITIAL_MEMBERS = [
  { full_name: 'Vimal Kumar V', mobile: '9942920082' },
  { full_name: 'AtchayaRagavan R', mobile: '9952261324' },
  { full_name: 'KishoreKumar G', mobile: '8825844141' },
  { full_name: 'Bharanitharan Subramaniam', mobile: '9597375126' },
  { full_name: 'Er.S.Gugan', mobile: '8903617702' },
  { full_name: 'Maheswaran Somasundaram', mobile: '8438084287' },
  { full_name: 'Santhosh Kumar S', mobile: '9578685266' },
  { full_name: 'Arun Kumar V V', mobile: '9976252072' },
  { full_name: 'Nandhini V', mobile: '9976282133' },
  { full_name: 'Vignesh A', mobile: '9940445736' },
  { full_name: 'Elangovan', mobile: '9842508477' },
  { full_name: 'Sakthivel M', mobile: '7550067707' },
];

function generateRandomPassword(length = 12) {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += charset[bytes[i] % charset.length];
  }
  return out;
}

async function main() {
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const adminMobile = (process.env.ADMIN_MOBILE || '7550067707').replace(/\D/g, '');

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.');
    process.exit(1);
  }

  if (serviceRoleKey.startsWith('sb_publishable_')) {
    console.error('Error: SUPABASE_SERVICE_ROLE_KEY cannot be a publishable key. Use the service_role or sb_secret key.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log('Auditing existing Auth users and profiles...');
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) {
    console.error('Failed to list auth users:', listErr.message);
    process.exit(1);
  }

  const authUsersByEmail = new Map();
  const authUsersByMobile = new Map();
  for (const u of listData?.users ?? []) {
    if (u.email) authUsersByEmail.set(u.email.toLowerCase(), u);
    const metaMobile = String(u.user_metadata?.mobile ?? '').replace(/\D/g, '');
    if (metaMobile) authUsersByMobile.set(metaMobile, u);
  }

  console.log(
    `Found ${listData?.users?.length ?? 0} existing Auth user(s). Reconciling ${INITIAL_MEMBERS.length} BNI Tycoon Growth Team members...`
  );

  const summary = [];
  const issuedCredentials = [];

  for (const member of INITIAL_MEMBERS) {
    const mobile = member.mobile.replace(/\D/g, '');
    const expectedRole = mobile === adminMobile ? 'admin' : 'member';
    const authEmail = `${mobile}@member.bnitycoon.local`;

    const { data: existingProfile, error: selectErr } = await supabase
      .from('profiles')
      .select('id, role, active')
      .eq('mobile', mobile)
      .maybeSingle();

    if (selectErr) {
      summary.push({ name: member.full_name, mobile, role: expectedRole, status: `READ_ERR: ${selectErr.message}` });
      continue;
    }

    if (existingProfile) {
      if (existingProfile.role !== expectedRole) {
        const { error: roleErr } = await supabase
          .from('profiles')
          .update({ role: expectedRole })
          .eq('id', existingProfile.id);
        summary.push({
          name: member.full_name,
          mobile,
          role: expectedRole,
          status: roleErr ? `ROLE_ERR: ${roleErr.message}` : `ROLE_UPDATED_TO_${expectedRole.toUpperCase()}`,
        });
      } else {
        summary.push({ name: member.full_name, mobile, role: existingProfile.role, status: 'ALREADY_EXISTS' });
      }
      continue;
    }

    const existingAuth =
      authUsersByEmail.get(authEmail.toLowerCase()) || authUsersByMobile.get(mobile);

    if (existingAuth) {
      const { error: reconcileErr } = await supabase.from('profiles').insert({
        id: existingAuth.id,
        full_name: member.full_name.trim().replace(/\s+/g, ' ').toUpperCase(),
        mobile,
        email: existingAuth.email?.endsWith('@member.bnitycoon.local') ? null : existingAuth.email ?? null,
        role: expectedRole,
        active: true,
        must_change_password: expectedRole === 'admin',
      });

      summary.push({
        name: member.full_name,
        mobile,
        role: expectedRole,
        status: reconcileErr ? `RECONCILE_ERR: ${reconcileErr.message}` : 'RECONCILED_PROFILE',
      });
      continue;
    }

    const tempPassword = expectedRole === 'admin' ? generateRandomPassword(12) : mobile;

    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email: authEmail,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: member.full_name, mobile },
    });

    if (authErr || !authData.user) {
      summary.push({
        name: member.full_name,
        mobile,
        role: expectedRole,
        status: `AUTH_ERR: ${authErr?.message ?? 'unknown'}`,
      });
      continue;
    }

    const { error: profileErr } = await supabase.from('profiles').insert({
      id: authData.user.id,
      full_name: member.full_name.trim().replace(/\s+/g, ' ').toUpperCase(),
      mobile,
      email: null,
      role: expectedRole,
      active: true,
      must_change_password: expectedRole === 'admin',
    });

    if (profileErr) {
      await supabase.auth.admin.deleteUser(authData.user.id);
      summary.push({
        name: member.full_name,
        mobile,
        role: expectedRole,
        status: `PROFILE_ERR: ${profileErr.message}`,
      });
      continue;
    }

    issuedCredentials.push({
      full_name: member.full_name,
      mobile,
      role: expectedRole,
      temporary_password: tempPassword,
    });
    summary.push({ name: member.full_name, mobile, role: expectedRole, status: 'CREATED' });
  }

  console.table(summary);

  if (issuedCredentials.length > 0) {
    const outPath = path.resolve('supabase/seed/.seed-credentials.local.json');
    fs.writeFileSync(outPath, JSON.stringify(issuedCredentials, null, 2), { mode: 0o600 });
    console.log(
      `\nSaved ${issuedCredentials.length} one-time temporary password(s) to ${outPath} (gitignored). Share them securely and delete the file afterward.`
    );
  }
}

main().catch((err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : 'Unexpected error');
  process.exit(1);
});
