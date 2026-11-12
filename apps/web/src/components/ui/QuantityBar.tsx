import React from 'react';

interface QuantityBarProps {
  total: number;
  allocated?: number;
  delivered?: number;
  distributed?: number;
  remaining?: number;
  unit: string;
}

export const QuantityBar: React.FC<QuantityBarProps> = ({
  total,
  allocated = 0,
  delivered = 0,
  distributed = 0,
  remaining,
  unit,
}) => {
  const safeTotal = total > 0 ? total : 1;
  const distPercent = Math.min(100, (distributed / safeTotal) * 100);
  const delivPercent = Math.min(100 - distPercent, ((delivered - distributed) / safeTotal) * 100);
  const allocPercent = Math.min(100 - distPercent - delivPercent, ((allocated - delivered) / safeTotal) * 100);
  const remainingQuantity = remaining ?? Math.max(0, total - allocated);

  return (
    <div className="w-full">
      <div className="flex justify-between items-center text-xs mb-1.5 font-medium">
        <span className="text-slate-600">
          <strong className="text-slate-900">{total}</strong> {unit} total
        </span>
        <span className="text-slate-500">
          Remaining: <strong className="text-emerald-700">{remainingQuantity} {unit}</strong>
        </span>
      </div>
      <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
        {distPercent > 0 && (
          <div 
            style={{ width: `${distPercent}%` }} 
            className="bg-purple-600 h-full transition-all" 
            title={`Distributed: ${distributed} ${unit}`}
          />
        )}
        {delivPercent > 0 && (
          <div 
            style={{ width: `${delivPercent}%` }} 
            className="bg-blue-500 h-full transition-all" 
            title={`Delivered: ${delivered - distributed} ${unit}`}
          />
        )}
        {allocPercent > 0 && (
          <div 
            style={{ width: `${allocPercent}%` }} 
            className="bg-amber-400 h-full transition-all" 
            title={`Allocated: ${allocated - delivered} ${unit}`}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-3 text-[11px] mt-2 text-slate-500">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-xs bg-purple-600 inline-block" /> Distributed ({distributed})
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" /> Delivered ({delivered})
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" /> Allocated ({allocated})
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 inline-block" /> Remaining ({remainingQuantity})
        </span>
      </div>
    </div>
  );
};
