import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';

type KpiCardProps = {
  label: string;
  value: string;
  comparison: string;
  positive?: boolean;
  sparkline?: number[];
  goal?: { current: number; target: number; label: string };
};

export function KpiCard({
  label,
  value,
  comparison,
  positive = true,
  sparkline,
  goal,
}: KpiCardProps) {
  const points = sparkline
    ?.map(
      (point, index) => `${index * (100 / Math.max(1, sparkline.length - 1))},${32 - point * 0.28}`,
    )
    .join(' ');
  return (
    <Card className="kpi">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      <small className={`kpi-comparison ${positive ? 'good' : 'bad'}`}>
        {positive ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
        {comparison}
      </small>
      {points && (
        <svg
          className="sparkline"
          viewBox="0 0 100 36"
          preserveAspectRatio="none"
          aria-label={`${label} trend`}
          role="img"
        >
          <polyline points={points} />
        </svg>
      )}
      {goal && (
        <ProgressBar
          label={goal.label}
          value={(goal.current / goal.target) * 100}
          valueText={`${goal.current} / ${goal.target}`}
        />
      )}
    </Card>
  );
}
