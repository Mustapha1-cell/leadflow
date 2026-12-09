import { useState } from 'react';
import {
  Bell,
  CalendarClock,
  Check,
  CircleUserRound,
  ContactRound,
  FileChartColumn,
  HeartHandshake,
  Phone,
  Search,
  UsersRound,
} from 'lucide-react';
import type { LeadStatus } from '../../types';
import { formatCompactCurrency } from '../../lib/currency';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { ConfirmDialog } from './ConfirmDialog';
import { BottomSheet } from './BottomSheet';
import { EmptyState } from './EmptyState';
import { IconButton } from './IconButton';
import { DatePicker } from './DatePicker';
import { Input } from './Input';
import { Select } from './Select';
import { Textarea } from './Textarea';
import { KpiCard } from './KpiCard';
import { ProgressBar } from './ProgressBar';
import { SearchInput } from './SearchInput';
import { Skeleton } from './Skeleton';
import { Tabs } from './Tabs';
import { Toast } from './Toast';

const leadStatuses: LeadStatus[] = ['New', 'Interested', 'Meeting Booked', 'Won', 'Lost'];
const followUpStates = [
  ['Due today', 'due'],
  ['Overdue', 'overdue'],
  ['Upcoming', 'upcoming'],
  ['Unscheduled', 'unscheduled'],
  ['Closed', 'closed'],
];

export function StyleGuide() {
  const [tab, setTab] = useState('All');
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="page styleguide-page">
      <div className="page-heading">
        <div>
          <h1>Styleguide</h1>
          <p className="muted">LeadFlow components and interaction states.</p>
        </div>
        <span className="demo-tag">Phase 0</span>
      </div>
      <div className="style-grid">
        <Card>
          <h2>Buttons</h2>
          <div className="row wrap">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Destructive</Button>
            <Button loading>Save</Button>
            <Button disabled>Disabled</Button>
          </div>
          <p className="hint">
            Hover each action; use Tab to see focus. Loading and disabled states are distinct.
          </p>
        </Card>
        <Card>
          <h2>Form fields</h2>
          <div className="field-grid">
            <Input
              id="style-name"
              name="name"
              label="Full name"
              placeholder="e.g. Amaka Okafor"
              autoComplete="name"
              helperText="Enter the prospect’s preferred name."
            />
            <Input
              id="style-phone"
              name="phone"
              label="Phone number"
              placeholder="+234 803 000 0000"
              autoComplete="tel"
              error="Enter a valid Nigerian phone number."
            />
            <Input
              id="style-email"
              name="email"
              label="Email address"
              placeholder="name@example.com"
              autoComplete="email"
              success="Email format looks good."
            />
            <Select id="style-source" name="source" label="Lead source" defaultValue="WhatsApp">
              <option>WhatsApp</option>
              <option>Referral</option>
              <option>Website</option>
            </Select>
            <DatePicker id="style-date" name="follow-up" label="Next follow-up" />
            <Textarea
              id="style-notes"
              name="notes"
              label="Notes"
              helperText="Add context for the next conversation."
              rows={3}
            />
          </div>
        </Card>
        <Card>
          <h2>Navigation</h2>
          <Tabs items={['All', 'Active', 'Closed']} active={tab} onChange={setTab} />
          <p className="hint">Selected tab: {tab}</p>
        </Card>
        <Card>
          <h2>Lead statuses</h2>
          <div className="row wrap">
            {leadStatuses.map((status) => (
              <Badge key={status}>{status}</Badge>
            ))}
          </div>
          <h2 className="section-gap">Follow-up states</h2>
          <div className="row wrap">
            {followUpStates.map(([label, variant]) => (
              <Badge key={variant} variant={`follow-${variant}`}>
                {label}
              </Badge>
            ))}
          </div>
        </Card>
        <Card>
          <h2>Performance card</h2>
          <div className="kpi-showcase">
            <KpiCard
              label="Closed sales"
              value={formatCompactCurrency(125_000_000)}
              comparison="8% vs last month"
              sparkline={[8, 12, 9, 19, 18, 27, 22, 30]}
              goal={{ current: 8, target: 12, label: 'Monthly goal' }}
            />
          </div>
        </Card>
        <Card>
          <h2>People and quick actions</h2>
          <div className="row wrap">
            <Avatar name="Amaka Okafor" size="sm" />
            <Avatar name="Amaka Okafor" />
            <Avatar name="Amaka Okafor" size="lg" />
            <IconButton label="Notifications">
              <Bell size={18} />
            </IconButton>
            <IconButton label="Search">
              <Search size={18} />
            </IconButton>
            <IconButton label="Call lead">
              <Phone size={18} />
            </IconButton>
          </div>
          <p className="hint">
            Avatar initials are shown at three sizes. Every icon button has a label.
          </p>
        </Card>
        <Card>
          <h2>Empty, loading and progress</h2>
          <EmptyState
            icon={<ContactRound size={24} />}
            title="No leads yet"
            description="Your new prospects will appear here."
          />
          <div className="skeleton-stack">
            <Skeleton />
            <Skeleton width="72%" />
            <Skeleton height={42} />
          </div>
          <ProgressBar label="Monthly target" value={64} valueText="8 of 12" />
        </Card>
        <Card>
          <h2>Notifications and dialogs</h2>
          <Toast message="Lead saved successfully." kind="success" />
          <Toast message="Could not save changes." kind="error" />
          <Toast message="Follow-up marked done." undo={() => undefined} />
          <div className="row wrap">
            <Button onClick={() => setSheet(true)}>Open bottom sheet</Button>
            <Button variant="secondary" onClick={() => setConfirm(true)}>
              Open confirm dialog
            </Button>
          </div>
        </Card>
        <Card>
          <h2>Search and badges</h2>
          <SearchInput id="style-search" name="search" label="Search leads" />
          <div className="row wrap">
            <Badge variant="follow-due">
              <CalendarClock size={14} />
              Due today
            </Badge>
            <Badge variant="follow-overdue">
              <CalendarClock size={14} />
              Overdue
            </Badge>
            <Badge variant="follow-upcoming">
              <Check size={14} />
              Upcoming
            </Badge>
            <Badge variant="neutral">
              <UsersRound size={14} />
              Agent
            </Badge>
            <Badge variant="blue">
              <FileChartColumn size={14} />
              Reports
            </Badge>
            <Badge variant="lime-outline">
              <HeartHandshake size={14} />
              Interested
            </Badge>
            <Badge variant="neutral">
              <CircleUserRound size={14} />
              Owner
            </Badge>
          </div>
        </Card>
      </div>
      {sheet && (
        <BottomSheet title="Bottom sheet preview" onClose={() => setSheet(false)}>
          <p className="muted">
            This sheet anchors to the bottom on mobile and centers on larger screens.
          </p>
          <Button onClick={() => setSheet(false)}>Done</Button>
        </BottomSheet>
      )}
      {confirm && <ConfirmDialog destructive onClose={() => setConfirm(false)} />}
    </div>
  );
}
