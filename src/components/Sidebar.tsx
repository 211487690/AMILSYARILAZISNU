import React, { useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  FileBarChart2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  MapPin,
  Settings,
  ShieldCheck,
  Users,
  UserCheck,
  X,
} from 'lucide-react';
import { BRAND_SEAL_PATH, FOOTNOTE_TEXT, getCustomLogoUrl, getRoleLabel } from '../lib/constants';
import type { ActiveMenuKey, AuthSession } from '../types/models';

const MENU_ITEMS: Array<{
  key: ActiveMenuKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'wilayah', label: 'Data Wilayah', icon: MapPin },
  { key: 'lembaga', label: 'Data Lembaga', icon: Building2 },
  { key: 'pengurus', label: 'Data Pengurus', icon: Users },
  { key: 'kehadiran', label: 'Kehadiran', icon: UserCheck },
  { key: 'baiat', label: 'Pelaksanaan Baiat', icon: ClipboardCheck },
  { key: 'amil', label: "Data Amil Syar'i", icon: ShieldCheck },
  { key: 'rekapitulasi', label: 'Rekapitulasi', icon: FileSpreadsheet },
  { key: 'laporan', label: 'Laporan', icon: FileBarChart2 },
  { key: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export function Sidebar({
  activeMenu,
  onSelectMenu,
  session,
  onLogout,
  mobileOpen,
  onCloseMobile,
  logoVersion = 0,
}: {
  activeMenu: ActiveMenuKey;
  onSelectMenu: (menu: ActiveMenuKey) => void;
  session: AuthSession;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  logoVersion?: number;
}) {
  const [sealFailed, setSealFailed] = useState(false);
  const logoSrc = logoVersion >= 0 ? (getCustomLogoUrl() || BRAND_SEAL_PATH) : BRAND_SEAL_PATH;

  const navContent = (
    <div className="flex flex-col h-full bg-[#064E3B] text-white select-none">
      {/* Brand Lockup */}
      <div className="px-4 py-4 border-b border-white/10">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-xl px-3 py-2 flex items-center justify-center shadow-sm border border-[#D4AF37]/40 mb-2.5">
              {!sealFailed ? (
                <img
                  src={logoSrc}
                  alt="LAZISNU Toyomarto"
                  referrerPolicy="no-referrer"
                  onError={() => setSealFailed(true)}
                  className="h-10 w-auto max-w-full object-contain"
                />
              ) : (
                <div className="h-10 flex items-center justify-center text-[#064E3B]">
                  <ShieldCheck className="w-6 h-6" />
                </div>
              )}
            </div>
            <p className="text-sm font-bold tracking-tight truncate text-white text-center">
              Baiat Amil Syar&apos;i
            </p>
            <p className="text-[11px] text-[#E7CF8C] truncate text-center">
              LAZISNU Toyomarto
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-emerald-100 hover:bg-white/10 shrink-0"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeMenu === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelectMenu(item.key);
                onCloseMobile();
              }}
              className={`group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-all duration-200 whitespace-nowrap ${
                active
                  ? 'bg-[#D4AF37]/20 text-white font-semibold border border-[#D4AF37]/40 translate-x-0.5 shadow-sm'
                  : 'text-emerald-100/85 hover:bg-white/10 hover:text-white hover:translate-x-1 font-medium border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                  active ? 'text-[#D4AF37]' : 'text-emerald-200/80'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Account Summary & Logout */}
      <div className="p-4 border-t border-white/10 bg-[#043927]/60">
        <div className="mb-3">
          <p className="text-xs font-semibold text-white truncate">
            {session.user.namaLengkap}
          </p>
          <p className="text-[11px] text-[#E7CF8C] mt-0.5 truncate">
            {getRoleLabel(session.user.role)}
            <span className="mx-1.5 opacity-60">·</span>
            {session.mode === 'firestore' ? 'Firestore Cloud' : 'Penyimpanan Lokal'}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-emerald-50 bg-white/10 hover:bg-white/15 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar dari Sistem
        </button>
        <p className="mt-3 text-[10px] text-emerald-200/70 text-center">
          {FOOTNOTE_TEXT}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 h-full no-print">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
