import { useCallback, useEffect, useState } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  BarChart3,
  Plus,
  QrCode,
  Link2,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { CreateEditLinkModal } from '../components/CreateEditLinkModal';
import { QrCodeModal } from '../components/QrCodeModal';
import { StatusText } from '../components/StatusText';
import { KpiSkeletonRow, TableSkeleton } from '../components/Skeleton';
import { BreakdownBarList, ClicksTimeSeriesChart, DeviceDonutChart } from '../components/Charts';
import { api, ApiError } from '../services/api';
import { useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import type { AnalyticsOverview, ShortUrl } from '../types';
import {
  displayShortPath,
  formatNumber,
  formatRelativeTime,
  truncateUrl,
} from '../utils/format';

export function DashboardPage() {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [range, setRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('daily');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [qrLink, setQrLink] = useState<ShortUrl | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getOverviewAnalytics(range);
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load dashboard analytics.'
      );
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleCopy = async (link: ShortUrl) => {
    try {
      await navigator.clipboard.writeText(link.shortUrl);
      setCopiedId(link.id);
      showToast('Short URL copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast('Unable to access clipboard.', 'error');
    }
  };

  const summary = data?.summary;

  return (
    <Layout
      title="Dashboard"
      breadcrumb="Linklytics / Overview"
      onCreateLink={() => setCreateOpen(true)}
    >
      <div className="space-y-6">
        {/* Range controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Summary of your shortened links and recorded click events.
          </p>
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-1">
            {(['7d', '30d', '90d', '1y'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  range === key
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {key.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="rounded-md border border-red-300 dark:border-red-800 px-3 py-1 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* KPI Cards */}
        {loading && !data ? (
          <KpiSkeletonRow />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total links
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {formatNumber(summary?.totalLinks ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                All links in your account
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total clicks
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {formatNumber(summary?.totalClicks ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatNumber(summary?.clicksInRange ?? 0)} in last {range}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active links
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatNumber(summary?.activeLinks ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatNumber(summary?.inactiveLinks ?? 0)} paused
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Expired links
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-red-700 dark:text-red-400">
                {formatNumber(summary?.expiredLinks ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                History preserved
              </p>
            </div>
          </div>
        )}

        {/* Empty state when account has zero links */}
        {!loading && summary && summary.totalLinks === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1523] px-6 py-14 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
              <Link2 className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </div>
            <h2 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Create your first short link
            </h2>
            <p className="mt-1.5 max-w-sm mx-auto text-sm text-slate-600 dark:text-slate-400">
              Once you shorten a URL and share it, clicks, devices, and referrers will appear here
              automatically.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create Link</span>
            </button>
          </div>
        )}

        {/* Charts Row */}
        {summary && summary.totalLinks > 0 && (
          <>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Clicks over time
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {chartMode === 'daily'
                      ? `Daily redirect volume over the last ${range}`
                      : 'Monthly redirect volume over the last 12 months'}
                  </p>
                </div>
                <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
                  <button
                    type="button"
                    onClick={() => setChartMode('daily')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      chartMode === 'daily'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Daily
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('monthly')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      chartMode === 'monthly'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Monthly
                  </button>
                </div>
              </div>
              <ClicksTimeSeriesChart
                mode={chartMode}
                dailyClicks={data.dailyClicks}
                monthlyClicks={data.monthlyClicks}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Device breakdown
                </h2>
                <DeviceDonutChart items={data.devices} />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  Top referrers
                </h2>
                <BreakdownBarList
                  items={data.referrers}
                  emptyMessage="No referrer data recorded yet."
                />
              </div>
            </div>

            {/* Popular links & Recent activity */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Most popular links
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('/links')}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                  >
                    View all
                  </button>
                </div>

                {loading && !data ? (
                  <TableSkeleton rows={4} />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50/70 dark:bg-slate-900/50 text-xs font-medium text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-5 py-2.5">Short Link</th>
                          <th className="px-4 py-2.5">Status</th>
                          <th className="px-4 py-2.5 text-right">Clicks</th>
                          <th className="px-5 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {data.popularLinks.map((link) => (
                          <tr
                            key={link.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="px-5 py-3">
                              <button
                                type="button"
                                onClick={() => navigate(`/links/${link.id}`)}
                                className="font-mono text-xs font-medium text-blue-700 hover:underline dark:text-blue-400 text-left cursor-pointer"
                              >
                                {displayShortPath(link.shortUrl)}
                              </button>
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                                {link.title || truncateUrl(link.originalUrl, 44)}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <StatusText status={link.status} />
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums font-medium text-slate-900 dark:text-slate-100">
                              {formatNumber(link.clickCount)}
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(link)}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                                  title="Copy short URL"
                                  aria-label="Copy short URL"
                                >
                                  {copiedId === link.id ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQrLink(link)}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                                  title="QR Code"
                                  aria-label="Open QR Code"
                                >
                                  <QrCode className="h-3.5 w-3.5" />
                                </button>
                                <a
                                  href={link.shortUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                  title="Open short link"
                                  aria-label="Open short link"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/links/${link.id}`)}
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                                  title="Link analytics"
                                  aria-label="View link analytics"
                                >
                                  <BarChart3 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] overflow-hidden">
                <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                    Recent activity
                  </h2>
                </div>
                {data.recentActivity.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No click events logged yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
                    {data.recentActivity.map((event) => (
                      <li key={event.id} className="px-5 py-3 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => event.urlId && navigate(`/links/${event.urlId}`)}
                            className="font-mono text-xs font-medium text-blue-700 hover:underline dark:text-blue-400 truncate cursor-pointer"
                          >
                            /{event.shortCode}
                          </button>
                          <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                            {formatRelativeTime(event.clickedAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {event.deviceType} · {event.browser} · {event.referrer}
                          {event.country ? ` · ${event.country}` : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <CreateEditLinkModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={() => {
          showToast('Short link created successfully.', 'success');
          void loadOverview();
        }}
      />

      <QrCodeModal link={qrLink} onClose={() => setQrLink(null)} />
    </Layout>
  );
}
