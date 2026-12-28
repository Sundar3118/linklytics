import React, { useEffect, useState } from 'react';
import { X, Link2 } from 'lucide-react';
import { api, ApiError } from '../services/api';
import type { ShortUrl } from '../types';
import { toLocalDateTimeInput } from '../utils/format';

interface CreateEditLinkModalProps {
  open: boolean;
  editingLink?: ShortUrl | null;
  onClose: () => void;
  onSaved: (link: ShortUrl, isEdit: boolean) => void;
}

export function CreateEditLinkModal({
  open,
  editingLink,
  onClose,
  onSaved,
}: CreateEditLinkModalProps) {
  const isEdit = Boolean(editingLink);
  const [originalUrl, setOriginalUrl] = useState('');
  const [title, setTitle] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingLink) {
      setOriginalUrl(editingLink.originalUrl);
      setTitle(editingLink.title || '');
      setCustomAlias(editingLink.customAlias || editingLink.shortCode);
      setExpiresAt(toLocalDateTimeInput(editingLink.expiresAt));
      setIsActive(editingLink.isActive);
    } else {
      setOriginalUrl('');
      setTitle('');
      setCustomAlias('');
      setExpiresAt('');
      setIsActive(true);
    }
  }, [open, editingLink]);

  if (!open) return null;

  const originPreview =
    typeof window !== 'undefined' ? `${window.location.host}/` : 'linklytics.app/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedUrl = originalUrl.trim();
    if (!trimmedUrl) {
      setError('Please enter a destination URL.');
      return;
    }

    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError('URL must begin with http:// or https://.');
        return;
      }
    } catch {
      setError('Please enter a valid URL including https:// or http://.');
      return;
    }

    const trimmedAlias = customAlias.trim();
    if (trimmedAlias && !/^[a-zA-Z0-9_-]{3,40}$/.test(trimmedAlias)) {
      setError('Custom alias must be 3–40 characters (letters, numbers, hyphens, or underscores).');
      return;
    }

    let isoExpiry: string | null = null;
    if (expiresAt) {
      const expDate = new Date(expiresAt);
      if (Number.isNaN(expDate.getTime()) || expDate.getTime() <= Date.now()) {
        setError('Expiration date must be set in the future.');
        return;
      }
      isoExpiry = expDate.toISOString();
    }

    setSubmitting(true);
    try {
      if (isEdit && editingLink) {
        const res = await api.updateUrl(editingLink.id, {
          originalUrl: trimmedUrl,
          title: title.trim(),
          customAlias: trimmedAlias || null,
          expiresAt: isoExpiry,
          isActive,
        });
        onSaved(res.url, true);
      } else {
        const res = await api.createUrl({
          originalUrl: trimmedUrl,
          title: title.trim() || undefined,
          customAlias: trimmedAlias || undefined,
          expiresAt: isoExpiry,
        });
        onSaved(res.url, false);
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Could not save link. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="link-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Link2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h2
              id="link-modal-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              {isEdit ? 'Edit Short Link' : 'Create Short Link'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="destination-url"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Destination URL
            </label>
            <input
              id="destination-url"
              type="url"
              required
              autoFocus
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              placeholder="https://example.com/product/launch-notes"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono"
            />
          </div>

          <div>
            <label
              htmlFor="link-title"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Label <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="link-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Q4 Product Announcement"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="custom-alias"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Custom alias <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <div className="flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20">
              <span className="inline-flex items-center bg-slate-50 dark:bg-slate-800/80 px-3 text-xs font-mono text-slate-500 dark:text-slate-400 border-r border-slate-300 dark:border-slate-700 whitespace-nowrap max-w-[160px] truncate">
                {originPreview}
              </span>
              <input
                id="custom-alias"
                type="text"
                maxLength={40}
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value.replace(/\s+/g, '-'))}
                placeholder="spring-release"
                className="flex-1 min-w-0 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Leave blank to generate a unique 7-character short code automatically.
            </p>
          </div>

          <div>
            <label
              htmlFor="expires-at"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Expiration date <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="expires-at"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {expiresAt && (
              <button
                type="button"
                onClick={() => setExpiresAt('')}
                className="mt-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
              >
                Clear expiration date
              </button>
            )}
          </div>

          {isEdit && (
            <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-4">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Link active</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Inactive links show a paused notice instead of redirecting.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                  isActive ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
