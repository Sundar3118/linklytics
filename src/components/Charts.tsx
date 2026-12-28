import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import type { BreakdownItem, MonthlySeriesPoint, TimeSeriesPoint } from '../types';
import { formatDayLabel, formatMonthLabel, formatNumber } from '../utils/format';

const CHART_COLORS = ['#2563EB', '#0EA5E9', '#64748B', '#16A34A', '#D97706', '#94A3B8'];

export function ClicksTimeSeriesChart({
  mode,
  dailyClicks,
  monthlyClicks,
}: {
  mode: 'daily' | 'monthly';
  dailyClicks: TimeSeriesPoint[];
  monthlyClicks: MonthlySeriesPoint[];
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const strokeColor = isDark ? '#3B82F6' : '#2563EB';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';

  const data =
    mode === 'daily'
      ? dailyClicks.map((d) => ({ label: formatDayLabel(d.date), clicks: d.clicks }))
      : monthlyClicks.map((m) => ({ label: formatMonthLabel(m.month), clicks: m.clicks }));

  const hasClicks = data.some((d) => d.clicks > 0);

  if (!hasClicks) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
        No click events recorded for this period yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        {mode === 'daily' ? (
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="linklyticsAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={isDark ? 0.28 : 0.18} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
            <XAxis
              dataKey="label"
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                borderColor: tooltipBorder,
                borderRadius: 8,
                fontSize: 12,
                color: isDark ? '#F1F5F9' : '#0F172A',
              }}
              formatter={(value) => [formatNumber(Number(value ?? 0)), 'Clicks']}
            />
            <Area
              type="monotone"
              dataKey="clicks"
              stroke={strokeColor}
              strokeWidth={2}
              fill="url(#linklyticsAreaFill)"
              activeDot={{ r: 4, fill: strokeColor }}
            />
          </AreaChart>
        ) : (
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
            <XAxis
              dataKey="label"
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                borderColor: tooltipBorder,
                borderRadius: 8,
                fontSize: 12,
                color: isDark ? '#F1F5F9' : '#0F172A',
              }}
              formatter={(value) => [formatNumber(Number(value ?? 0)), 'Clicks']}
            />
            <Bar dataKey="clicks" fill={strokeColor} radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function DeviceDonutChart({ items }: { items: BreakdownItem[] }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const total = items.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No device data recorded yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={items}
              dataKey="value"
              nameKey="name"
              innerRadius={50}
              outerRadius={72}
              paddingAngle={2}
              stroke="none"
            >
              {items.map((entry, idx) => (
                <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#334155' : '#E2E8F0',
                borderRadius: 8,
                fontSize: 12,
                color: isDark ? '#F1F5F9' : '#0F172A',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full flex-1 space-y-2.5">
        {items.map((item, idx) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.name} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  aria-hidden="true"
                />
                <span className="truncate text-slate-700 dark:text-slate-300">{item.name}</span>
              </div>
              <div className="flex items-center gap-3 font-mono tabular-nums shrink-0 text-xs">
                <span className="text-slate-900 dark:text-slate-100 font-medium">
                  {formatNumber(item.value)}
                </span>
                <span className="w-9 text-right text-slate-500 dark:text-slate-400">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BreakdownBarList({
  items,
  emptyMessage,
}: {
  items: BreakdownItem[];
  emptyMessage: string;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <div className="flex h-36 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
        return (
          <div key={item.name}>
            <div className="flex items-center justify-between gap-3 text-sm mb-1">
              <span className="truncate text-slate-700 dark:text-slate-300">{item.name}</span>
              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                {formatNumber(item.value)} <span className="text-slate-400 dark:text-slate-500">({pct}%)</span>
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                style={{ width: `${Math.max(pct, 2)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
