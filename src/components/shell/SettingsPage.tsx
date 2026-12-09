import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { resetDemoData } from '../../services';
import { useDisplayCurrency } from '../../context/DisplayCurrencyContext';
import { useCurrentUser } from '../../context/UserContext';
import { Badge, Button, Card, ConfirmDialog, Select, Skeleton } from '../ui';

const deliveryPhases = [
  ['Phase 0', 'Foundation: app shell, design system, services and seed data.', 'Complete'],
  ['Phase 1', 'Overview dashboard.', 'Complete'],
  ['Phase 2', 'Lead list, forms and details.', 'Complete'],
  ['Phase 3', 'Follow-ups and outcome logging.', 'Complete'],
  ['Phase 4', 'Business and individual reports.', 'Complete'],
  ['Phase 5', 'Email previews, Team, Settings, polish and final QA.', 'Complete'],
] as const;

const afterDemoRoadmap = [
  'Shared server storage, real user accounts and permissions, and daily email reminders.',
  'Production monthly reporting with database event tracking and month-end emails.',
  'Reviewed AI-assisted lead capture, message extraction, summaries and follow-up prioritization.',
];

const liveTimestamp = (value: string) =>
  new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  );

export function SettingsPage() {
  const { user, agents, switchUser } = useCurrentUser();
  const navigate = useNavigate();
  const { setCurrency, retry, currency, snapshot, loading, error } = useDisplayCurrency();
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const reset = () => {
    setResetting(true);
    resetDemoData();
    setCurrency('NGN');
    window.dispatchEvent(new Event('leadflow:changed'));
    navigate('/', { replace: true });
    retry();
  };
  return (
    <div className="page settings-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">DEMO CONFIGURATION</p>
          <h1>Settings</h1>
          <p className="muted">Browser-only settings for this demo.</p>
        </div>
      </header>
      <Card className="settings-section">
        <div className="settings-section-heading">
          <div>
            <p className="eyebrow">DEMO ROLE</p>
            <h2>Role switcher</h2>
          </div>
          <Badge variant="neutral">Demo mode</Badge>
        </div>
        <Select
          id="settings-role"
          name="role"
          label="View the app as"
          value={user.id}
          onChange={(event) => {
            switchUser(event.target.value);
            navigate('/', { replace: true });
          }}
        >
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.role === 'owner' ? `${agent.name} · Owner / Manager` : agent.name}
            </option>
          ))}
        </Select>
        <p className="muted">
          Changing the demo role updates visible leads, reports, notifications and available pages.
        </p>
      </Card>
      <Card className="settings-section settings-currency">
        <div className="settings-section-heading">
          <div>
            <p className="eyebrow">DISPLAY</p>
            <h2>Currency rates</h2>
          </div>
          <Badge variant="neutral">{currency}</Badge>
        </div>
        {loading ? (
          <div className="settings-rate-loading" aria-label="Loading currency rate details">
            <Skeleton height={18} />
            <Skeleton height={18} width="65%" />
          </div>
        ) : snapshot ? (
          <>
            <p className="muted">
              Money is displayed in{' '}
              {currency === 'NGN'
                ? '₦ (Naira)'
                : `${currency} using the latest available conversion rate`}
              .
            </p>
            <p className="settings-rate-primary">
              1 USD = ₦{snapshot.rates.NGN.toLocaleString('en-NG', { maximumFractionDigits: 2 })}
            </p>
            <dl className="settings-rate-details">
              <div>
                <dt>Rate source</dt>
                <dd>{snapshot.source}</dd>
              </div>
              <div>
                <dt>Last updated</dt>
                <dd>{liveTimestamp(snapshot.updatedAt)}</dd>
              </div>
            </dl>
            <p className="muted">
              Currency conversions use the latest available {snapshot.base}-based rate, not the rate
              on the date of each sale.
            </p>
            {error && (
              <p className="muted">
                Showing the saved rate because the latest refresh failed.{' '}
                <Button variant="secondary" onClick={retry}>
                  Retry
                </Button>
              </p>
            )}
          </>
        ) : (
          <div className="settings-rate-unavailable">
            <p className="muted">
              Live exchange rates are unavailable. Naira amounts remain available; other display
              currencies need a rate connection.
            </p>
            <p className="muted">Rate source: open.er-api.com · Last updated: unavailable</p>
            <Button variant="secondary" onClick={retry}>
              Retry rates
            </Button>
          </div>
        )}
      </Card>

      <Card className="settings-section">
        <div className="settings-section-heading">
          <div>
            <p className="eyebrow">CAPABILITIES</p>
            <h2>About this demo</h2>
          </div>
        </div>
        <p className="muted">
          LeadFlow is a frontend demo. Working workflows use simulated browser storage and seeded
          records; nothing here connects to a production backend.
        </p>
        <div className="settings-capability-columns">
          <section>
            <h3>Working in this demo</h3>
            <ul className="settings-capability-list">
              <li>Lead management and assignments</li>
              <li>Follow-up scheduling and outcome logging</li>
              <li>Reports calculated from leads and events</li>
              <li>Currency conversion using current exchange rates</li>
            </ul>
          </section>
          <section>
            <h3>Preview or planned</h3>
            <ul className="settings-capability-list">
              <li>
                <Badge variant="neutral">Preview</Badge> Email sending
              </li>
              <li>
                <Badge variant="neutral">Preview</Badge> Automated reminders
              </li>
              <li>
                <Badge variant="neutral">Planned</Badge> AI lead capture
              </li>
              <li>
                <Badge variant="neutral">Preview</Badge> Report export
              </li>
            </ul>
          </section>
        </div>
      </Card>

      <Card className="settings-section">
        <div className="settings-section-heading">
          <div>
            <p className="eyebrow">DELIVERY PLAN</p>
            <h2>Roadmap</h2>
          </div>
        </div>
        <ol className="settings-roadmap">
          {deliveryPhases.map(([phase, description, status]) => (
            <li key={phase}>
              <div>
                <strong>{phase}</strong>
                <p>{description}</p>
              </div>
              <Badge variant="neutral">{status}</Badge>
            </li>
          ))}
        </ol>
        <div className="settings-after-demo">
          <h3>After the demo</h3>
          <ul className="settings-capability-list">
            {afterDemoRoadmap.map((item) => (
              <li key={item}>
                <Badge variant="neutral">Planned</Badge> {item}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card>
        <h2>Demo data</h2>
        <p className="muted">Restore the original sample leads, events and default currency.</p>
        <Button variant="danger" disabled={resetting} onClick={() => setConfirmReset(true)}>
          <RotateCcw size={16} /> Reset demo data
        </Button>
      </Card>
      <div className="form-actions">
        <Button variant="ghost" onClick={() => navigate('/')}>
          Back to overview
        </Button>
      </div>
      {confirmReset && (
        <ConfirmDialog
          destructive
          title="Reset demo data?"
          message="This restores the original sample leads and currency settings."
          confirmLabel="Reset demo data"
          onClose={() => setConfirmReset(false)}
          onConfirm={reset}
        />
      )}
    </div>
  );
}
