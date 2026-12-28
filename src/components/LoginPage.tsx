import React, { useState } from 'react';
import { signInAnonymously, signOut } from 'firebase/auth';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import {
  BRAND_SEAL_PATH,
  DEFAULT_ADMIN_SALT,
  FOOTNOTE_TEXT,
  getCustomLogoUrl,
  LOGIN_ILLUSTRATION_PATH,
  verifyPassword,
} from '../lib/constants';
import { auth } from '../lib/firebase';
import { fetchAppAccountsFromFirestore } from '../services/dataService';
import { loadLocalUsers } from '../services/localStore';
import type { AuthSession } from '../types/models';

export function LoginPage({
  onLocalLogin,
  onGoogleLogin,
  googleLoading,
}: {
  onLocalLogin: (session: AuthSession) => void;
  onGoogleLogin: () => Promise<void>;
  googleLoading: boolean;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [sealFailed, setSealFailed] = useState(false);
  const logoUrl = getCustomLogoUrl() || BRAND_SEAL_PATH;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const uname = username.trim().toLowerCase();
    if (!uname || !password) {
      setErrorMsg('Silakan masukkan username dan password.');
      return;
    }

    setSubmitting(true);
    try {
      // Try establishing a Firebase Auth session (Anonymous Auth) automatically
      // so username-only operators sync directly to Cloud Firestore without registering an email.
      let anonUid: string | null = null;
      let createdAnon = false;
      if (!auth.currentUser) {
        try {
          const cred = await signInAnonymously(auth);
          anonUid = cred.user.uid;
          createdAnon = true;
        } catch {
          // Anonymous Auth not enabled yet in Firebase Console; fall back cleanly to local users
          anonUid = null;
        }
      } else {
        anonUid = auth.currentUser.uid;
      }

      // Check centralized Firestore app_accounts first when Firebase session is active
      let users = await loadLocalUsers();
      if (anonUid) {
        try {
          const cloudAccounts = await fetchAppAccountsFromFirestore();
          if (cloudAccounts.length > 0) {
            // Merge cloud accounts over local (cloud wins for shared usernames)
            const map = new Map(users.map((u) => [u.username.toLowerCase(), u]));
            cloudAccounts.forEach((cu) => map.set(cu.username.toLowerCase(), cu));
            users = Array.from(map.values());
          }
        } catch {
          // Ignore if Firestore rules block or offline
        }
      }

      const matched = users.find((u) => u.username.toLowerCase() === uname);
      if (!matched || !matched.active) {
        if (createdAnon && auth.currentUser?.isAnonymous) await signOut(auth).catch(() => {});
        setErrorMsg('Username tidak ditemukan atau akun sedang dinonaktifkan.');
        return;
      }
      if (!matched.passwordHash) {
        if (createdAnon && auth.currentUser?.isAnonymous) await signOut(auth).catch(() => {});
        setErrorMsg('Akun ini menggunakan login Google. Silakan gunakan tombol Masuk dengan Google.');
        return;
      }
      const ok = await verifyPassword(password, DEFAULT_ADMIN_SALT, matched.passwordHash);
      if (!ok) {
        if (createdAnon && auth.currentUser?.isAnonymous) await signOut(auth).catch(() => {});
        setErrorMsg('Password tidak sesuai. Periksa kembali kredensial Anda.');
        return;
      }

      onLocalLogin({
        user: {
          ...matched,
          passwordHash: undefined,
        },
        mode: anonUid ? 'firestore' : 'local',
        firebaseUid: anonUid,
      });
    } catch {
      setErrorMsg('Gagal memverifikasi akun. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F6F7F5] grid grid-cols-1 lg:grid-cols-12">
      {/* Kiri: Ilustrasi Modern Full-Bleed Baiat Amil Syar'i */}
      <div className="relative lg:col-span-7 bg-[#064E3B] min-h-[380px] sm:min-h-[440px] lg:min-h-screen flex flex-col justify-between overflow-hidden">
        {!imgFailed ? (
          <img
            src={LOGIN_ILLUSTRATION_PATH}
            alt="Ilustrasi modern penuh Baiat Amil Syar'i zakat fitrah dan zakat mal"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center anim-kenburns"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#064E3B] via-[#0F766E] to-[#022C22]" />
        )}

        {/* Crisp contrast scrim strictly at bottom edge so simplified illustration stays calm & serene */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#022118]/80 via-transparent to-[#022118]/18 pointer-events-none" />

        {/* Header Brand on Illustration */}
        <div className="relative z-10 p-6 sm:p-10 flex flex-wrap items-center gap-4 anim-fade-up stagger-1">
          <div className="rounded-xl overflow-hidden border border-white/70 bg-white/95 shrink-0 flex items-center justify-center px-3.5 py-2 shadow-sm anim-float">
            {!sealFailed ? (
              <img
                src={logoUrl}
                alt="Logo LAZISNU Toyomarto"
                referrerPolicy="no-referrer"
                onError={() => setSealFailed(true)}
                className="h-9 sm:h-11 w-auto max-w-[180px] object-contain"
              />
            ) : (
              <div className="h-9 px-2 flex items-center justify-center text-[#064E3B]">
                <ShieldCheck className="w-6 h-6" />
              </div>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#FDE68A] drop-shadow-sm">
              UPZIS LAZISNU · Desa Toyomarto
            </p>
            <p className="text-sm font-semibold text-white drop-shadow-sm">
              Singosari, Kabupaten Malang
            </p>
          </div>
        </div>

        {/* Bottom Narrative */}
        <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl">
          <div className="h-1 w-12 rounded-full bg-[#F5B942] mb-4 anim-fade-up stagger-2" />
          <h1
            className="text-2xl sm:text-3xl xl:text-[38px] font-bold text-white leading-[1.18] tracking-tight drop-shadow-sm anim-fade-up stagger-3"
            style={{ textWrap: 'balance' }}
          >
            Manajemen Baiat Amil Syar&apos;i LAZISNU Toyomarto
          </h1>
          <p className="mt-3 text-sm sm:text-base text-emerald-50/95 leading-relaxed max-w-xl anim-fade-up stagger-4">
            Sistem terpadu pendataan pengurus masjid, mushola, TPQ, dan yayasan,
            monitoring kehadiran serta pelaksanaan baiat amil zakat fitrah dan zakat mal.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#FDE68A] font-medium anim-fade-up stagger-5">
            <span>10 Wilayah Binaan</span>
            <span aria-hidden="true">·</span>
            <span>Sinkronisasi Otomatis</span>
            <span aria-hidden="true">·</span>
            <span>Database Firestore</span>
          </div>
        </div>
      </div>

      {/* Kanan: Form Login Modern & Responsif */}
      <div className="lg:col-span-5 flex flex-col justify-between bg-white px-6 py-8 sm:px-12 lg:px-14 xl:px-16">
        <div className="hidden lg:flex items-center justify-end text-xs text-stone-500">
          <span>Portal Administrasi Terverifikasi</span>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="mb-8 anim-fade-up stagger-1">
            <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">
              Masuk ke Sistem
            </h2>
            <p className="mt-1.5 text-sm text-stone-600">
              Gunakan akun operator atau masuk dengan akun Google yang terdaftar pada Firebase.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm anim-fade-scale">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 anim-fade-up stagger-2">
            <div>
              <label htmlFor="login-username" className="block text-sm font-medium text-[#14231C] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-[#14231C] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B] transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[#14231C] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-10 pr-11 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-[#14231C] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="p-1.5 absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-sm font-semibold hover:bg-[#043927] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] focus-visible:ring-offset-2 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              {submitting ? 'Memverifikasi...' : 'Masuk dengan Username'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 anim-fade-up stagger-3">
            <div className="flex-1 h-px bg-stone-200" />
            <span className="text-xs text-stone-500">atau sinkronisasi cloud</span>
            <div className="flex-1 h-px bg-stone-200" />
          </div>

          <button
            type="button"
            disabled={googleLoading || submitting}
            onClick={onGoogleLogin}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg bg-white border border-stone-300 text-[#14231C] text-sm font-semibold hover:bg-stone-50 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]/30 disabled:opacity-60 anim-fade-up stagger-4"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {googleLoading ? 'Menghubungkan...' : 'Masuk dengan Google (Firestore Cloud)'}
          </button>

          <p className="mt-6 text-xs text-stone-500 leading-relaxed anim-fade-up stagger-5">
            Gunakan akun operator yang telah didaftarkan oleh Super Admin, atau masuk dengan Google untuk sinkronisasi langsung ke Cloud Firestore.
          </p>
        </div>

        {/* Footnote wajib */}
        <footer className="pt-6 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>{FOOTNOTE_TEXT}</span>
          <span>LAZISNU Desa Toyomarto</span>
        </footer>
      </div>
    </div>
  );
}
