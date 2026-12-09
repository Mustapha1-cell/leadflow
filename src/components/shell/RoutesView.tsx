import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { StyleGuide } from '../ui/StyleGuide';
import { pageSubtitles } from './navigation';
import { PlaceholderPage } from './PlaceholderPage';
import { OverviewPage } from '../overview/OverviewPage';
import { LeadsPage } from '../leads/LeadsPage';
import { LeadFormPage } from '../leads/LeadFormPage';
import { LeadDetailsPage } from '../leads/LeadDetailsPage';
import { SettingsPage } from './SettingsPage';
import { FollowUpsPage } from '../followups/FollowUpsPage';
import { ReportsPage } from '../reports/ReportsPage';
import { TeamPage } from '../team/TeamPage';
import { EmailPreviewsPage } from '../reports/EmailPreviewsPage';

type RoutesViewProps = { onBlocked: () => void };

function TeamRoute({ onBlocked }: RoutesViewProps) {
  const { user } = useCurrentUser();
  useEffect(() => {
    if (user.role !== 'owner') onBlocked();
  }, [user.role, onBlocked]);
  return user.role === 'owner' ? <TeamPage /> : <Navigate to="/" replace />;
}

export function RoutesView({ onBlocked }: RoutesViewProps) {
  return (
    <Routes>
      <Route path="/styleguide" element={<StyleGuide />} />
      <Route path="/" element={<OverviewPage />} />
      <Route path="/leads" element={<LeadsPage />} />
      <Route path="/leads/new" element={<LeadFormPage />} />
      <Route path="/leads/:id" element={<LeadDetailsPage />} />
      <Route path="/leads/:id/edit" element={<LeadFormPage />} />
      <Route path="/followups" element={<FollowUpsPage />} />
      <Route path="/reports" element={<ReportsPage onBlocked={onBlocked} />} />
      <Route path="/reports/business" element={<ReportsPage onBlocked={onBlocked} />} />
      <Route path="/reports/agent/:agentId" element={<ReportsPage onBlocked={onBlocked} />} />
      <Route path="/email-previews" element={<EmailPreviewsPage />} />
      <Route path="/team" element={<TeamRoute onBlocked={onBlocked} />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route
        path="*"
        element={
          <PlaceholderPage title="Page not found" subtitle={pageSubtitles['Page not found']} />
        }
      />
    </Routes>
  );
}
