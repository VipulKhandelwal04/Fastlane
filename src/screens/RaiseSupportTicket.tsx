import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/Card';
import { TextField } from '../components/TextField';
import { SelectField } from '../components/SelectField';
import { TextAreaField } from '../components/TextAreaField';
import { AiCard } from '../components/AiCard';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { PortalShell } from '../components/shells/PortalShell';
import { useSupplier } from '../data/supplier';
import { useSupportTickets, type TicketPriority } from '../data/supportTickets';

/**
 * Raise Support Ticket — supplier-side "ask us for help" form.
 * Composed from the shared library (PortalShell + Card + TextField/SelectField/TextAreaField + AiCard + Button).
 */

// --- Types & data (would come from your API layer) -----------------------

interface TicketOption {
  value: string;
  label: string;
}

const CATEGORY_OPTIONS: TicketOption[] = [
  { value: 'technical', label: 'Technical issue' },
  { value: 'data', label: 'Data clarification' },
  { value: 'process', label: 'Process question' },
  { value: 'other', label: 'Other' },
];

const PRIORITY_OPTIONS: TicketOption[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

// --- Regions --------------------------------------------------------------

/** Context note telling the supplier what we attach to the ticket. */
function ContextNote({ company, reference }: { company: string; reference: string }) {
  return (
    <div className="flex items-start gap-2 bg-surface-container-low p-3 rounded-lg border border-border-hairline">
      <Icon name="info" fill className="text-outline text-[20px] mt-0.5" />
      <p className="text-metadata text-on-surface-variant leading-relaxed">
        We will automatically attach your account (<strong>{company}</strong>) and application reference{' '}
        <strong>{reference}</strong> so our support team has the context to resolve your issue faster.
      </p>
    </div>
  );
}

// --- Screen ---------------------------------------------------------------

export default function RaiseSupportTicket() {
  const navigate = useNavigate();
  const { supplier } = useSupplier();
  const { raiseTicket } = useSupportTickets();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('data');
  const [priority, setPriority] = useState('medium');
  const [description, setDescription] = useState('');

  const ref = supplier?.applicationRef ?? 'APP-2024-08999';
  const company = supplier?.company ?? 'Your company';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const categoryLabel = CATEGORY_OPTIONS.find((o) => o.value === category)?.label ?? 'Other';
    // A rate-card question routes to Sourcing; everything else to Support.
    const team = /rate/i.test(subject) || /rate/i.test(description) ? 'Sourcing' : 'Support';
    raiseTicket({ ref, subject, category: categoryLabel, priority: priority as TicketPriority, team });
    navigate('/support');
  };

  return (
    <PortalShell activeNav="Support">
      <div className="max-w-max-width-form mx-auto flex flex-col gap-8">
        {/* Header */}
        <header className="text-center flex flex-col gap-2">
          <h1 className="text-display-h1 text-on-surface tracking-tight">Raise a support ticket</h1>
          <p className="text-body-base text-on-surface-variant">
            Ask the Northwind team a question — you can track its status under Support.
          </p>
        </header>

        {/* Form card */}
        <Card>
          <form onSubmit={handleSubmit} className="p-6 md:p-8 flex flex-col gap-6">
            <TextField
              id="subject"
              name="subject"
              label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your question"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SelectField
                id="category"
                name="category"
                label="What do you need help with?"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={CATEGORY_OPTIONS}
              />
              <SelectField
                id="priority"
                name="priority"
                label="Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                options={PRIORITY_OPTIONS}
              />
            </div>

            <TextAreaField
              id="description"
              name="description"
              label="Tell us a little more"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="I'm not sure if I should use my personal or business account number here..."
              rows={4}
              required
            />

            <AiCard title="Suggested for you">
              <p className="text-metadata text-on-surface-variant italic">
                Based on your current step, we selected <strong>Data clarification</strong>. Need help writing? Try
                typing a few words above and I can draft a clearer description.
              </p>
            </AiCard>

            <ContextNote company={company} reference={ref} />

            <div className="flex justify-end gap-3 pt-4 border-t border-border-hairline">
              <Button type="button" variant="secondary" onClick={() => navigate('/support')}>
                Cancel
              </Button>
              <Button type="submit" icon="send" iconPosition="right">
                Send message
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </PortalShell>
  );
}
