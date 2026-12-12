// Semantic status and category badge component with category color mapping.
import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'concert'
  | 'conference'
  | 'sports'
  | 'theatre'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger';

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  concert: 'bg-violet-100 text-violet-800 border-violet-200',
  conference: 'bg-blue-100 text-blue-800 border-blue-200',
  sports: 'bg-green-100 text-green-800 border-green-200',
  theatre: 'bg-rose-100 text-rose-800 border-rose-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-100 text-amber-800 border-amber-200',
  danger: 'bg-rose-100 text-rose-800 border-rose-200',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
