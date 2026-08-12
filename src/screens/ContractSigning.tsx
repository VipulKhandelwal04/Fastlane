import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { AiCard } from '../components/AiCard';
import { PortalShell } from '../components/shells/PortalShell';
import { useSupplier } from '../data/supplier';
import { useOnboarding } from '../data/onboardingProgress';
import { RATE_CARD, RATE_CARD_META } from '../data/rateCard';

/**
 * Contract signing — the Contract Review step on the supplier side. The vendor
 * agreement (drafted by Legal, sent by internal staff) is presented with its
 * rate card; the designated signatory reviews, consents, and e-signs. On signing,
 * onboarding completes and ERP issues the Vendor ID. The supplier can instead
 * request a rate-card revision, which routes to a support ticket to Sourcing.
 */

/** Normalize a typed name for comparison: trim, lowercase, collapse whitespace. */
const normalizeName = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Read-only agreement summary (parties, reference, term, governing law). */
function AgreementSummary({ company, appRef }: { company: string; appRef: string }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
      {[
        { label: 'Parties', value: `Northwind Traders  ⟷  ${company}` },
        { label: 'Agreement reference', value: `VA-${appRef.replace(/\D/g, '').slice(-5)}`, mono: true },
        { label: 'Term', value: '12 months · auto-renews annually' },
        { label: 'Governing law', value: 'India · Arbitration in Mumbai' },
      ].map((f) => (
        <div key={f.label}>
          <dt className="text-metadata text-secondary uppercase tracking-wider">{f.label}</dt>
          <dd className={`text-body-base text-text-near-black ${f.mono ? 'tabular-nums' : ''}`}>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function RateCardTable() {
  return (
    <div className="overflow-x-auto rounded-lg border border-border-hairline">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-surface-container-low border-b border-border-hairline">
            {['Line item', 'Unit', 'Rate', 'Notes'].map((h) => (
              <th key={h} className="px-4 py-2.5 text-mono-eyebrow text-text-faint uppercase font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-body-base text-on-surface">
          {RATE_CARD.map((line) => (
            <tr key={line.item} className="border-b border-border-hairline last:border-0">
              <td className="px-4 py-3 font-medium text-text-near-black">{line.item}</td>
              <td className="px-4 py-3 text-on-surface-variant">{line.unit}</td>
              <td className="px-4 py-3 tabular-nums text-tabular-mono">{line.rate}</td>
              <td className="px-4 py-3 text-metadata text-text-faint">{line.notes ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ContractSigning() {
  const navigate = useNavigate();
  const { supplier } = useSupplier();
  const { getContract, signContract, issuedVendorId } = useOnboarding();

  // Not signed in as a supplier → send them to sign in first.
  if (!supplier) {
    return (
      <PortalShell>
        <Card className="p-8 max-w-md mx-auto text-center flex flex-col items-center gap-4">
          <Icon name="lock" className="text-text-faint text-4xl" />
          <div>
            <h1 className="text-headline-md text-text-near-black mb-1">Sign in to view your contract</h1>
            <p className="text-body-base text-secondary">Your vendor agreement is tied to your supplier account.</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/supplier-sign-in')}>
            Supplier sign in
          </Button>
        </Card>
      </PortalShell>
    );
  }

  const ref = supplier.applicationRef;
  const contract = getContract(ref);
  // The authorised signatory of record (e.g. "Arjun Nair · Director" → "Arjun Nair").
  const expectedSignatory = supplier.details.find((d) => /signatory/i.test(d.label))?.value.split(' · ')[0] ?? '';

  const alreadySigned = contract?.status === 'signed';
  const vendorId = issuedVendorId(ref) ?? supplier.vendorId;

  const [consent, setConsent] = useState(false);
  const [signature, setSignature] = useState('');
  const [error, setError] = useState('');

  const handleSign = () => {
    if (!consent) {
      setError('Please confirm you have read and agree to the agreement and rate card.');
      return;
    }
    if (signature.trim().length < 3) {
      setError('Type the signatory’s full name to apply the signature.');
      return;
    }
    // The signature must match the authorised signatory on record. Only enforce
    // the match when we actually know who that is; otherwise fall back to the
    // length check above so we never block (or blindly accept) an empty name.
    if (expectedSignatory && normalizeName(signature) !== normalizeName(expectedSignatory)) {
      setError(`The signature must match the authorised signatory on record — ${expectedSignatory}.`);
      return;
    }
    signContract(ref, signature.trim());
    navigate('/track-application');
  };

  // Already signed → confirmation + a read-only view of the signed agreement,
  // so the signatory can always come back and see what they signed.
  if (alreadySigned) {
    return (
      <PortalShell>
        <div className="max-w-3xl mx-auto flex flex-col gap-8">
          <button
            type="button"
            onClick={() => navigate('/track-application')}
            className="inline-flex items-center gap-1 text-text-faint hover:text-primary transition-colors text-metadata self-start"
          >
            <Icon name="arrow_back" className="text-[16px]" />
            Back to my application
          </button>

          <Card className="p-8 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-status-green/10 flex items-center justify-center">
              <Icon name="check_circle" fill className="text-status-green text-4xl" />
            </div>
            <div>
              <div className="flex items-center justify-center gap-2 mb-1">
                <h1 className="text-headline-md text-text-near-black">Agreement signed</h1>
                <Badge tone="success" icon="verified">
                  Signed
                </Badge>
              </div>
              <p className="text-body-base text-secondary">
                Signed by {contract?.signedBy}
                {contract?.signedAt ? ` · ${contract.signedAt}` : ''}. Onboarding is complete and ERP has issued your
                Vendor ID <span className="font-semibold text-status-green tabular-nums">{vendorId}</span>.
              </p>
            </div>
          </Card>

          {/* Read-only view of the signed agreement + rate card. */}
          <Card className="p-6">
            <h2 className="text-headline-md text-text-near-black mb-4">Agreement summary</h2>
            <AgreementSummary company={supplier.company} appRef={ref} />
          </Card>

          <Card className="p-6">
            <div className="mb-4">
              <h2 className="text-headline-md text-text-near-black">Rate card (as signed)</h2>
              <p className="text-metadata text-text-faint mt-1">
                {RATE_CARD_META.effective} · {RATE_CARD_META.reviewCycle} · {RATE_CARD_META.currency}
              </p>
            </div>
            <RateCardTable />
          </Card>
        </div>
      </PortalShell>
    );
  }

  return (
    <PortalShell>
      <div className="max-w-3xl mx-auto flex flex-col gap-8">
        <button
          type="button"
          onClick={() => navigate('/track-application')}
          className="inline-flex items-center gap-1 text-text-faint hover:text-primary transition-colors text-metadata self-start"
        >
          <Icon name="arrow_back" className="text-[16px]" />
          Back to my application
        </button>

        <div>
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black">Vendor agreement</h1>
            <Badge tone="warning" icon="draw">
              Awaiting signature
            </Badge>
          </div>
          <p className="text-body-base text-secondary">
            {supplier.company} · Application {ref}
            {contract?.sentBy && ` · Issued by ${contract.sentBy}`}
          </p>
        </div>

        <AiCard title="About this agreement">
          <p className="text-body-base text-on-surface-variant leading-relaxed">
            This is the standard Northwind vendor agreement, drafted by the Legal team for your onboarding. It
            incorporates the rate card below. Once your designated signatory e-signs, onboarding completes and ERP
            issues your Vendor ID for purchase orders.
          </p>
          <p className="text-metadata text-text-faint border-t border-border-hairline mt-3 pt-3">
            Source: Legal · Standard vendor agreement v4
          </p>
        </AiCard>

        {/* Agreement summary */}
        <Card className="p-6">
          <h2 className="text-headline-md text-text-near-black mb-4">Agreement summary</h2>
          <AgreementSummary company={supplier.company} appRef={ref} />
        </Card>

        {/* Draft rate card */}
        <Card className="p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
            <div>
              <h2 className="text-headline-md text-text-near-black">Rate card</h2>
              <p className="text-metadata text-text-faint mt-1">
                {RATE_CARD_META.effective} · {RATE_CARD_META.reviewCycle} · {RATE_CARD_META.currency}
              </p>
            </div>
            <Button variant="secondary" size="sm" icon="edit_note" onClick={() => navigate('/raise-support-ticket')}>
              Request a revision
            </Button>
          </div>
          <RateCardTable />
          <p className="text-metadata text-text-faint mt-3 flex items-start gap-1.5">
            <Icon name="info" className="text-[14px] mt-0.5" />
            Signing accepts these rates. If anything looks off, request a revision — it opens a support ticket to the
            Sourcing team, who can revise the card before you sign.
          </p>
        </Card>

        {/* Sign */}
        <Card className="p-6">
          <h2 className="text-headline-md text-text-near-black mb-4">Sign the agreement</h2>
          <label className="flex items-start gap-3 mb-5 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                setError('');
              }}
              className="mt-1 w-4 h-4 accent-primary-container"
            />
            <span className="text-body-base text-on-surface-variant">
              I am the authorised signatory and have read and agree to the vendor agreement and the rate card above,
              on behalf of {supplier.company}.
            </span>
          </label>

          <TextField
            label="Digital signature — type the signatory’s full name"
            placeholder={expectedSignatory || 'Full name'}
            value={signature}
            onChange={(e) => {
              setSignature(e.target.value);
              setError('');
            }}
          />
          {expectedSignatory && (
            <p className="mt-1.5 text-metadata text-text-faint flex items-center gap-1">
              <Icon name="verified_user" className="text-[14px]" />
              Must match the authorised signatory on record: <span className="font-semibold text-secondary">{expectedSignatory}</span>
            </p>
          )}
          {signature.trim() && (
            <p className="mt-2 text-body-base text-primary" style={{ fontFamily: 'cursive' }}>
              {signature}
            </p>
          )}

          {error && (
            <div className="mt-4 bg-error-container border border-status-red rounded-lg p-3 flex items-start gap-2">
              <Icon name="error" fill className="text-error mt-0.5 text-[18px]" />
              <p className="text-body-base text-on-error-container">{error}</p>
            </div>
          )}

          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <Button variant="primary" icon="draw" onClick={handleSign}>
              Sign &amp; submit
            </Button>
            <Button variant="quiet" onClick={() => navigate('/track-application')}>
              Not now
            </Button>
          </div>
        </Card>
      </div>
    </PortalShell>
  );
}
