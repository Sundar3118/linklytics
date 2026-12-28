import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Copy,
  Check,
  ExternalLink,
  Download,
  Pencil,
  Trash2,
  Power,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { StatusText } from '../components/StatusText';
import { CreateEditLinkModal } from '../components/CreateEditLinkModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { BreakdownBarList, ClicksTimeSeriesChart, DeviceDonutChart } from '../components/Charts';
import { api, ApiError } from '../services/api';
import { useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import type { LinkAnalyticsResponse } from '../types';
import {
  displayShortPath,
  formatDateTime,
  formatNumber,
  formatShortDate,
} from '../utils/format';

export function LinkDetailPage({ linkId }: { linkId: string }) {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const [data, setData] = useState<LinkAnalyticsResponse | null>(null);
  const [range, setRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('daily');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getLinkAnalytics(linkId, range);
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load analytics for this link.'
      );
    } finally {
      setLoading(false);
    }
  }, [linkId, range]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    if (!data?.url.shortUrl) return;
    let cancelled = false;
    QRCode.toDataURL(data.url.shortUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [data?.url.shortUrl]);

  const handleCopy = async () => {
    if (!data?.url) return;
    try {
      await navigator.clipboard.writeText(data.url.shortUrl);
      setCopied(true);
      showToast('Short URL copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast('Unable to access clipboard.', 'error');
    }
  };

  const handleDownloadQr = async () => {
    if (!data?.url) return;
    try {
      await api.downloadQrPng(data.url.id, data.url.shortCode);
      showToast('QR code downloaded as PNG.', 'success');
    } catch {
      if (qrDataUrl) {
        const a = document.createElement('a');
        a.href = qrDataUrl;
        a.download = `linklytics-qr-${data.url.shortCode}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('QR code downloaded as PNG.', 'success');
      } else {
        showToast('Could not download QR code.', 'error');
      }
    }
  };

  const handleToggleActive = async () => {
    if (!data?.url) return;
    try {
      await api.updateUrl(data.url.id, { isActive: !data.url.isActive });
      showToast(data.url.isActive ? 'Link paused.' : 'Link activated.', 'success');
      void loadAnalytics();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!data?.url) return;
    setDeleting(true);
    try {
      await api.deleteUrl(data.url.id);
      showToast('Link deleted.', 'success');
      navigate('/links');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to delete link.', 'error');
      setDeleting(false);
    }
  };

  const link = data?.url;

  return (
    <Layout
      title={link ? `/${link.shortCode}` : 'Link Analytics'}
      breadcrumb="Linklytics / Links / Analytics"
    >
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => navigate('/links')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Links</span>
        </button>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="h-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] animate-pulse" />
        ) : link && data ? (
          <>
            {/* Summary + QR Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <StatusText status={link.status} />
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Created {formatShortDate(link.createdAt)}
                      {link.expiresAt ? ` · Expires ${formatShortDate(link.expiresAt)}` : ' · No expiry'}
                    </span>
                  </div>

                  {link.title && (
                    <h2 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                      {link.title}
                    </h2>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <span className="font-mono text-base font-semibold text-blue-700 dark:text-blue-400 break-all">
                      {displayShortPath(link.shortUrl)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <a
                      href={link.shortUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open
                    </a>
                  </div>

                  <p className="mt-3 font-mono text-xs text-slate-500 dark:text-slate-400 break-all">
                    Destination: {link.originalUrl}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <div className="flex items-center gap-8">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">All-time clicks</p>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                        {formatNumber(link.clickCount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Clicks ({range})</p>
                      <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                        {formatNumber(data.clicksInRange)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleActive()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {link.isActive ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6 flex flex-col items-center justify-center text-center">
                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code for ${link.shortUrl}`}
                      className="h-36 w-36 object-contain"
                    />
                  ) : (
                    <div className="h-36 w-36 animate-pulse rounded bg-slate-100" />
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  512×512 PNG · Encodes short URL
                </p>
                <button
                  type="button"
                  onClick={() => void handleDownloadQr()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </button>
              </div>
            </div>

            {/* Range + Time series */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Clicks over time
                </h2>
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
                    <button
                      type="button"
                      onClick={() => setChartMode('daily')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        chartMode === 'daily'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Daily
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode('monthly')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        chartMode === 'monthly'
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Monthly
                    </button>
                  </div>
                  <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 p-1">
                    {(['7d', '30d', '90d', '1y'] as const).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRange(key)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          range === key
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {key.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <ClicksTimeSeriesChart
                mode={chartMode}
                dailyClicks={data.dailyClicks}
                monthlyClicks={data.monthlyClicks}
              />
            </div>

            {/* Breakdowns */}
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
                <BreakdownBarList
                  items={data.countries}
                  emptyMessage="No country data detected."
                />
              </div>
            )}

            {/* Recent click events */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] overflow-hidden">
              <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Recent click events
                </h3>
              </div>
              {data.recentClicks.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No clicks recorded for this link yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/70 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-2.5">Timestamp</th>
                        <th className="px-4 py-2.5">Referrer</th>
                        <th className="px-4 py-2.5">Device</th>
                        <th className="px-4 py-2.5">Browser</th>
                        <th className="px-4 py-2.5">OS</th>
                        <th className="px-5 py-2.5">Country</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {data.recentClicks.map((click) => (
                        <tr key={click.id}>
                          <td className="px-5 py-3 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {formatDateTime(click.clickedAt)}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {click.referrer}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {click.deviceType}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {click.browser}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                            {click.os || 'Unknown'}
                          </td>
                          <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                            {click.country || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>

      {link && (
        <CreateEditLinkModal
          open={editOpen}
          editingLink={link}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            showToast('Link updated.', 'success');
            void loadAnalytics();
          }}
        />
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this short link?"
        description={
          link
            ? `Deleting /${link.shortCode} permanently removes the link and all recorded click events.`
            : ''
        }
        confirmLabel="Delete Link"
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteOpen(false)}
      />
    </Layout>
  );
}
