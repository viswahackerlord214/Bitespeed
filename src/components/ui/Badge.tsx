import React from 'react';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-slate-100 text-slate-700 border-slate-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
  purple: 'bg-violet-50 text-violet-700 border-violet-200',
};

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}> = ({ children, variant = 'default', className = '' }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${VARIANT_CLASSES[variant]} ${className}`}
  >
    {children}
  </span>
);

export function getStatusVariant(status: string): BadgeVariant {
  switch (status) {
    case 'Completed':
    case 'Resolved':
    case 'On Track':
      return 'success';
    case 'In Progress':
      return 'info';
    case 'Delayed':
    case 'At Risk':
    case 'Open':
      return 'warning';
    case 'Blocked':
    case 'Overdue':
    case 'Critical':
    case 'Escalated':
      return 'danger';
    default:
      return 'default';
  }
}
