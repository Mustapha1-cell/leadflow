import { Building2 } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useCurrentUser } from '../../context/UserContext';
import { Avatar } from '../ui/Avatar';
import { navigation } from './navigation';

type SidebarProps = { onProfile: () => void };

export function Sidebar({ onProfile }: SidebarProps) {
  const { user } = useCurrentUser();
  const items = navigation.filter((item) => item.label !== 'Team' || user.role === 'owner');
  return (
    <aside className="sidebar">
      <a href="/" className="brand">
        <span className="brand-icon">
          <Building2 size={19} />
        </span>
        <span>
          LeadFlow<small>REAL ESTATE CRM</small>
        </span>
      </a>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Workspace navigation">
        {items.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={label}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="side-bottom">
        <div className="demo-tag">● Demo mode</div>
        <button className="profile" onClick={onProfile} aria-label="Open profile menu">
          <Avatar name={user.name} />
          <span>
            <b>{user.name}</b>
            <small>{user.role === 'owner' ? 'Owner / Manager' : 'Agent'}</small>
          </span>
        </button>
      </div>
    </aside>
  );
}
