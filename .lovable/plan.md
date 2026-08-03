# Brandbridge Multi-Tenant SaaS — Production Hardening

This turns the existing project into a true multi-tenant platform where `brandbridgeweb.site` is Brandbridge itself and every school lives on its own subdomain (or connected custom domain). The core scaffolding (schools table, `school_domains`, tenant resolver, RLS, storage bucket, wizard, management surface, domain verification, SSL polling) already exists — this plan closes the gaps that make it a real SaaS.

## Scope (one turn)

1. **Platform host vs tenant host split**
   - Treat `brandbridgeweb.site` (apex) and `www.brandbridgeweb.site` as the **Brandbridge platform host**. Everything else is a tenant.
   - Update `src/lib/tenant.functions.ts` `resolveTenant()`:
     - If host matches the platform apex/www → return `{ platform: true, school: null }`.
     - If host is `<slug>.brandbridgeweb.site` → look up school by `subdomain`/`slug` directly (skip `school_domains`).
     - Else → look up in `school_domains` (custom domain).
     - Keep `?school=` deep-link and cookie override (super-admin only) as today.
   - Root route (`__root.tsx`) uses the returned flag to decide title/theme; platform host uses Brandbridge branding, not a school's.
   - `src/routes/index.tsx` renders **Brandbridge landing** when `platform: true`, and the school homepage otherwise. Same pattern for `/about`, `/contact` → platform variants.

2. **Automatic unique subdomain on school creation**
   - `src/lib/school-provision.functions.ts`: after slug generation, compute a unique subdomain (kebab from name, strip non-`[a-z0-9-]`, collision check against `schools.subdomain` + `school_domains.domain`, append `-2`, `-3`, …).
   - Persist to `schools.subdomain` **and** insert a `school_domains` row with `kind='subdomain'`, `domain='<sub>.brandbridgeweb.site'`, `verified=true`, `ssl_status='active'`, `is_primary=true` (when no custom primary exists).
   - Wizard result screen shows the live subdomain URL with copy button.

3. **Custom domain redirect to primary**
   - In `src/server.ts` (or a small middleware before handing off to the TSS server entry): if the incoming host is a tenant subdomain AND that school has a verified custom domain marked `is_primary=true` with `redirect_to_primary=true`, 301 to `https://<primary>/<path>`.
   - Domain manager UI already exposes primary/secondary + `redirect_to_primary`; wire the toggle to update the row.

4. **Domain Manager real actions**
   - `brandbridge.$id.tsx` Domains tab: add buttons Set Primary, Toggle Force HTTPS, Toggle Redirect to Primary, Copy DNS Records (TXT + A `185.158.133.1` + CNAME to `<sub>.brandbridgeweb.site`), Remove Domain, Test Connection (calls `checkSslFn`), and the existing Verify DNS + Check SSL.
   - Statuses map to labels required by spec (Connected, Pending DNS, SSL Pending, SSL Active, Verification Failed, Expired, Invalid DNS).

5. **School-scoped storage prefixing**
   - New helper `src/lib/school-storage.ts`: `schoolPath(schoolId, kind, filename)` → `${schoolId}/${kind}/${crypto.randomUUID()}-${filename}`.
   - Update every uploader (gallery admin, wizard `LogoField`, homework attachments) to route through it. The existing storage RLS policy already scopes by first path segment = school id, so this just enforces the convention consistently.

6. **Super Admin real actions on `brandbridge.index.tsx` / `$id.tsx`**
   Wire the remaining placeholder buttons to server functions in a new `src/lib/school-admin.functions.ts` (all `requireSupabaseAuth` + `is_super_admin` check):
   - `suspendSchoolFn` → sets `status='suspended'`; tenant resolver already filters `status='active'` so suspended schools show a "Suspended" page instead of 404.
   - `resumeSchoolFn` → back to `active`.
   - `deleteSchoolFn` → soft delete (`deleted_at`, `status='suspended'`), cascade handled by FKs.
   - `cloneSchoolFn` → copies school row + pages + branding into a new school with a fresh subdomain (students/staff not cloned).
   - `backupSchoolFn` → returns a JSON dump of school-owned rows for download.
   - `impersonateSchoolAdminFn` → sets the `bb_tenant` cookie to that school's slug and returns redirect target `/admin`.
   - Suspended-school gate: add a `SuspendedNotice` in `SiteShell` when `school.status !== 'active'`.

7. **Platform landing/marketing routes**
   - Add `src/components/platform/PlatformLanding.tsx` and render it from `src/routes/index.tsx` when `platform: true`. Contents: hero, features, pricing tiers (from `subscription_plans`), CTA to `/auth` (super admin sign-in) and "Book a demo" mailto.
   - Hide school SiteHeader nav on platform host; show a lightweight Brandbridge nav instead.

8. **Guardrails**
   - `SiteHeader` school switcher only renders on non-platform host AND for super admins.
   - `School Admin` routes (`/admin/*`) reject requests where the acting user's `user_roles.school_id` ≠ resolved tenant school id (except super admins).

## Out of scope this turn

- Real billing/payment provider integration (subscription rows exist; auto-suspend on expiry stays a follow-up).
- Automated Let's Encrypt issuance (SSL status already polls edge; issuance itself is host-platform-managed).
- Per-tenant separate DB — we stay on shared schema + RLS, which is the correct SaaS pattern here.

## Technical notes

- Subdomain regex: `^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$`. Reserved list: `www`, `app`, `api`, `admin`, `mail`, `auth`, `static`, `cdn`, `docs`, `support`, `status`, `brandbridge`.
- Wildcard DNS `*.brandbridgeweb.site` at the platform level is required for subdomains to resolve; documented in the Domains tab, not something the app itself can create.
- `resolveTenant` result type widens to `{ platform: boolean; school: School | null }`; all consumers already narrow on `school`, but I'll update `__root.tsx`, `SiteHeader`, and `SiteShell` explicitly.
- Migration adds: `schools.subdomain` unique (already exists per schema), `school_domains.redirect_to_primary` (exists), plus a partial unique index on `(school_id) WHERE is_primary` to keep one primary per school.

Ready to implement on approval.
