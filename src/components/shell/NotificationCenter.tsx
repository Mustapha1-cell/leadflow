import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, RotateCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { formatDate } from '../../lib/dates';
import { followUpCounts } from '../../lib/selectors';
import { eventsService, leadsService, settingsService } from '../../services';
import type { Lead, LeadEvent } from '../../types';
import { Avatar, Button, Card, EmptyState, Skeleton } from '../ui';
import { BottomSheet } from '../ui/BottomSheet';

type NotificationData = { leads: Lead[]; events: LeadEvent[] };
const notificationTypes = new Set<LeadEvent['type']>(['assigned', 'won', 'lost', 'lead_created']);
const eventCopy: Partial<Record<LeadEvent['type'], string>> = {
  assigned: 'Lead assigned',
  won: 'Sale recorded',
  lost: 'Lead marked lost',
  lead_created: 'Lead added',
};

export function NotificationCenter({
  dueToday,
  overdue,
  onClose,
}: {
  dueToday: number;
  overdue: number;
  onClose: () => void;
}) {
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const [data, setData] = useState<NotificationData>();
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [leads, events] = await Promise.all([leadsService.list(user), eventsService.list()]);
      const visibleIds = new Set(leads.map((lead) => lead.id));
      setData({
        leads,
        events: events
          .filter((event) => visibleIds.has(event.leadId) && notificationTypes.has(event.type))
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, 8),
      });
      setReadIds(settingsService.readNotificationIds());
    } catch {
      setError('Notifications could not be loaded. Try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const markAllRead = () => {
    const ids = [...new Set([...readIds, ...(data?.events ?? []).map((event) => event.id)])];
    settingsService.markNotificationsRead(ids);
    setReadIds(ids);
  };
  const openEvent = (event: LeadEvent) => {
    settingsService.markNotificationsRead([...new Set([...readIds, event.id])]);
    navigate(`/leads/${event.leadId}`);
    onClose();
  };
  const counts = followUpCounts(data?.leads ?? []);
  const unreadCount = (data?.events ?? []).filter((event) => !readIds.includes(event.id)).length;

  return (
    <BottomSheet title="Notifications" onClose={onClose}>
      <div className="notification-center">
        <div className="notification-summary-grid">
          <button
            onClick={() => {
              navigate('/followups?group=due-today');
              onClose();
            }}
          >
            <strong>{dueToday}</strong>
            <span>Due today</span>
          </button>
          <button
            onClick={() => {
              navigate('/followups?group=overdue');
              onClose();
            }}
          >
            <strong>{overdue}</strong>
            <span>Overdue</span>
          </button>
        </div>
        <div className="notification-center-heading">
          <div>
            <h3>Activity</h3>
            <span>{unreadCount} unread</span>
          </div>
          <Button variant="ghost" disabled={!unreadCount} onClick={markAllRead}>
            <CheckCheck size={16} /> Mark all as read
          </Button>
        </div>
        {loading ? (
          <>
            <Skeleton height={70} />
            <Skeleton height={70} />
          </>
        ) : error ? (
          <>
            <EmptyState
              icon={<RotateCw size={22} />}
              title="Notifications unavailable"
              description={error}
            />
            <Button onClick={() => void load()}>Retry</Button>
          </>
        ) : data?.events.length ? (
          data.events.map((event) => {
            const lead = data.leads.find((item) => item.id === event.leadId);
            if (!lead) return null;
            return (
              <button
                className={`notification-event ${readIds.includes(event.id) ? 'read' : ''}`}
                key={event.id}
                onClick={() => openEvent(event)}
              >
                <Avatar name={lead.name} size="sm" />
                <span>
                  <strong>{eventCopy[event.type]}</strong>
                  <span>
                    {lead.name} · {lead.property || 'Property not specified'}
                  </span>
                  <small>{formatDate(event.at)}</small>
                </span>
                {!readIds.includes(event.id) && <i aria-label="Unread" />}
              </button>
            );
          })
        ) : (
          <Card>
            <EmptyState
              icon={<Bell size={21} />}
              title="All caught up"
              description={
                counts.dueToday + counts.overdue
                  ? 'Your follow-up reminders are at the top of this panel.'
                  : 'No new activity is available.'
              }
            />
          </Card>
        )}
      </div>
    </BottomSheet>
  );
}
