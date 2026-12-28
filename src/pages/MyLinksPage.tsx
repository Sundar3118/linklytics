import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Copy,
  Check,
  ExternalLink,
  QrCode,
  BarChart3,
  Pencil,
  Trash2,
  Power,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { CreateEditLinkModal } from '../components/CreateEditLinkModal';
import { QrCodeModal } from '../components/QrCodeModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusText } from '../components/StatusText';
import { TableSkeleton } from '../components/Skeleton';
import { api, ApiError } from '../services/api';
import { useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import type { ShortUrl } from '../types';
import {
  displayShortPath,
  formatNumber,
  formatShortDate,
  truncateUrl,
} from '../utils/format';

export function MyLinksPage() {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const [items, setItems] = useState<ShortUrl[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'expired'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'clicks_desc' | 'clicks_asc'>('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<ShortUrl | null>(null);
  const [qrLink, setQrLink] = useState<ShortUrl | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShortUrl | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listUrls({
        search: searchQuery,
        status: statusFilter,
        sort: sortBy,
        page,
        limit: 10,
      });
      setItems(res.items);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load your links.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, sortBy, page]);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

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

  const handleToggleActive = async (link: ShortUrl) => {
    try {
      const nextActive = !link.isActive;
      await api.updateUrl(link.id, { isActive: nextActive });
      showToast(nextActive ? 'Link activated.' : 'Link paused.', 'success');
      void loadLinks();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not update link status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteUrl(deleteTarget.id);
      showToast('Link deleted.', 'success');
      setDeleteTarget(null);
      if (items.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        void loadLinks();
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete link.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout
      title="My Links"
      breadcrumb="Linklytics / Links"
      onCreateLink={() => {
        setEditingLink(null);
        setModalOpen(true);
      }}
    >
      <div className="space-y-5">
        {/* Search, Filter & Sort Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by URL, alias, or label…"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1523] py-2 pl-9 pr-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'inactive', label: 'Inactive' },
                  { id: 'expired', label: 'Expired' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy);
                setPage(1);
              }}
              aria-label="Sort links"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1523] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="clicks_desc">Most clicks</option>
              <option value="clicks_asc">Least clicks</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Links Table */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] overflow-hidden">
          {loading ? (
            <TableSkeleton rows={6} />
          ) : items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {searchQuery || statusFilter !== 'all'
                  ? 'No links match your filter'
                  : 'No shortened links yet'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery || statusFilter !== 'all'
                  ? 'Try clearing your search or selecting a different status filter.'
                  : 'Create your first short link to start tracking clicks and generating QR codes.'}
              </p>
              {!searchQuery && statusFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingLink(null);
                    setModalOpen(true);
                  }}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Link</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Link</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Clicks</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {items.map((link) => (
                    <tr
                      key={link.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-5 py-3.5 align-top">
                        <button
                          type="button"
                          onClick={() => navigate(`/links/${link.id}`)}
                          className="font-mono text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400 text-left whitespace-nowrap cursor-pointer"
                        >
                          {displayShortPath(link.shortUrl)}
                        </button>
                        {link.title && (
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 truncate max-w-[180px]">
                            {link.title}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <a
                          href={link.originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 font-mono block max-w-[260px] truncate"
                          title={link.originalUrl}
                        >
                          {truncateUrl(link.originalUrl, 48)}
                        </a>
                        {link.expiresAt && (
                          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                            Expires {formatShortDate(link.expiresAt)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <StatusText status={link.status} />
                      </td>
                      <td className="px-4 py-3.5 align-top text-right font-mono text-xs tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {formatNumber(link.clickCount)}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {formatShortDate(link.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => void handleCopy(link)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                            title="Copy short link"
                            aria-label="Copy short link"
                          >
                            {copiedId === link.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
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
                            onClick={() => setQrLink(link)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                            title="View QR code"
                            aria-label="View QR code"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/links/${link.id}`)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                            title="View analytics"
                            aria-label="View analytics"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(link)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                            title={link.isActive ? 'Pause link' : 'Activate link'}
                            aria-label={link.isActive ? 'Pause link' : 'Activate link'}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLink(link);
                              setModalOpen(true);
                            }}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                            title="Edit link"
                            aria-label="Edit link"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(link)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400 cursor-pointer"
                            title="Delete link"
                            aria-label="Delete link"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {total > 0 && (
            <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="tabular-nums">
                Showing {items.length} of {formatNumber(total)} link{total === 1 ? '' : 's'} · Page{' '}
                {page} of {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <CreateEditLinkModal
        open={modalOpen}
        editingLink={editingLink}
        onClose={() => {
          setModalOpen(false);
          setEditingLink(null);
        }}
        onSaved={(_link, isEdit) => {
          showToast(isEdit ? 'Link updated.' : 'Short link created.', 'success');
          void loadLinks();
        }}
      />

      <QrCodeModal link={qrLink} onClose={() => setQrLink(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete short link?"
        description={
          deleteTarget
            ? `Deleting /${deleteTarget.shortCode} permanently removes the link and all recorded click events.`
            : ''
        }
        confirmLabel="Delete Link"
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}
