import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Badge, type BadgeTone } from '../components/Badge';
import { Field } from '../components/Field';
import { AppShell } from '../components/shells/AppShell';
import { useOnboarding } from '../data/onboardingProgress';
import { useRole, canSeeNav } from '../data/roles';

/**
 * Suppliers Directory — data directory / list dashboard.
 * (app-shell + AI search + record cards). Uses the shared component library.
 */

// --- Types & data (would come from your API layer) ------------------------

// Onboarding lifecycle stage — this product only covers onboarding, not POs/engagements.
type OnboardingStage = 'Invited' | 'In Review' | 'Approved' | 'Active';

interface Supplier {
  name: string;
  stage: OnboardingStage;
  applicationRef: string;
  submittedOn: string;
  entity: string;
  domain: string;
  gstin: string;
  portalUsers: number;
  documents: string;
  /** Canonical vendor ID for ERP/PO — issued only once the supplier is approved. */
  vendorId?: string;
}

interface ParsedFilter {
  label: string;
  tone: 'neutral' | 'success';
}

const STAGE_TONE: Record<OnboardingStage, { tone: BadgeTone; icon: string }> = {
  Invited: { tone: 'neutral', icon: 'mail' },
  'In Review': { tone: 'warning', icon: 'hourglass_top' },
  Approved: { tone: 'info', icon: 'verified' },
  Active: { tone: 'success', icon: 'check_circle' },
};

const SUPPLIERS: Supplier[] = [
  {
    name: 'TechNova Solutions Ltd.',
    stage: 'Active',
    applicationRef: 'APP-2024-08815',
    submittedOn: 'Sep 07, 2025',
    entity: 'Private Limited',
    domain: 'Information Technology',
    gstin: '27AAACT2727Q1Z7',
    portalUsers: 4,
    documents: 'All verified',
    vendorId: 'V-100482',
  },
  {
    name: 'GlobeTrek Logistics Pvt. Ltd.',
    stage: 'In Review',
    applicationRef: 'APP-2024-08841',
    submittedOn: 'Jul 27, 2026',
    entity: 'Private Limited',
    domain: 'Freight & Logistics',
    gstin: '29AABCG1234K1Z2',
    portalUsers: 2,
    documents: '1 pending review',
  },
  {
    name: 'Contoso Heavy Industries Pvt. Ltd.',
    stage: 'In Review',
    applicationRef: 'APP-2024-08924',
    submittedOn: 'Jul 15, 2026',
    entity: 'Private Limited',
    domain: 'Industrial Manufacturing',
    gstin: '27AABCC1234M1Z8',
    portalUsers: 3,
    documents: '1 pending review',
  },
];

const FILTERS: ParsedFilter[] = [
  { label: 'Domain: IT', tone: 'neutral' },
  { label: 'Region: South Asia', tone: 'neutral' },
  { label: 'Status: Active', tone: 'success' },
];

// --- Regions --------------------------------------------------------------

function AiSearchCard() {
  const [query, setQuery] = useState('IT suppliers in India with active engagements');
  return (
    <Card accent className="p-6">
      <div className="flex items-start gap-4">
        <Icon name="auto_awesome" className="text-primary-container mt-1" />
        <div className="flex-grow w-full">
          <label htmlFor="ai-search" className="text-metadata text-on-surface-variant block mb-2">
            Describe what you are looking for
          </label>
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <input
              id="ai-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="active IT suppliers with no GSTIN"
              className="flex-grow border border-border-hairline rounded-lg px-4 py-2 text-body-base text-text-near-black focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
            />
            <button className="bg-surface-pure border border-border-hairline text-text-near-black text-body-base px-6 py-2 rounded-lg hover:bg-surface-container-low transition-colors whitespace-nowrap">
              Search
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-border-hairline flex flex-wrap items-center gap-2">
            <span className="text-mono-eyebrow text-text-faint uppercase mr-2">Read as:</span>
            {FILTERS.map((f) => (
              <span
                key={f.label}
                className={`flex items-center text-xs px-2 py-1 rounded-full ${
                  f.tone === 'success' ? 'bg-status-green/10 text-status-green' : 'bg-secondary-fixed text-on-secondary-fixed'
                }`}
              >
                {f.label}
                <button className="ml-1 opacity-70 hover:opacity-100" aria-label={`Remove ${f.label}`}>
                  <Icon name="close" className="text-[14px]" />
                </button>
              </span>
            ))}
            <button className="text-metadata text-primary ml-auto hover:underline">Clear all</button>
          </div>
        </div>
        <div className="hidden sm:block border border-border-hairline rounded px-2 py-0.5 text-mono-eyebrow text-text-faint self-start bg-surface-container-low">
          AI
        </div>
      </div>
    </Card>
  );
}

function SupplierCard({ supplier }: { supplier: Supplier }) {
  const navigate = useNavigate();
  const { reuploadRequests, issuedVendorId } = useOnboarding();
  const stage = STAGE_TONE[supplier.stage];
  const reuploadCount = reuploadRequests.filter((r) => r.ref === supplier.applicationRef).length;
  return (
    <Card>
      <div className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => navigate(`/record-compliance/${supplier.applicationRef}`)}
              className="text-headline-md text-text-near-black hover:text-primary hover:underline transition-colors text-left"
            >
              {supplier.name}
            </button>
            <Badge tone={stage.tone} icon={stage.icon} className="px-2 py-1">
              {supplier.stage}
            </Badge>
            {reuploadCount > 0 && (
              <Badge tone="warning" icon="upload_file" className="px-2 py-1">
                Re-upload requested
              </Badge>
            )}
          </div>
          <button
            onClick={() => navigate(`/record-compliance/${supplier.applicationRef}`)}
            className="text-metadata font-semibold text-primary-container hover:underline mt-2 sm:mt-0"
          >
            View record
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <Field label="Entity" value={supplier.entity} />
          <Field label="Domain" value={supplier.domain} />
          <Field label="GSTIN" value={supplier.gstin} mono />
          <Field label="Portal Users" value={supplier.portalUsers} mono />
        </div>

        {/* Onboarding status — replaces the former engagements/PO table (out of scope). */}
        <div className="border border-border-hairline rounded-lg bg-surface-container-low p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Field label="Application ref" value={supplier.applicationRef} mono />
          <Field label="Submitted" value={supplier.submittedOn} />
          <Field label="Documents" value={supplier.documents} />
          <Field
            label="Vendor ID (ERP)"
            value={issuedVendorId(supplier.applicationRef) ?? supplier.vendorId ?? 'On approval'}
            mono
          />
        </div>
      </div>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function SuppliersDirectory() {
  const navigate = useNavigate();
  const { role } = useRole();
  // Inviting a supplier is Procurement's job, not every role that can view the
  // directory — a Requestor could see and raise suppliers here but has no
  // 'Send Invitation' nav access, so these two invite-flow buttons shouldn't
  // be a shortcut around that. Reuses the same nav whitelist SideNav checks,
  // so a role that can't invite here can't invite anywhere.
  const canInvite = canSeeNav(role, 'Send Invitation');

  return (
    <AppShell activeNav="Suppliers">
      <div className="flex-grow p-margin-mobile md:p-margin-desktop space-y-gutter max-w-7xl mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border-hairline pb-4">
          <div>
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">
              Suppliers <span className="text-text-faint ml-2 font-normal">248</span>
            </h1>
            <p className="text-body-base text-on-surface-variant mt-1">214 currently active across all regions.</p>
          </div>

          {/* Directory actions — outbound links to the intake/invite flows. */}
          <div className="flex flex-wrap items-center gap-3">
            {canInvite && (
              <>
                <Button variant="quiet" size="md" icon="mark_email_read" onClick={() => navigate('/new-invite-confirmation')}>
                  Last invite sent
                </Button>
                <Button variant="primary" size="md" icon="send" onClick={() => navigate('/send-invitation')}>
                  Send invitation
                </Button>
              </>
            )}
            <Button variant="secondary" size="md" icon="note_add" onClick={() => navigate('/raise-vendor-request')}>
              Raise vendor request
            </Button>
          </div>
        </header>

        <AiSearchCard />

        <div className="space-y-6">
          {SUPPLIERS.map((s) => (
            <SupplierCard key={s.name} supplier={s} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
