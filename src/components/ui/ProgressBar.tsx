type ProgressBarProps = { value: number; label: string; valueText?: string };

export function ProgressBar({
  value,
  label,
  valueText = `${Math.round(value)}%`,
}: ProgressBarProps) {
  const progress = Math.min(100, Math.max(0, value));
  return (
    <div className="progress-wrap">
      <div className="progress-label">
        <span>{label}</span>
        <span>{valueText}</span>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label={label}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
