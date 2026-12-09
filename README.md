# BNI Tycoon Growth Team CRM

A production-ready, mobile-first CRM built with **React, Vite, TypeScript, Tailwind CSS, and Supabase** for the 12-member BNI Tycoon Growth Team.

## Key Features

- **Role-Based Access Control (Admin & Member)**: Enforced in both React UI and Supabase PostgreSQL Row Level Security (RLS) + privilege-escalation triggers.
- **Admin-Only Member Provisioning**: Secure Edge Function (`admin-members`) creates Supabase Auth users with unique random temporary passwords, prevents duplicate mobile/email records, supports password resets, and manages active/inactive status.
- **Mobile or Email Login (`member-login`)**: Supports members with or without email addresses. Forces password change on first login when `must_change_password` is `true`.
- **Personalized Growth Dashboard**: Dynamic team stats, 5 KPI cards with 60-day induction goal progress bar, personal member metrics, and the complete shared prospect pipeline.
- **Intelligent 8-Tier Prospect Sorting**: Prioritizes the logged-in user's overdue, due-today, and upcoming follow-ups above other team members' prospects while keeping the entire shared pipeline visible.
- **9 Exact Pipeline Stages**: `New Lead`, `Contacted`, `Interested`, `Invited`, `Confirmed`, `Visited`, `Application`, `Inducted`, `Not Interested`.
- **Follow-ups, Visual Pipeline, Reports, & Settings**: Dedicated mobile-first views with `tel:` call links, debounced search, date filters, and audit logging.

---

## 1. Environment Setup

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your Supabase project public credentials (never put `service_role` keys in `VITE_*` variables):

```env
VITE_SUPABASE_URL=https://nflhvdjsldhejuesmsxb.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-or-publishable-key
```

---

## 2. Database Migrations & RLS Setup

Apply the SQL migrations in order against your Supabase project (`nflhvdjsldhejuesmsxb`):

1. `supabase/migrations/0001_initial_schema.sql` — Creates `profiles`, `prospects`, `follow_up_history`, `activity_logs`, `team_settings`, indexes, constraints, and `updated_at` triggers.
2. `supabase/migrations/0002_rls_policies.sql` — Enables RLS on all tables, adds `is_admin()` / `is_active_member()` helpers, privilege-escalation guard triggers, and role-scoped policies.

Using Supabase CLI:

```bash
npx supabase link --project-ref nflhvdjsldhejuesmsxb
npx supabase db push
```

---

## 3. Deploy Supabase Edge Functions

Deploy both Edge Functions so member login (mobile/email) and admin member provisioning work securely:

```bash
npx supabase functions deploy admin-members
npx supabase functions deploy member-login
```

---

## 4. Seed the 12 Initial Team Members

Run the secure seed script locally using your Supabase `service_role` key (never committed to git). It generates a unique random temporary password for each member and sets `must_change_password = true`:

```bash
SUPABASE_URL=https://nflhvdjsldhejuesmsxb.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
ADMIN_MOBILE=7550067707 \
node supabase/seed/seed-members.mjs
```

Share each member's one-time temporary password securely. They will be prompted to set a new password upon first login.

---

## 5. Local Development, Testing & Production Build

```bash
npm install
npm run dev        # Start local dev server
npm run lint       # TypeScript type-check (tsc --noEmit)
npm run test       # Run Vitest unit & component tests
npm run build      # Production build (tsc -b && vite build)
```

---

## 6. Deployment

Deploy the `dist/` output to Vercel, Netlify, or Cloudflare Pages with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` configured in the hosting provider's environment settings, and configure SPA fallback routing to `index.html`.
