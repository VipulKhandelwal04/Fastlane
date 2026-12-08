# ADR 0001: Supabase in the Mumbai region as the backend

- **Status:** Proposed
- **Date:** 2026-12-08
- **Design doc:** [docs/backend-design.md](../backend-design.md)

## Context

Fastlane is a frontend-only SPA (Vite, React, TypeScript) deployed on Vercel. All data is hardcoded in `src/data/*` and in inline arrays in 45 screens. State persists only in the browser's `localStorage`. Roles are picked from a persona switcher, and `src/data/roles.tsx` describes its RBAC as "not a hardened auth layer". The product reads as a demo, not a working system.

To become a real product the app needs a database, real sign-in for two kinds of users (internal staff and supplier contacts), an API with server-side permission checks, transactional email (invitations), and private file storage (supplier documents).

The data includes supplier PAN, GSTIN, bank account numbers and IFSC codes, and signatory names and emails. This is personal data under India's DPDP Act 2023. The product already presents ISO 27001 and CERT-In alignment. Keeping data at rest in India is the simplest defensible position.

## Decision

Use **Supabase**, with the project hosted in **AWS ap-south-1 (Mumbai)**:

- **Postgres** is the system of record. Schema changes are SQL migrations committed under `supabase/migrations/`.
- **Supabase Auth** handles sign-in. Staff use email and password or a magic link. Suppliers use a magic link or an email OTP. Public sign-up is off; every account is created by an invitation or by an admin.
- **Row-Level Security (RLS)** is the permission layer. Policies mirror `ROLE_DEFS` in `src/data/roles.tsx`. The database becomes the source of truth; the frontend helpers only decide what to show.
- **Supabase Storage** holds supplier documents in a private bucket and serves them through short-lived signed URLs.
- **Edge Functions** handle work that needs secrets or third-party calls: sending invitation email and calling GSTIN, bank-verification, e-sign and ERP providers.
- **Custom SMTP** (Amazon SES in ap-south-1 is the default choice) replaces Supabase's rate-limited built-in mailer.
- The SPA stays on Vercel. It holds only the public `anon` key. The `service_role` key exists only in Edge Functions and CI.

## Alternatives considered

| Option | Why not chosen |
|---|---|
| Own Node API (Hono or Fastify) with RDS Postgres and S3 on AWS Mumbai | Most control and portability, but about 2–3x the build and operations effort. We would have to build auth, file access control and migrations tooling ourselves. |
| Vercel Functions with Neon Postgres | Keeps one vendor for deploys, but Indian data residency is weaker and auth and file storage would still be separate products. |

## Consequences

**Positive**

- One managed platform covers database, auth, storage and functions. That is the shortest path from demo to a working product.
- Permissions are enforced in the database, so a URL typed into the browser can no longer reach data the role should not see. This closes review findings P1, P2 and P4 at the data level.
- Generated TypeScript types (`supabase gen types`) keep the frontend and schema in step.

**Negative and risks**

- **Vendor lock-in.** This is moderate. The data is plain Postgres and the policies are plain SQL, so a later move to self-managed Postgres is possible. Auth and Storage would need replacement.
- **RLS mistakes leak data silently.** Mitigation: every policy gets a pgTAP test, and CI blocks a merge when one fails.
- **Edge Function region.** Functions may run outside India by default. Confirm regional invocation is available and pin functions that touch personal data to Mumbai before go-live.
- **Plan cost.** Point-in-time recovery, longer log retention and compliance reports need a paid plan.
- **Data processing agreement.** A DPA with Supabase and with the email provider is needed before real supplier data goes in.
