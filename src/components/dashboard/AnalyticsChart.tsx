import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useDashboardStore } from '@/stores';
import { CHART_DATA_7D, CHART_DATA_14D, CHART_DATA_30D, CHART_DATA_90D, PROJECT_PROGRESS } from '@/data';
import type { DateRange } from '@/types';
import { cn } from '@/utils';

const DATA_MAP: Record<DateRange, typeof CHART_DATA_7D> = {
  '7d': CHART_DATA_7D,
  '14d': CHART_DATA_14D,
  '30d': CHART_DATA_30D,
  '90d': CHART_DATA_90D,
};

const DATE_RANGE_OPTIONS: { value: DateRange; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '14d', label: '14 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[var(--surface-el)] border border-[var(--border)] rounded-xl p-3 shadow-lg text-xs">
      <p className="text-[var(--txt-m)] mb-2 font-medium">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-[var(--txt-2)] capitalize">{p.name}:</span>
          <span className="text-[var(--txt)] font-semibold">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export const AnalyticsChart: React.FC = () => {
  const { dateRange, setDateRange } = useDashboardStore();
  const data = DATA_MAP[dateRange];

  return (
    <div className="card p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-base font-semibold text-[var(--txt)]">Task Analytics</h2>
          <p className="text-xs text-[var(--txt-m)] mt-0.5">Track completed, created and pending tasks</p>
        </div>
        <div className="flex items-center gap-1 bg-[var(--surface-el)] rounded-lg p-1">
          {DATE_RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDateRange(opt.value)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-150',
                dateRange === opt.value
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'text-[var(--txt-2)] hover:text-[var(--txt)]'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Area Chart */}
      <div className="mb-6">
        <p className="text-xs text-[var(--txt-m)] font-medium uppercase tracking-wider mb-3">
          Task Volume
        </p>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorPending" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: 'var(--txt-m)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: 'var(--txt-m)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="completed"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#colorCompleted)"
              dot={false}
              activeDot={{ r: 4, fill: '#6366f1' }}
            />
            <Area
              type="monotone"
              dataKey="created"
              stroke="#8b5cf6"
              strokeWidth={2}
              fill="url(#colorCreated)"
              dot={false}
              activeDot={{ r: 4, fill: '#8b5cf6' }}
            />
            <Area
              type="monotone"
              dataKey="pending"
              stroke="#f59e0b"
              strokeWidth={2}
              fill="url(#colorPending)"
              dot={false}
              activeDot={{ r: 4, fill: '#f59e0b' }}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }}
              formatter={(value) => (
                <span style={{ color: 'var(--txt-2)' }}>{value}</span>
              )}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Project Progress Bar Chart */}
      <div>
        <p className="text-xs text-[var(--txt-m)] font-medium uppercase tracking-wider mb-3">
          Project Progress
        </p>
        <div className="space-y-3">
          {PROJECT_PROGRESS.map((p) => (
            <div key={p.name}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-[var(--txt-2)] truncate max-w-[200px]">{p.name}</span>
                <span className="text-xs font-semibold text-[var(--txt)]">{p.progress}%</span>
              </div>
              <div className="h-1.5 bg-[var(--surface-el)] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${p.progress}%`, background: p.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
