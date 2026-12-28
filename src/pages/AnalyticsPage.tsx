import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Layout } from '../components/Layout';
import { BreakdownBarList, ClicksTimeSeriesChart, DeviceDonutChart } from '../components/Charts';
import { KpiSkeletonRow } from '../components/Skeleton';
import { api, ApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { AnalyticsOverview } from '../types';
import { downloadCsv, formatNumber } from '../utils/format';

export function AnalyticsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [range, setRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getOverviewAnalytics(range);
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleExportCsv = () => {
    if (!data || data.popularLinks.length === 0) {
      showToast('No link data available to export.', 'info');
      return;
    }
    downloadCsv(
      `linklytics-analytics-${range}.csv`,
      ['Short Code', 'Title', 'Original URL', 'Status', 'Total Clicks', 'Created At'],
      data.popularLinks.map((link) => [
        link.shortCode,
        link.title,
        link.originalUrl,
        link.status,
        link.clickCount,
        link.createdAt,
      ])
    );
    showToast('Exported top links report to CSV.', 'success');
  };

  return (
    <Layout title="Analytics" breadcrumb="Linklytics / Analytics">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-1">
            {(['7d', '30d', '90d', '1y'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  range === key
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {key.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1523] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {loading && !data ? (
          <KpiSkeletonRow />
        ) : data ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Clicks in selected range ({range})
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatNumber(data.summary.clicksInRange)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Lifetime clicks
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatNumber(data.summary.totalClicks)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Average clicks per link
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {data.summary.totalLinks > 0
                    ? (data.summary.totalClicks / data.summary.totalLinks).toFixed(1)
                    : '0.0'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Daily clicks ({range})
                </h2>
                <ClicksTimeSeriesChart
                  mode="daily"
                  dailyClicks={data.dailyClicks}
                  monthlyClicks={data.monthlyClicks}
                />
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Monthly clicks (12 months)
                </h2>
                <ClicksTimeSeriesChart
                  mode="monthly"
                  dailyClicks={data.dailyClicks}
                  monthlyClicks={data.monthlyClicks}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Devices
                </h3>
                <DeviceDonutChart items={data.devices} />
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Browsers
                </h3>
                <BreakdownBarList
                  items={data.browsers}
                  emptyMessage="No browser data recorded yet."
                />
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Referrers
                </h3>
                <BreakdownBarList
                  items={data.referrers}
                  emptyMessage="No referrer data recorded yet."
                />
              </div>
            </div>

            {data.countries.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Countries (from proxy geo headers)
                </h3>
                <BreakdownBarList items={data.countries} emptyMessage="No country data detected." />
              </div>
            )}
          </>
        ) : null}
      </div>
    </Layout>
  );
}
