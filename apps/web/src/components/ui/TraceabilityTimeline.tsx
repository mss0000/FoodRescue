import React from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Truck, 
  Building2, 
  Users, 
  PackageCheck,
  AlertCircle
} from 'lucide-react';

interface TraceabilityTimelineProps {
  status: string;
  history?: Array<{
    title: string;
    description?: string;
    timestamp?: string;
    completed: boolean;
    current?: boolean;
  }>;
}

export const TraceabilityTimeline: React.FC<TraceabilityTimelineProps> = ({ status, history }) => {
  const defaultSteps = [
    { key: 'SUBMITTED', label: 'Donation Created', icon: CheckCircle2, role: 'Donor' },
    { key: 'ACCEPTED', label: 'NGO Verification & Inventory', icon: PackageCheck, role: 'Central NGO' },
    { key: 'ALLOCATED', label: 'Need-based Allocation', icon: Building2, role: 'Smart Engine' },
    { key: 'IN_TRANSIT', label: 'Volunteer Pickup & Transit', icon: Truck, role: 'Volunteer' },
    { key: 'RECEIPT_CONFIRMED', label: 'Organisation Receipt', icon: Building2, role: 'Recipient Org' },
    { key: 'COMPLETED', label: 'Beneficiary Distribution', icon: Users, role: 'Final Beneficiaries' },
  ];

  const getStepIndex = (st: string) => {
    const s = (st || '').toUpperCase();
    if (['DRAFT', 'SUBMITTED', 'PENDING_VERIFICATION'].includes(s)) return 0;
    if (['ACCEPTED', 'AVAILABLE'].includes(s)) return 1;
    if (['PARTIALLY_ALLOCATED', 'FULLY_ALLOCATED', 'ALLOCATED'].includes(s)) return 2;
    if (['PICKED_UP', 'READY_FOR_PICKUP', 'IN_TRANSIT', 'VOLUNTEERS_ASSIGNED'].includes(s)) return 3;
    if (['DELIVERED', 'RECEIPT_CONFIRMED'].includes(s)) return 4;
    if (['DISTRIBUTED', 'COMPLETED'].includes(s)) return 5;
    return 1;
  };

  const currentIndex = getStepIndex(status);

  return (
    <div className="w-full py-4">
      <div className="relative">
        {/* Progress Bar background */}
        <div className="hidden sm:block absolute top-1/2 left-0 right-0 h-1 bg-slate-200 -translate-y-1/2 z-0" />
        <div 
          className="hidden sm:block absolute top-1/2 left-0 h-1 bg-emerald-500 -translate-y-1/2 z-0 transition-all duration-500" 
          style={{ width: `${(currentIndex / (defaultSteps.length - 1)) * 100}%` }}
        />

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-4 relative z-10">
          {defaultSteps.map((step, idx) => {
            const isCompleted = idx <= currentIndex;
            const isCurrent = idx === currentIndex;
            const Icon = step.icon;

            return (
              <div key={step.key} className="flex flex-col items-center text-center">
                <div 
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                    isCurrent 
                      ? 'bg-emerald-600 border-white text-white shadow-lg ring-4 ring-emerald-100 scale-110' 
                      : isCompleted 
                        ? 'bg-emerald-500 border-emerald-500 text-white' 
                        : 'bg-white border-slate-300 text-slate-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="mt-2.5">
                  <span className={`block text-xs font-bold leading-tight ${isCurrent ? 'text-emerald-700' : isCompleted ? 'text-slate-800' : 'text-slate-400'}`}>
                    {step.label}
                  </span>
                  <span className="block text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider font-semibold">
                    {step.role}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
