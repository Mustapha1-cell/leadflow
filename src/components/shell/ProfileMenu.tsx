import { Link } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { Avatar } from '../ui/Avatar';
import { useCurrentUser } from '../../context/UserContext';

type ProfileMenuProps = { onClose: () => void };

export function ProfileMenu({ onClose }: ProfileMenuProps) {
  const { user, agents, switchUser } = useCurrentUser();
  return (
    <Modal title="Profile and demo role" onClose={onClose}>
      <div className="role-list">
        {agents.map((person) => (
          <button
            key={person.id}
            className={`role-option ${user.id === person.id ? 'chosen' : ''}`}
            onClick={() => {
              switchUser(person.id);
              onClose();
            }}
          >
            <Avatar name={person.name} />
            <span>
              <b>{person.name}</b>
              <small>{person.role === 'owner' ? 'Owner / Manager' : 'Agent'}</small>
            </span>
            {user.id === person.id && <span className="role-check">✓</span>}
          </button>
        ))}
      </div>
      <nav className="profile-links" aria-label="Profile navigation">
        {user.role === 'owner' && (
          <Link to="/team" onClick={onClose}>
            Team
          </Link>
        )}
        <Link to="/settings" onClick={onClose}>
          Settings
        </Link>
      </nav>
      <div className="demo-tag">● Demo mode</div>
    </Modal>
  );
}
