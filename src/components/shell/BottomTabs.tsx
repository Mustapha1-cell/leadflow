import { NavLink } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { navigation } from './navigation';

type BottomTabsProps = { onAdd: () => void };

export function BottomTabs({ onAdd }: BottomTabsProps) {
  const tabs = navigation.slice(0, 4);
  return (
    <nav className="bottom-tabs" aria-label="Primary navigation">
      {tabs.map(({ label, to, icon: Icon }, index) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `bottom-link slot-${index + 1} ${isActive ? 'active' : ''}`}
        >
          <Icon size={20} />
          <small>{label}</small>
        </NavLink>
      ))}
      <button className="add-action" aria-label="Add lead" onClick={onAdd}>
        <Plus size={22} />
      </button>
    </nav>
  );
}
