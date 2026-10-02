import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const normalized = (status || '').toUpperCase();

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';

  // Donation statuses
  if (['AVAILABLE', 'ACCEPTED', 'CONFIRMED', 'COMPLETED', 'VERIFIED', 'ACTIVE', 'FULFILLED'].includes(normalized)) {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['PENDING', 'PENDING_VERIFICATION', 'SUBMITTED', 'DRAFT', 'VOLUNTEERS_REQUESTED', 'CREATED'].includes(normalized)) {
    colorClasses = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (['REJECTED', 'CANCELLED', 'EXPIRED', 'DAMAGED', 'EXHAUSTED'].includes(normalized)) {
    colorClasses = 'bg-rose-50 text-rose-700 border-rose-200';
  } else if (['IN_TRANSIT', 'PICKED_UP', 'READY_FOR_PICKUP', 'VOLUNTEERS_ASSIGNED', 'PARTIALLY_ALLOCATED', 'PARTIALLY_FULFILLED'].includes(normalized)) {
    colorClasses = 'bg-blue-50 text-blue-700 border-blue-200';
  } else if (['DISTRIBUTED', 'RECEIPT_CONFIRMED', 'FULLY_ALLOCATED'].includes(normalized)) {
    colorClasses = 'bg-purple-50 text-purple-700 border-purple-200';
  }

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5 font-semibold',
  }[size];

  const formatted = normalized.replace(/_/g, ' ');

  return (
    <span className={`inline-flex items-center font-medium rounded-full border ${colorClasses} ${sizeClasses}`}>
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-80" />
      {formatted}
    </span>
  );
};
