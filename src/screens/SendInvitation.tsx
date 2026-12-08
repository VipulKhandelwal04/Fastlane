import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { SelectField } from '../components/SelectField';
import { TextAreaField } from '../components/TextAreaField';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';
import { canInviteSupplier } from '../data/roles';

/**
 * Send Invitation — internal staff form to source a new vendor or invite an
 * existing one from the directory, in the context of a sourcing request.
 * Composed from the shared library (AppShell + AiCard + Card + fields + Button).
 */

// --- Types & data (would come from your API layer) ------------------------

interface Option {
  value: string;
  label: string;
}

interface VendorMatch {
  name: string;
  match: number;
  location: string;
  tags: string;
  avgVol: string;
}

interface ContextRow {
  label: string;
  value: string;
}

const CATEGORY_OPTIONS: Option[] = [
  { value: '', label: 'Select category' },
  { value: 'industrial_mfg', label: 'Industrial & Manufacturing' },
  { value: 'freight', label: 'Freight & Logistics' },
  { value: 'it_hardware', label: 'IT & Hardware' },
  { value: 'software', label: 'Software & Licensing' },
  { value: 'services', label: 'Professional Services' },
  { value: 'facilities', label: 'Facilities' },
];

// Indian Subcontinent dial codes — this flow onboards vendors across the region.
const DIAL_CODES: Option[] = [
  { value: '+91', label: '+91' }, // India
  { value: '+92', label: '+92' }, // Pakistan
  { value: '+880', label: '+880' }, // Bangladesh
  { value: '+94', label: '+94' }, // Sri Lanka
  { value: '+977', label: '+977' }, // Nepal
];

const VENDOR_MATCHES: VendorMatch[] = [
  { name: 'GlobeTrek Logistics', match: 94, location: 'Mumbai, India', tags: 'Freight', avgVol: '₹4.2M/yr' },
  { name: 'Oceania Freight Co.', match: 88, location: 'Chennai, India', tags: 'Freight, Logistics', avgVol: '₹1.8M/yr' },
];

const REQUEST_CONTEXT: ContextRow[] = [
  { label: 'ID', value: 'REQ-2024-0892' },
  { label: 'Type', value: 'Freight Forwarding' },
  { label: 'Est. Value', value: '₹12,500,000' },
  { label: 'Deadline', value: 'Oct 15, 2024' },
];

const RELATED_REQUEST = 'REQ-2024-0892: Q3 Freight Forwarding Services';

// --- Regions --------------------------------------------------------------

/** Smart Assist rail: existing vendors that match the sourcing request. */
function SmartAssistRail({ matches }: { matches: VendorMatch[] }) {
  return (
    <AiCard title="Smart Assist" icon="auto_awesome">
      <p className="text-body-base text-on-surface-variant mb-4">
        Based on your recent sourcing request (Freight), here are similar existing vendors you might want to
        consider inviting instead.
      </p>
      <div className="flex flex-col gap-3">
        {matches.map((m) => (
          <div key={m.name} className="bg-surface-container-low border border-border-hairline rounded-lg p-4">
            <div className="flex items-start justify-between gap-2 mb-1">
              <span className="text-body-base font-semibold text-text-near-black">{m.name}</span>
              <span className="shrink-0 px-1.5 py-0.5 rounded bg-status-green/10 text-status-green text-mono-eyebrow uppercase tracking-wide">
                {m.match}% Match
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-metadata text-secondary mb-3">
              <Icon name="location_on" className="text-[14px]" />
              <span>{m.location}</span>
              <span className="text-border-strong">•</span>
              <span>{m.tags}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-metadata text-text-faint">
                Avg Vol: <span className="tabular-nums text-text-near-black">{m.avgVol}</span>
              </span>
              <button type="button" className="text-metadata font-semibold text-primary-container hover:underline">
                Select
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="text-metadata text-text-faint mt-4 flex items-start gap-1.5">
        <Icon name="info" className="text-[14px] mt-0.5" />
        Matches based on historical category spending and regional presence in INR (₹) markets.
      </p>
    </AiCard>
  );
}

/** Read-only request context facts panel. */
function RequestContextCard({ rows }: { rows: ContextRow[] }) {
  return (
    <Card className="p-5 bg-surface-container-low">
      <h3 className="text-mono-eyebrow uppercase tracking-wider text-secondary mb-4">Request Context</h3>
      <dl className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between">
            <dt className="text-body-base text-text-faint">{r.label}</dt>
            <dd className="text-body-base font-semibold text-text-near-black tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function SendInvitation() {
  const navigate = useNavigate();

  // Pre-filled from the requestor's approved vendor request (Contoso Heavy Industries).
  const [search, setSearch] = useState('');
  const [vendorName, setVendorName] = useState('Contoso Heavy Industries');
  const [category, setCategory] = useState('industrial_mfg');
  const [email, setEmail] = useState('procurement@contoso-heavy.co.in');
  const [dialCode, setDialCode] = useState('+91');
  const [mobile, setMobile] = useState('98200 41100');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // would come from your API layer. On success, show the "invitation sent"
    // confirmation with the details of what was just sent to the vendor.
    const categoryLabel = CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? '—';
    navigate('/new-invite-confirmation', {
      state: { company: vendorName, email, category: categoryLabel, request: RELATED_REQUEST },
    });
  };

  return (
    // Gate the screen itself, not just the links to it: the route is reachable by
    // URL, and every role with Suppliers access would otherwise pass the shell gate.
    <AppShell activeNav="Suppliers" access={{ check: canInviteSupplier, label: 'Send Invitation' }}>
      <div className="flex-1 overflow-y-auto w-full max-w-[1040px] mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12 flex flex-col gap-8">
        {/* Page header */}
        <div>
          <button
            type="button"
            onClick={() => navigate('/suppliers')}
            className="inline-flex items-center gap-1 text-text-faint hover:text-primary transition-colors text-metadata mb-4"
          >
            <Icon name="arrow_back" className="text-[16px]" />
            Back to Sourcing Requests
          </button>
          <h1 className="text-display-h1-mobile md:text-display-h1 text-on-surface mb-2">Send Invitation</h1>
          <p className="text-body-base text-on-surface-variant">
            Source a new vendor or invite an existing one from the directory.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main column */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Vendor directory search */}
            <Card as="section" className="p-6 md:p-8">
              <h2 className="text-headline-md text-text-near-black mb-4">Vendor Directory Search</h2>
              <div className="relative">
                <Icon
                  name="search"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint text-[20px] pointer-events-none"
                />
                <input
                  id="vendor-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, category, or service..."
                  className="w-full text-body-base bg-surface-pure border border-border-hairline rounded-lg pl-10 pr-3 py-2 text-on-surface placeholder:text-text-faint transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
                />
              </div>
              <p className="text-metadata text-secondary mt-2">Search existing vendors to avoid duplicate invites.</p>
            </Card>

            {/* Invitation details */}
            <Card as="section" className="p-6 md:p-8">
              <h2 className="text-headline-md text-text-near-black mb-6">Invitation Details</h2>
              <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <TextField
                    id="vendor-name"
                    name="vendor-name"
                    label="Vendor name *"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                  />
                  <SelectField
                    id="category"
                    name="category"
                    label="Category *"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    options={CATEGORY_OPTIONS}
                    className={category === '' ? 'text-text-faint' : ''}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <TextField
                    id="vendor-email"
                    name="vendor-email"
                    type="email"
                    label="Vendor email address *"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <div className="space-y-1">
                    <label htmlFor="vendor-mobile" className="block text-body-base text-on-surface">
                      Vendor mobile number *
                    </label>
                    <div className="flex gap-2">
                      <select
                        aria-label="Country dialling code"
                        value={dialCode}
                        onChange={(e) => setDialCode(e.target.value)}
                        className="w-24 text-body-base bg-surface-pure border border-border-hairline rounded-lg px-3 py-2 text-on-surface transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
                      >
                        {DIAL_CODES.map((d) => (
                          <option key={d.value} value={d.value}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                      <input
                        id="vendor-mobile"
                        name="vendor-mobile"
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                        className="flex-1 text-body-base bg-surface-pure border border-border-hairline rounded-lg px-3 py-2 text-on-surface tabular-nums placeholder:text-text-faint transition-colors focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container"
                      />
                    </div>
                  </div>
                </div>

                {/* Related request — locked, pre-filled from the sourcing request */}
                <div className="space-y-1">
                  <label className="block text-body-base text-on-surface">Related request</label>
                  <div className="flex items-center justify-between bg-surface-sunken border border-border-hairline rounded-lg px-3 py-2">
                    <span className="flex items-center gap-2 text-body-base text-secondary">
                      <Icon name="link" className="text-[18px] text-text-faint" />
                      {RELATED_REQUEST}
                    </span>
                    <Icon name="lock" className="text-[16px] text-text-faint" />
                  </div>
                </div>

                <TextAreaField
                  id="message"
                  name="message"
                  label="Message to vendor (optional)"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Provide a brief introduction or specific instructions..."
                />

                <hr className="border-border-hairline my-2" />

                <div className="flex items-center justify-end gap-4">
                  <Button type="button" variant="secondary" onClick={() => navigate('/suppliers')}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" icon="send" iconPosition="left">
                    Send Invitation
                  </Button>
                </div>
              </form>
            </Card>
          </div>

          {/* Rail */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <SmartAssistRail matches={VENDOR_MATCHES} />
            <RequestContextCard rows={REQUEST_CONTEXT} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
