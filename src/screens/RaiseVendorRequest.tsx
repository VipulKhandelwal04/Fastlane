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

/**
 * Product Request form — a requestor describes a product/service they need. The
 * request is then picked up by Sourcing, who invites and onboards a vendor; the
 * requestor tracks all of that on the My Requests screen. Composed from the shared
 * library (AppShell + AiCard + Card + TextField + SelectField + TextAreaField + Button).
 */

// --- Types & data (would come from your API layer) ------------------------

interface Option {
  value: string;
  label: string;
}

const CATEGORY_OPTIONS: Option[] = [
  { value: 'industrial_mfg', label: 'Industrial & Manufacturing' },
  { value: 'it_hardware', label: 'IT & Hardware' },
  { value: 'software', label: 'Software & Licensing' },
  { value: 'services', label: 'Professional Services' },
  { value: 'facilities', label: 'Facilities' },
];

const APPROVER_OPTIONS: Option[] = [
  { value: 'anita_r', label: 'Anita Rao (Procurement Head)' },
  { value: 'deepa_i', label: 'Deepa Iyer (Director)' },
];

// --- Screen ---------------------------------------------------------------

export default function RaiseVendorRequest() {
  const navigate = useNavigate();

  const [draft, setDraft] = useState('');
  const [category, setCategory] = useState('industrial_mfg');
  const [description, setDescription] = useState(
    'Heavy fabrication and structural steel supply for the new plant expansion. Preferred vendor: Contoso Heavy Industries.',
  );
  const [budget, setBudget] = useState('25000000');
  const [approver, setApprover] = useState('anita_r');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // would come from your API layer. The request goes to Sourcing to action;
    // the requestor lands on My Requests to track it from there.
    navigate('/my-requests');
  };

  return (
    <AppShell activeNav="Suppliers">
      <div className="flex-1 overflow-y-auto w-full max-w-[640px] mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12 flex flex-col gap-8">
        {/* Page header */}
        <div>
          <button
            type="button"
            onClick={() => navigate('/my-requests')}
            className="inline-flex items-center gap-1 text-text-faint hover:text-primary transition-colors text-metadata mb-4"
          >
            <Icon name="arrow_back" className="text-[16px]" />
            Back to My Requests
          </button>
          <h1 className="text-display-h1-mobile md:text-display-h1 text-on-surface mb-2">New product request</h1>
          <p className="text-body-base text-on-surface-variant">
            Tell Sourcing what you need. They’ll pick it up, invite a vendor, and onboard them — you can track it all on My Requests.
          </p>
        </div>

        {/* AI draft assistant */}
        <AiCard title="Draft with AI">
          <input
            id="ai-draft"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Describe what you need (e.g. 'We need to buy 50 Lenovo ThinkPads from TechCorp with a 50k budget')"
            className="w-full bg-transparent border-none p-0 text-body-base text-on-surface placeholder:text-text-faint focus:outline-none focus:ring-0"
          />
          <p className="text-metadata text-text-faint mt-2">AI will automatically fill the form fields below.</p>
        </AiCard>

        {/* Request form */}
        <Card as="section" className="p-6 md:p-8">
          <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
            <SelectField
              id="category"
              name="category"
              label="Request category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={CATEGORY_OPTIONS}
            />

            <TextAreaField
              id="description"
              name="description"
              label="Request description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <TextField
                id="budget"
                name="budget"
                type="number"
                label="Budget estimate (₹)"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="tabular-nums"
              />
              <SelectField
                id="approver"
                name="approver"
                label="Budget approver"
                value={approver}
                onChange={(e) => setApprover(e.target.value)}
                options={APPROVER_OPTIONS}
              />
            </div>

            <hr className="border-border-hairline my-2" />

            <div className="flex items-center justify-end gap-4">
              <Button type="button" variant="quiet" onClick={() => navigate('/my-requests')}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" icon="arrow_forward" iconPosition="right">
                Submit request
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
