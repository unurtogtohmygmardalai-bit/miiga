import { CheckCircle2, Clock } from 'lucide-react';
import { PaymentStatus } from '../types';

interface StatusBadgeProps {
  status: PaymentStatus;
  onClick?: () => void;
  title?: string;
}

export function StatusBadge({ status, onClick, title }: StatusBadgeProps) {
  const isPaid = status === 'Төлөгдсөн';
  const baseClass =
    'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors';
  const colorClass = isPaid
    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
    : 'bg-amber-50 text-amber-700 border border-amber-200/80';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={`${baseClass} ${colorClass} ${
          isPaid ? 'hover:bg-emerald-100/80' : 'hover:bg-amber-100/80'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500`}
      >
        {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
        <span>{status}</span>
      </button>
    );
  }

  return (
    <span className={`${baseClass} ${colorClass}`}>
      {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
      <span>{status}</span>
    </span>
  );
}
