import { ContactRound, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

type PlaceholderPageProps = { title: string; subtitle: string };

export function PlaceholderPage({ title, subtitle }: PlaceholderPageProps) {
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
        </div>
        {title === 'Leads' && (
          <Link to="/leads/new">
            <Button>
              <Plus size={17} />
              Add lead
            </Button>
          </Link>
        )}
      </div>
      <Card className="placeholder">
        <EmptyState
          icon={<ContactRound size={24} />}
          title="Ready for your leads"
          description="This page is a placeholder. LeadFlow is set up to connect real workflow screens here."
        />
      </Card>
    </div>
  );
}
