import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, Download, Copy, Check } from 'lucide-react';
import type { ShortUrl } from '../types';
import { api } from '../services/api';
import { displayShortPath } from '../utils/format';
import { useToast } from '../context/ToastContext';

interface QrCodeModalProps {
  link: ShortUrl | null;
  onClose: () => void;
}

export function QrCodeModal({ link, onClose }: QrCodeModalProps) {
  const { showToast } = useToast();
  const [dataUrl, setDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!link) return;
    let cancelled = false;
    QRCode.toDataURL(link.shortUrl, {
      width: 512,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [link]);

  if (!link) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link.shortUrl);
      setCopied(true);
      showToast('Short URL copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Unable to access clipboard.', 'error');
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await api.downloadQrPng(link.id, link.shortCode);
      showToast('QR code downloaded as PNG.', 'success');
    } catch {
      if (dataUrl) {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `linklytics-qr-${link.shortCode}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('QR code downloaded as PNG.', 'success');
      } else {
        showToast('Could not download QR code.', 'error');
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <h2 id="qr-modal-title" className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            QR Code
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close QR code modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            {dataUrl ? (
              <img
                src={dataUrl}
                alt={`QR code for ${link.shortUrl}`}
                className="h-52 w-52 object-contain"
              />
            ) : (
              <div className="h-52 w-52 animate-pulse rounded bg-slate-100" />
            )}
          </div>

          <p className="mt-4 font-mono text-sm font-medium text-slate-900 dark:text-slate-100 break-all">
            {displayShortPath(link.shortUrl)}
          </p>
          {link.title && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{link.title}</p>
          )}

          <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>{downloading ? 'Saving…' : 'PNG'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
