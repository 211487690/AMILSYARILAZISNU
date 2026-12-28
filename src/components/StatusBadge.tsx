import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { StatusAmilSyari, ToastMessage } from '../types/models';

export function AmilStatusBadge({
  status,
  compact = false,
}: {
  status: StatusAmilSyari;
  compact?: boolean;
}) {
  if (status === "AMIL SYAR'I") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap rounded-md bg-[#064E3B] text-white border border-[#043927] ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
        AMIL SYAR&apos;I
      </span>
    );
  }
  if (status === 'Menunggu Baiat') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap rounded-md bg-amber-50 text-amber-800 border border-amber-200 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <Clock className="w-3.5 h-3.5 shrink-0" />
        Menunggu Baiat
      </span>
    );
  }
  if (status === 'Baiat Selesai, Kehadiran Belum Terpenuhi') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-medium rounded-md bg-sky-50 text-sky-800 border border-sky-200 ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span className="whitespace-nowrap">{compact ? 'Baiat Selesai (Belum Hadir)' : status}</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap rounded-md bg-rose-50 text-rose-800 border border-rose-200 ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      Belum Memenuhi Syarat
    </span>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Hapus Data',
  cancelLabel = 'Batal',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#031B13]/78 backdrop-blur-xl p-4 sm:p-6 transition-all duration-200"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-white/60 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.65)] overflow-hidden animate-[modalIn_220ms_cubic-bezier(0.16,1,0.3,1)]">
        <div
          className={`h-1.5 w-full ${
            danger
              ? 'bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500'
              : 'bg-gradient-to-r from-[#064E3B] via-[#0D7A5C] to-[#D4AF37]'
          }`}
        />
        <div className="px-7 pt-7 pb-6 text-center">
          <div
            className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center shadow-sm ${
              danger
                ? 'bg-rose-50 text-rose-700 border border-rose-200/80'
                : 'bg-emerald-50 text-[#064E3B] border border-emerald-200/80'
            }`}
          >
            {danger ? <AlertCircle className="w-7 h-7" /> : <ShieldCheck className="w-7 h-7" />}
          </div>
          <h3 className="text-lg font-bold text-[#14231C] tracking-tight">{title}</h3>
          <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">{message}</p>
        </div>
        <div className="px-6 py-4 bg-[#F8F9F7] border-t border-stone-200/80 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-stone-700 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white rounded-xl shadow-sm transition-colors whitespace-nowrap disabled:opacity-60 ${
              danger
                ? 'bg-rose-700 hover:bg-rose-800'
                : 'bg-[#064E3B] hover:bg-[#043927]'
            }`}
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[80] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => {
        const style =
          t.type === 'success'
            ? 'bg-[#064E3B] text-white border-[#043927]'
            : t.type === 'error'
              ? 'bg-rose-800 text-white border-rose-900'
              : t.type === 'warning'
                ? 'bg-amber-700 text-white border-amber-800'
                : 'bg-slate-800 text-white border-slate-900';
        const Icon =
          t.type === 'success'
            ? CheckCircle2
            : t.type === 'error'
              ? XCircle
              : t.type === 'warning'
                ? AlertCircle
                : Info;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm ${style}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Tutup notifikasi"
              className="opacity-80 hover:opacity-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ModalShell({
  open,
  title,
  subtitle,
  maxWidth = 'max-w-xl',
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#031B13]/75 backdrop-blur-xl p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`bg-white w-full ${maxWidth} rounded-2xl border border-white/60 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.6)] overflow-hidden my-auto animate-[modalIn_220ms_cubic-bezier(0.16,1,0.3,1)]`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-stone-200 bg-[#FBFBF9]">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#14231C]">{title}</h3>
            {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/70 hover:text-stone-800 transition-colors"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
