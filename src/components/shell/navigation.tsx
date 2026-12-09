import {
  BarChart3,
  CalendarClock,
  ContactRound,
  LayoutDashboard,
  Settings,
  UsersRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NavigationItem = { label: string; to: string; icon: LucideIcon };

export const navigation: NavigationItem[] = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Leads', to: '/leads', icon: ContactRound },
  { label: 'Follow-ups', to: '/followups', icon: CalendarClock },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
  { label: 'Team', to: '/team', icon: UsersRound },
  { label: 'Settings', to: '/settings', icon: Settings },
];

const pageTitles: Record<string, string> = {
  '/': 'Overview',
  '/leads': 'Leads',
  '/leads/new': 'Add lead',
  '/followups': 'Follow-ups',
  '/reports': 'Reports',
  '/email-previews': 'Email previews',
  '/team': 'Team',
  '/settings': 'Settings',
  '/styleguide': 'Styleguide',
};

export function getPageTitle(pathname: string) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (/^\/reports\//.test(pathname)) return 'Reports';
  if (/^\/leads\/[^/]+\/edit$/.test(pathname)) return 'Edit lead';
  if (/^\/leads\/[^/]+$/.test(pathname)) return 'Lead details';
  return 'Page not found';
}

export const pageSubtitles: Record<string, string> = {
  Overview: 'Your workspace at a glance.',
  Leads: 'Track and manage your prospects.',
  'Add lead': 'Add a prospect to your pipeline.',
  'Lead details': 'Review this prospect and their activity.',
  'Edit lead': 'Update this prospect’s information.',
  'Follow-ups': 'Stay on top of every next step.',
  Reports: 'Understand your lead and sales performance.',
  'Email previews': 'Review the planned email templates using your demo data.',
  Team: 'See the people and roles in your workspace.',
  Settings: 'Manage demo preferences and data.',
  Styleguide: 'LeadFlow components and interaction states.',
  'Page not found': 'This page is not available.',
};
