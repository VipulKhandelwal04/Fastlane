import { Card } from '../components/Card';
import { Badge, type BadgeTone } from '../components/Badge';
import { Field } from '../components/Field';
import { Button } from '../components/Button';
import { AiCard } from '../components/AiCard';
import { AppShell } from '../components/shells/AppShell';

/**
 * Integrations — system dependency / connectivity health board.
 * (app-shell + bento grid of integration health cards). Uses the shared
 * component library. This is a *health* screen, not a marketplace: cards show
 * live status, stats, and config rather than connect/manage actions.
 */

// --- Types & data (would come from your API layer) ------------------------

export type HealthStatus = 'Healthy' | 'Degraded' | 'Failing' | 'Unproven';
type AlertTone = 'amber' | 'red';

interface Stat {
  label: string;
  value: string;
  mono?: boolean;
  alert?: AlertTone;
  muted?: boolean;
}

interface ConfigRow {
  key: string;
  value: string;
  keyAlert?: AlertTone;
  valueAlert?: AlertTone;
  valueMuted?: boolean;
  italic?: boolean;
}

interface SetupAssistant {
  message: string;
  actionLabel: string;
}

interface Integration {
  name: string;
  subtitle: string;
  status: HealthStatus;
  blurb: string;
  stats: Stat[];
  config: ConfigRow[];
  assistant?: SetupAssistant;
}

const STATUS_BADGE: Record<HealthStatus, { tone: BadgeTone; icon: string }> = {
  Healthy: { tone: 'success', icon: 'check_circle' },
  Degraded: { tone: 'warning', icon: 'pending' },
  Failing: { tone: 'error', icon: 'error' },
  Unproven: { tone: 'neutral', icon: 'help' },
};

const ALERT_TEXT: Record<AlertTone, string> = {
  amber: 'text-status-amber',
  red: 'text-status-red',
};

export const INTEGRATIONS: Integration[] = [
  {
    name: 'Stripe Identity',
    subtitle: 'Identity & KYC verification',
    status: 'Healthy',
    blurb:
      'Runs identity and business verification checks on suppliers during onboarding.',
    stats: [
      { label: 'Provider', value: 'Stripe Inc.' },
      { label: 'Last Success', value: '2023-10-27 14:02:11Z', mono: true },
      { label: 'Succeeded (30d)', value: '42,109', mono: true },
      { label: 'Failed (30d)', value: '12', mono: true },
    ],
    config: [
      { key: 'API_VERSION', value: '2023-08-16' },
      { key: 'WEBHOOK_TOLERANCE', value: '300s' },
      { key: 'SECRET_KEY', value: '[Set]', valueMuted: true, italic: true },
    ],
  },
  {
    name: 'SendGrid SMTP',
    subtitle: 'Transactional email delivery',
    status: 'Degraded',
    blurb: 'Delivers supplier invitations, verification emails, and system alert notifications.',
    stats: [
      { label: 'Provider', value: 'Twilio' },
      { label: 'Last Success', value: '2023-10-27 13:45:00Z', mono: true },
      { label: 'Succeeded (30d)', value: '105,402', mono: true },
      { label: 'Failed (30d)', value: '4,320', mono: true, alert: 'amber' },
    ],
    config: [
      { key: 'RATE_LIMIT', value: '100/sec' },
      { key: 'RETRY_COUNT', value: '0 (Warning)', keyAlert: 'amber', valueAlert: 'amber' },
      { key: 'API_KEY', value: '[Set]', valueMuted: true, italic: true },
    ],
  },
  {
    name: 'GST Network Verification',
    subtitle: 'Tax registration verification',
    status: 'Failing',
    blurb:
      'Verifies supplier GSTIN and PAN against the GST Network during onboarding.',
    stats: [
      { label: 'Provider', value: 'GST Network' },
      { label: 'Last Success', value: '2023-10-25 02:00:00Z', mono: true, alert: 'red' },
      { label: 'Succeeded (30d)', value: '28', mono: true },
      { label: 'Failed (30d)', value: '2', mono: true, alert: 'red' },
    ],
    config: [
      { key: 'ENDPOINT_URL', value: 'gstn-verify.northwind.local' },
      { key: 'CONNECTION_TIMEOUT', value: '5000ms', keyAlert: 'red', valueAlert: 'red' },
      { key: 'CLIENT_CERT', value: '[Set]', valueMuted: true, italic: true },
    ],
  },
  {
    name: 'DocuSign eSignature',
    subtitle: 'Agreement e-signing',
    status: 'Unproven',
    blurb: 'Sends supplier agreements and NDAs for electronic signature during onboarding.',
    stats: [
      { label: 'Provider', value: 'DocuSign' },
      { label: 'Last Success', value: 'Never', mono: true, muted: true },
      { label: 'Succeeded (30d)', value: '0', mono: true },
      { label: 'Failed (30d)', value: '0', mono: true },
    ],
    config: [
      { key: 'POLLING_INTERVAL', value: 'null' },
      { key: 'API_TOKEN', value: '[Unset]', valueAlert: 'amber', italic: true },
    ],
    assistant: {
      message:
        'DocuSign requires a webhook retry window between 60s and 300s. I recommend starting with 120s to balance delivery speed with API limits.',
      actionLabel: 'Review Suggested Config',
    },
  },
];

// --- Regions --------------------------------------------------------------

function StatValue({ stat }: { stat: Stat }) {
  const color = stat.alert ? ALERT_TEXT[stat.alert] : stat.muted ? 'text-text-faint' : '';
  return (
    <span className={`${stat.mono ? 'text-tabular-mono tabular-nums' : ''} ${color}`}>
      {stat.value}
    </span>
  );
}

function ConfigBlock({ rows }: { rows: ConfigRow[] }) {
  return (
    <div className="bg-background rounded-lg p-4 border border-border-hairline">
      <h3 className="text-mono-eyebrow text-text-faint uppercase mb-3">Configuration</h3>
      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.key} className="flex justify-between items-center gap-4">
            <span
              className={`text-metadata ${row.keyAlert ? ALERT_TEXT[row.keyAlert] : 'text-on-surface-variant'}`}
            >
              {row.key}
            </span>
            <span
              className={`text-tabular-mono tabular-nums ${row.italic ? 'italic' : ''} ${
                row.valueAlert
                  ? ALERT_TEXT[row.valueAlert]
                  : row.valueMuted
                    ? 'text-text-faint'
                    : 'text-text-near-black'
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function IntegrationCard({ integration }: { integration: Integration }) {
  const badge = STATUS_BADGE[integration.status];
  return (
    <Card className="p-6 flex flex-col">
      <div className="flex justify-between items-start gap-4 mb-4">
        <div>
          <h2 className="text-headline-md text-text-near-black">{integration.name}</h2>
          <p className="text-metadata text-text-faint mt-1">{integration.subtitle}</p>
        </div>
        <Badge tone={badge.tone} icon={badge.icon}>
          {integration.status}
        </Badge>
      </div>

      <p className="text-body-base text-on-surface-variant mb-6 flex-1">{integration.blurb}</p>

      <div className="grid grid-cols-2 gap-4 mb-6 pt-4 border-t border-border-hairline">
        {integration.stats.map((stat) => (
          <Field key={stat.label} label={stat.label} value={<StatValue stat={stat} />} />
        ))}
      </div>

      <ConfigBlock rows={integration.config} />

      {integration.assistant && (
        <AiCard title="Setup Assistant" className="mt-4">
          <p className="text-metadata text-on-surface-variant mb-3">{integration.assistant.message}</p>
          <Button size="sm">{integration.assistant.actionLabel}</Button>
        </AiCard>
      )}
    </Card>
  );
}

// --- Screen ---------------------------------------------------------------

export default function Integrations() {
  return (
    <AppShell activeNav="Settings">
      <div className="flex-1 flex flex-col min-h-screen">
        <div className="flex-1 w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-12">
          <header className="mb-8 md:mb-12">
            <h1 className="text-display-h1-mobile md:text-display-h1 text-text-near-black mb-2">
              Integrations
            </h1>
            <p className="text-body-base text-on-surface-variant">
              System dependencies, configuration health, and real-time connectivity status.
            </p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-gutter">
            {INTEGRATIONS.map((integration) => (
              <IntegrationCard key={integration.name} integration={integration} />
            ))}
          </div>
        </div>

        <footer className="mt-auto w-full py-8 px-margin-mobile md:px-margin-desktop border-t border-border-hairline bg-surface-sunken flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-metadata font-semibold text-on-surface-variant">
            Secrets are reported as set or unset, never printed. A settings page that shows a signing
            key is one screenshot away from leaking it.
          </p>
          <div className="flex gap-4">
            {['Privacy Policy', 'Terms of Service', 'Compliance'].map((link) => (
              <a
                key={link}
                href="#"
                className="text-metadata text-on-surface-variant hover:text-primary underline transition-colors"
              >
                {link}
              </a>
            ))}
          </div>
        </footer>
      </div>
    </AppShell>
  );
}
