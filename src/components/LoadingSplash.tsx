import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { FOOTNOTE_TEXT } from '../lib/constants';

export function LoadingSplash({
  variant,
  logoSrc,
  userName,
  ready = true,
  durationMs = 4000,
  onComplete,
}: {
  variant: 'landing' | 'post-login';
  logoSrc: string;
  userName?: string;
  ready?: boolean;
  durationMs?: number;
  onComplete: () => void;
}) {
  const [progress, setProgress] = useState(1);
  const [exiting, setExiting] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const readyRef = useRef(ready);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const startTime = performance.now();
    let rafId = 0;
    let exitTimer: number | null = null;
    let currentDisplay = 1;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const linear = Math.min(1, elapsed / durationMs);
      // Smooth ease-in-out curve with gentle mid-load pacing
      const eased =
        linear < 0.5
          ? 2 * linear * linear
          : 1 - Math.pow(-2 * linear + 2, 2) / 2;

      const rawTarget = Math.max(1, Math.round(1 + eased * 99));
      // Hold gently at 96% if external auth/database is still loading
      const clampedTarget = !readyRef.current && rawTarget > 96 ? 96 : rawTarget;

      if (clampedTarget > currentDisplay) {
        currentDisplay = clampedTarget;
        setProgress(currentDisplay);
      } else if (readyRef.current && elapsed >= durationMs && currentDisplay < 100) {
        currentDisplay = Math.min(100, currentDisplay + 2);
        setProgress(currentDisplay);
      }

      if (currentDisplay >= 100 && readyRef.current) {
        if (!completedRef.current) {
          completedRef.current = true;
          setExiting(true);
          exitTimer = window.setTimeout(() => {
            onCompleteRef.current();
          }, 380);
        }
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (exitTimer !== null) window.clearTimeout(exitTimer);
    };
  }, [durationMs]);

  const statusText = useMemo(() => {
    if (variant === 'landing') {
      if (progress < 25) return 'Memulai aplikasi LAZISNU Toyomarto...';
      if (progress < 55) return 'Menyiapkan antarmuka & aset resmi...';
      if (progress < 82) return 'Menghubungkan ke layanan cloud...';
      if (progress < 100) return 'Finalisasi sistem, mohon tunggu sebentar...';
      return 'Siap digunakan!';
    }
    if (progress < 25) return 'Memverifikasi sesi pengguna...';
    if (progress < 55) return 'Menyinkronkan data wilayah & lembaga...';
    if (progress < 82) return 'Memuat data pengurus, baiat & presensi...';
    if (progress < 100) return 'Menyiapkan grafik & ringkasan dashboard...';
    return 'Selesai! Membuka dashboard...';
  }, [variant, progress]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#022118] via-[#064E3B] to-[#0B5A44] px-6 text-white transition-all duration-400 ${
        exiting ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-live="polite"
      aria-busy={progress < 100}
    >
      {/* Floating Atmospheric Bokeh Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="anim-orb-1 absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#10B981]/20 blur-3xl" />
        <div className="anim-orb-2 absolute -bottom-28 -right-20 w-96 h-96 rounded-full bg-[#D4AF37]/20 blur-3xl" />
        <div className="anim-orb-3 absolute top-1/3 right-1/4 w-56 h-56 rounded-full bg-[#059669]/20 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.08)_0%,transparent_65%)]" />
      </div>

      {/* Central Animated Card */}
      <div className="relative z-10 w-full max-w-md text-center anim-fade-scale">
        {/* Logo Emblem with Expanding Halo Ring */}
        <div className="relative inline-flex items-center justify-center mb-7">
          <span className="anim-pulse-ring absolute inset-0 -m-3 rounded-3xl border border-[#D4AF37]/45" />
          <span className="anim-pulse-ring-delay absolute inset-0 -m-6 rounded-[2rem] border border-emerald-300/20" />
          <div className="anim-float relative bg-white rounded-2xl px-6 py-4 shadow-2xl shadow-black/35 border border-[#D4AF37]/50">
            {!logoFailed ? (
              <img
                src={logoSrc}
                alt="Logo LAZISNU Toyomarto"
                className="h-14 sm:h-16 w-auto max-w-[220px] object-contain"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <div className="h-14 w-14 flex items-center justify-center text-[#064E3B]">
                <ShieldCheck className="w-10 h-10" />
              </div>
            )}
          </div>
        </div>

        {/* Heading & Greeting */}
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A] mb-2 anim-fade-up stagger-1">
          {variant === 'landing' ? 'Portal Resmi Administrasi' : 'Login Berhasil'}
        </p>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug anim-fade-up stagger-2">
          {variant === 'post-login' && userName
            ? `Selamat Datang, ${userName}`
            : "Manajemen Baiat Amil Syar'i"}
        </h1>
        <p className="text-xs sm:text-sm text-emerald-100/85 mt-1.5 anim-fade-up stagger-3">
          {variant === 'post-login'
            ? "Menyiapkan ruang kerja Baiat Amil Syar'i LAZISNU Toyomarto"
            : 'UPZIS / LAZISNU Ranting Desa Toyomarto'}
        </p>

        {/* Progress Counter & Bar */}
        <div className="mt-8 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 shadow-xl shadow-black/20 anim-fade-up stagger-4">
          <div className="flex items-end justify-between mb-3 gap-3">
            <div className="flex items-center gap-2 text-left min-w-0">
              {progress >= 100 ? (
                <CheckCircle2 className="w-4 h-4 text-[#FDE68A] shrink-0 anim-fade-scale" />
              ) : (
                <span className="w-2.5 h-2.5 rounded-full bg-[#FDE68A] animate-pulse shrink-0" />
              )}
              <span className="text-xs text-emerald-50/95 truncate">{statusText}</span>
            </div>
            <span className="text-2xl sm:text-3xl font-bold tabular-nums text-[#FDE68A] leading-none shrink-0">
              {progress}%
            </span>
          </div>

          <div className="relative h-3 w-full rounded-full bg-black/30 overflow-hidden border border-white/10">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#F5B942] transition-[width] duration-75 ease-out overflow-hidden"
              style={{ width: `${progress}%` }}
            >
              <div className="anim-shimmer absolute inset-0" />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[10px] text-emerald-100/65 tabular-nums">
            <span>1%</span>
            <span>{variant === 'post-login' ? 'Sinkronisasi Data' : 'Inisialisasi Sistem'}</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      {/* Required Footnote */}
      <p className="absolute bottom-5 left-0 right-0 text-center text-[11px] text-emerald-100/60 px-4">
        {FOOTNOTE_TEXT}
      </p>
    </div>
  );
}
