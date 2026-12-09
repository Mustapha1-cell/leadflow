import { useCallback, useEffect, useState } from 'react';
import { Bell, ChevronRight, Plus } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { followUpCounts } from '../../lib/selectors';
import { leadsService } from '../../services';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { SearchInput } from '../ui/SearchInput';
import { Toast } from '../ui/Toast';
import { BottomTabs } from './BottomTabs';
import { getPageTitle } from './navigation';
import { MobileHeader } from './MobileHeader';
import { ProfileMenu } from './ProfileMenu';
import { RightPanel } from './RightPanel';
import { NotificationCenter } from './NotificationCenter';
import { RoutesView } from './RoutesView';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const { user } = useCurrentUser();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [alertCounts, setAlertCounts] = useState({ due: 0, overdue: 0 });
  const title = getPageTitle(location.pathname);
  const showBlockedToast = useCallback(() => setToast('This view is available to owners only'), []);
  useEffect(() => {
    let active = true;
    const updateCounts = () =>
      void leadsService
        .list(user)
        .then((leads) => {
          if (active)
            setAlertCounts((current) => {
              const counts = followUpCounts(leads);
              return { ...current, due: counts.dueToday, overdue: counts.overdue };
            });
        })
        .catch(() => undefined);
    updateCounts();
    window.addEventListener('leadflow:changed', updateCounts);
    return () => {
      active = false;
      window.removeEventListener('leadflow:changed', updateCounts);
    };
  }, [user]);
  return (
    <div className="app-shell">
      <Sidebar onProfile={() => setProfileOpen(true)} />
      <MobileHeader
        title={title}
        menuOpen={menuOpen}
        onMenu={() => setMenuOpen((open) => !open)}
        onProfile={() => setProfileOpen(true)}
        name={user.name}
      />
      {menuOpen && (
        <div className="mobile-drawer">
          <nav aria-label="Mobile navigation">
            {['Overview', 'Leads', 'Follow-ups', 'Reports'].map((label) => {
              const item = (
                {
                  Overview: '/',
                  Leads: '/leads',
                  'Follow-ups': '/followups',
                  Reports: '/reports',
                } as Record<string, string>
              )[label];
              return (
                <button
                  key={item}
                  onClick={() => {
                    navigate(item);
                    setMenuOpen(false);
                  }}
                >
                  {label}
                </button>
              );
            })}
          </nav>
          <button
            className="demo-tag"
            onClick={() => {
              setMenuOpen(false);
              setProfileOpen(true);
            }}
          >
            Profile and settings
          </button>
        </div>
      )}
      <div className="workspace">
        <header className="desktop-topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>{title}</b>
          </div>
          <div className="topbar-actions">
            <SearchInput id="header-search" name="header-search" label="Search leads" />
            <Button className="desktop-add" onClick={() => navigate('/leads/new')}>
              <Plus size={17} /> Add lead
            </Button>
            <IconButton
              label={`${alertCounts.due} due today, ${alertCounts.overdue} overdue`}
              aria-haspopup="dialog"
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen(true)}
            >
              <Bell size={18} />
              <span className="notification-counts" aria-hidden="true">
                {alertCounts.due + alertCounts.overdue}
              </span>
            </IconButton>
            <button
              className="topbar-profile"
              onClick={() => setProfileOpen(true)}
              aria-label={`Profile for ${user.name}`}
            >
              <span>{user.name}</span>
              <span className="avatar">{user.avatar}</span>
            </button>
          </div>
        </header>
        <main className="main-content">
          <RoutesView onBlocked={showBlockedToast} />
        </main>
        <BottomTabs onAdd={() => navigate('/leads/new')} />
      </div>
      <RightPanel />
      {profileOpen && <ProfileMenu onClose={() => setProfileOpen(false)} />}
      {notificationsOpen && (
        <NotificationCenter
          dueToday={alertCounts.due}
          overdue={alertCounts.overdue}
          onClose={() => setNotificationsOpen(false)}
        />
      )}
      {toast && <Toast message={toast} kind="error" onClose={() => setToast('')} />}
    </div>
  );
}
