interface ProgressBarProps {
  value: number;
  className?: string;
  barClassName?: string;
}

export function ProgressBar({
  value,
  className = 'w-full h-1.5',
  barClassName = 'fill-indigo-600',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <svg
      className={`${className} rounded-full overflow-hidden bg-slate-100 block`}
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <rect x="0" y="0" width={clamped} height="10" className={barClassName} />
    </svg>
  );
}
