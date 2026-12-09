import { Menu, X } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { IconButton } from '../ui/IconButton';

type MobileHeaderProps = {
  title: string;
  menuOpen: boolean;
  onMenu: () => void;
  onProfile: () => void;
  name: string;
};

export function MobileHeader({ title, menuOpen, onMenu, onProfile, name }: MobileHeaderProps) {
  return (
    <header className="mobile-header">
      <IconButton label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={onMenu}>
        {menuOpen ? <X /> : <Menu />}
      </IconButton>
      <h1 className="mobile-title">{title}</h1>
      <button className="profile-mini" onClick={onProfile} aria-label="Open profile menu">
        <Avatar name={name} />
      </button>
    </header>
  );
}
