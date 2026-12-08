# Backend design: from demo to product

- **Status:** Draft for review
- **Date:** 2026-12-08
- **Stack decision:** [ADR 0001: Supabase in Mumbai](adr/0001-supabase-mumbai-backend.md)

## 1. Goal and scope

Replace the hardcoded demo data and the persona switcher with a real backend. When this work is done, every screen reads and writes real records, every user signs in as themselves, and permissions are enforced on the server.

**In scope**

- Database and schema
- Sign-in for staff and suppliers
- Server-side permissions
- Invitation email
- Document storage
- Audit trail
- Migrating all 45 screens off `src/data/*`
- Local dev seed data

**Out of scope for now**

- **Staff SSO.** It comes later; the `ssoOnly` flag stays in the schema.
- **Multi-tenancy.** This design assumes one buying organisation per deployment; see §10.
- **The `aiSummary` field.** No LLM work is included.
- **Live third-party integrations.** GSTIN lookup, bank verification, e-sign and ERP each start as a stub behind a clear interface. Each goes live once a provider is chosen.

## 2. Current state

| Area | Today |
|---|---|
| Data | `src/data/*.ts(x)`, about 2,700 lines of constants, plus inline arrays in screens |
| Persistence | `localStorage` keys `nw-onboarding-progress`, `nw-support-tickets`, `nw-session-role`, `nw-view-as`, `nw-supplier-session` |
| Auth | Persona picker; supplier "sign-in" is `findSupplierByEmail` against a constant |
| Permissions | `ROLE_DEFS` and the `canSee*` and `canInviteSupplier` helpers in `src/data/roles.tsx`, applied only in the UI |
| Cross-actor flows | Simulated in one browser through `OnboardingProvider` (re-upload requests, contracts, escalations) |

## 3. Architecture

```
Browser (SPA on Vercel)
  │  supabase-js (anon key + user JWT)
  ▼
Supabase project, ap-south-1 (Mumbai)
  ├─ Auth            staff: email+password / magic link · suppliers: magic link / OTP
  ├─ Postgres        tables + RLS policies + views + pg_cron (SLA timers)
  ├─ Storage         private bucket "supplier-documents", signed URLs
  └─ Edge Functions  send-invitation, accept-invitation, gstin-lookup*, bank-verify*,
                     esign-send*, erp-create-vendor*        (* stub first)
        │
        └─► Amazon SES (ap-south-1) for email; providers for GSTIN / bank / e-sign / ERP
```

The frontend talks to the database directly through `supabase-js`, and RLS guards every row. Edge Functions are used only for work that needs a secret, a third-party call, or several writes that must succeed together.

## 4. Identity and roles

Supabase Auth has one `auth.users` table. Two profile tables hang off it, and a user has exactly one of them:

- **`staff_members`**: `user_id`, `full_name`, `role` (enum: requestor, procurement_head, it_security, finance, legal, director, admin), `team`, `active`, `sso_only`.
- **`supplier_contacts`**: `user_id`, `supplier_id`, `name`, `email`, `designation`, `is_signatory`.

A **custom access token hook** writes two claims into the JWT: `user_kind` (staff or supplier) and either `app_role` or `supplier_id`. RLS policies read these claims, so they make no extra joins.

Account creation is invite-only, and public sign-up is off:

- Admins create staff accounts from the Users & Roles screen, through an Edge Function that uses the service role.
- Supplier contacts are created when they accept an invitation (§7.1).

The admin-only "View as" feature stays as a UI preview. It must never change the JWT. Real permissions always follow the signed-in user.

## 5. Data model

The table names below reuse the codebase's terms. "Record" in the code is an **application**, keyed by `APP-YYYY-NNNNN`. Display-only fields from the constants are not stored; they are derived in the UI or in a view. Examples: `statusTone`, `relative`, `relativeTone`, `overviewKpis`.

| Table | Replaces | Key columns |
|---|---|---|
| `product_requests` | `PRODUCT_REQUESTS` | `ref`, `requester_id`, `product`, `category`, `preferred_vendor`, `budget_paise` (bigint, not a formatted string), `stage` (enum from `REQUEST_STAGES`), `raised_at`, `approved_at`, `parent_request_id` |
| `request_stage_events` | `stageDates` | `request_id`, `stage`, `at`, `actor_id` |
| `invitations` | `INVITATIONS`, `INVITATION` | `ref`, `request_id`, `supplier_email`, `purpose`, `state` (Live / Used / Expired / Superseded / Declined), `sent_by`, `sent_at`, `expires_at`, `token_hash`, `accepted_at`, `superseded_by` |
| `suppliers` | `SUPPLIER_ACCOUNTS`, `CompanyDetails` | `legal_name`, `trade_name`, `gstin` (unique), `pan`, `constitution`, `taxpayer_type`, `address`, `vendor_id` |
| `applications` | `RECORDS` | `ref`, `supplier_id`, `invitation_id`, `status`, `submitted_at`, `approved_at`, `reviewer_id`, `invited_by` |
| `application_steps` | `completed[]` in onboarding progress | `application_id`, `step`, `completed_at` |
| `review_tracks` | `tracks` | `application_id`, `track` (IT/Security / Finance / Legal), `state`, `assignee_id`, `sla_due_at` |
| `review_notes` | `reviewNotes` | `application_id`, `track`, `author_id`, `decision`, `body`, `at` |
| `verification_checks` | `verificationChecks` | `application_id`, `kind`, `status`, `detail`, `checked_at` |
| `security_reviews`, `security_documents` | `securityReview` | status, checks, evidence links |
| `documents` | `documents`, `DOC_TYPES` | `application_id`, `doc_type`, `storage_path`, `status` (Verified / In Review / Missing), `version`, `uploaded_by` |
| `reupload_requests` | `ReuploadRequest` | `application_id`, `doc_type`, `team`, `reason`, `requested_by`, `resolved_at` |
| `bank_accounts` | `BankingSlice`, `bankFields` | `application_id`, `ifsc`, `account_number_enc`, `account_last4`, `holder_name`, `name_match_status` |
| `signatories` | `SignatoriesSlice` | `application_id`, `name`, `designation`, `email` |
| `agreements` | `ContractRecord`, `AgreementInfo` | `application_id`, `status`, `sent_by`, `sent_at`, `signed_by`, `signed_at`, `provider_ref` |
| `escalations` | `EscalationLogEntry` | `application_id`, `track`, `action`, `actor_id`, `detail`, `at` |
| `messages` | `messages` | `application_id`, `author_id`, `body`, `at` |
| `support_tickets` | `supportTickets` | `id` (`TKT-nnnn`), `application_id`, `subject`, `category`, `priority`, `status`, `team`, timestamps |
| `rate_cards`, `rate_lines` | `RATE_CARD` | per supplier |
| `audit_events` | `history`, `evidence` | append-only; `entity`, `entity_id`, `action`, `actor_id`, `before`, `after`, `at` |

Rules:

- Money is stored as integer paise. Dates are stored as `timestamptz`.
- `audit_events` is written by triggers, never by the client. The record History tab reads from it.
- Bank account numbers are encrypted at rest. The method is Supabase Vault or app-level encryption in an Edge Function; this is decided in Phase 2. The UI only ever receives `account_last4`, except for roles where `canSeeBankDetails` is true.

## 6. Permissions (RLS)

Each policy is the server-side twin of a helper in `roles.tsx`:

| UI helper | Server rule |
|---|---|
| `canInviteSupplier` | Insert and update on `invitations` only for `procurement_head` and `admin` |
| `canSeeBankDetails` | Select of the full account number and IFSC only for `finance`, `director` and `admin`; all other users read the masked view |
| `canSeeTab` (per-track tabs) | Each review team reads all tracks but writes notes and decisions only on its own track |
| `queueForRole` | Implemented as a view filtered by role |
| Requestor scope | A requestor sees only their own `product_requests` and the applications linked to them |
| Supplier scope | A supplier contact sees only rows with their own `supplier_id`; they can write only while the application is in an editable state |

Storage objects live at `supplier-documents/{supplier_id}/{doc_type}/{uuid}`. The same supplier-scope and staff-role rules apply.

Every policy gets a **pgTAP test** covering an allowed actor and a denied actor. CI runs these tests on every PR.

## 7. Key flows

### 7.1 Invitation (first vertical slice)

1. A requestor raises a product request. An insert into `product_requests` writes a stage event.
2. The Procurement Head sends an invitation. The UI calls the `send-invitation` Edge Function, which:
   - checks the role,
   - creates a single-use token and stores only its hash,
   - marks any earlier live invite to that email as `Superseded`,
   - sends the email through SES.
3. The supplier opens the link. The `accept-invitation` function:
   - checks the token and its expiry,
   - creates the auth user, the `supplier_contacts` row and the `applications` row,
   - marks the invite `Used`,
   - signs the supplier in with a magic-link session.
4. The pg_cron job marks invites `Expired` when `expires_at` passes.

### 7.2 Supplier onboarding

The supplier works through Company, Documents, Banking and Signatories. Each step persists to its own table and records a row in `application_steps`. Submitting the application:

- moves it to In Review,
- opens three `review_tracks` with SLA due dates,
- notifies the reviewers.

### 7.3 Review, escalation and SLA

- Teams record decisions in `review_notes` and update `review_tracks.state`.
- When a team raises a re-upload request, the supplier's Documents step reopens.
- A pg_cron job flags SLA breaches and writes automatic escalations using `ESCALATION_CHAIN`. Manual escalations write `escalations` rows.

### 7.4 Agreement and Vendor ID

- When all tracks are approved, Legal sends the agreement. In Phase 4 this goes through the e-sign provider; until then a stub marks it signed.
- When the agreement is signed, `erp-create-vendor` returns the Vendor ID. A stub generates one until the ERP integration exists.

## 8. Frontend migration approach

- **Add a data-access layer**, `src/api/<domain>.ts`, with typed query and mutation functions over `supabase-js`, plus hooks built on TanStack Query. Screens import hooks, never `supabase` directly.
- **Migrate one vertical slice at a time.** A screen moves when its slice ships. The `src/data` constants for that slice are then deleted, not left behind.
- **Replace the providers:**
  - `RoleProvider` reads the role from the session.
  - `SupplierProvider` reads the signed-in contact.
  - `OnboardingProvider` and `SupportTicketsProvider` become query hooks.
  - The `localStorage` business-data keys and `demo.ts` are removed. Only UI preferences such as theme stay in `localStorage`.
- **Seed data for development:** the current constants move into `supabase/seed.sql` with matching seed users, one per role. Local and preview environments keep a realistic dataset. Production starts empty.
- **Handle loading, empty and error states** on every migrated screen. This is new UI work; the demo never needed it.

## 9. Delivery plan

The estimates below assume one engineer. They are rough and will be re-estimated after Phase 0.

| Phase | Scope | Exit criteria | Rough size |
|---|---|---|---|
| 0. Foundation | Supabase project in Mumbai; CLI, migrations and generated types in the repo; staff login replaces the persona picker; JWT role claim; RLS skeleton; pgTAP and typecheck in CI; Vercel environment variables | Staff sign in and see role-gated navigation from the database | ~1 wk |
| 1. Requests + invitations | §7.1 end to end; Product Requests, Send Invitation, Invitations Management and invitation confirmation screens | A real email invite reaches a real supplier login. P1, P2 and P4 are closed by RLS. | ~1–1.5 wk |
| 2. Supplier onboarding | §7.2; Storage uploads; encrypted banking; GSTIN lookup stub | A supplier submits a full application | ~1.5–2 wk |
| 3. Internal review | §7.3; tracks, notes, checks, re-uploads, escalations, SLA cron; queue views | An application moves from submitted to all tracks approved | ~1.5–2 wk |
| 4. Agreement + Vendor ID | §7.4; e-sign and ERP stubs, then real providers | Signed agreement and issued Vendor ID | ~1–2 wk (provider-dependent) |
| 5. Remaining screens | Support tickets, messages, rate card, dashboards and KPIs as views | No screen imports from `src/data` except UI config (`nav`, `theme`, `flow`) | ~1 wk |
| 6. Go-live hardening | See §11 | Go-live checklist signed off | ~1–2 wk |

The total is roughly **8–11 weeks**. Phases 2 and 3 can overlap once Phase 1's patterns are settled.

## 10. Open questions

These need an owner's decision before the phase shown.

| # | Question | Needed by |
|---|---|---|
| 1 | Single buying organisation per deployment, or multi-tenant SaaS? Multi-tenant adds `org_id` to every table and policy. | Phase 0 |
| 2 | Who are the launch admins? Which staff accounts are seeded? | Phase 0 |
| 3 | Email sender domain and provider (SES Mumbai assumed). Is the domain's SPF, DKIM and DMARC access available? | Phase 1 |
| 4 | Invitation expiry period (assumed 14 days) | Phase 1 |
| 5 | GSTIN lookup provider (a GSP or other API) | Phase 2 |
| 6 | Bank verification provider (penny drop or NPCI name match) | Phase 2 |
| 7 | Malware scanning for uploaded documents: required at launch? | Phase 2 |
| 8 | E-sign provider and signature type (Aadhaar eSign or DSC) | Phase 4 |
| 9 | ERP system and integration method for Vendor ID creation | Phase 4 |
| 10 | Data retention periods per entity, and the erasure process for DPDP data-principal requests | Phase 6 |
| 11 | Keep `aiSummary`? If yes, which model, and how is data residency handled? | Phase 5 |

## 11. Security, compliance and operations

Go-live checklist:

- **Residency:** data at rest stays in ap-south-1. Edge Functions that touch personal data are pinned to Mumbai. A DPA is signed with Supabase and the email provider.
- **DPDP:** a privacy notice and consent capture at supplier sign-up; a purpose-limited retention job; an erasure and export workflow; a named grievance contact.
- **CERT-In:** keep logs for 180 days and export them to durable storage; write a runbook for reporting incidents within 6 hours.
- **Secrets:** the `service_role` key never ships in the client. Provider keys live only in Edge Function secrets.
- **Backups:** point-in-time recovery is on, and a restore drill is done before go-live.
- **Observability:** Sentry runs in the SPA and the Edge Functions. Failed email sends and failed provider calls create alerts, not silent retries. A pg_cron health check covers the SLA and expiry jobs.
- **Testing:**
  - pgTAP for every RLS policy.
  - Vitest for `src/api` against a local Supabase.
  - A Playwright smoke test per vertical slice.
- **Review:** a security review of the RLS policies and Edge Functions before real supplier data goes in.

## 12. What happens if this is wrong

- **A wrong policy leaks or blocks data.** Mitigations:
  - pgTAP gates in CI.
  - Each slice ships behind its own deploy, so the blast radius is one domain.
  - Rollback is a forward migration.
- **Supabase does not fit later.** The schema is portable Postgres and the business rules live in SQL and thin functions. Moving to self-hosted Postgres plus a custom API means rewriting auth and storage access, not the data model.
- **The estimate is off.** Phase 0 is small on purpose and is re-estimated before Phase 1 starts. The open questions in §10 are the most likely source of slip, especially the provider choices.
