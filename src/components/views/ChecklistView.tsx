import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Check, ClipboardCheck, Search, ShieldCheck, UserCheck, X } from 'lucide-react';
import { formatTanggalIndo, todayISO } from '../../lib/constants';
import type {
  AuthSession,
  Lembaga,
  PersonelComputed,
  Wilayah,
} from '../../types/models';
import { SelfieCaptureModal, SelfiePreviewModal } from '../SelfieCaptureModal';
import { AmilStatusBadge } from '../StatusBadge';

export function ChecklistView({
  mode,
  session,
  wilayah,
  lembaga,
  personelList,
  onSaveKehadiran,
  onSaveBaiat,
}: {
  mode: 'kehadiran' | 'baiat' | 'amil';
  session: AuthSession;
  wilayah: Wilayah[];
  lembaga: Lembaga[];
  personelList: PersonelComputed[];
  onSaveKehadiran: (
    personelId: string,
    nama: string,
    hadir: boolean,
    tanggal: string,
    ket: string,
    selfieDataUrl?: string,
  ) => Promise<void>;
  onSaveBaiat: (personelId: string, nama: string, sudahBaiat: boolean, tanggal: string, ket: string) => Promise<void>;
}) {
  const isSuperAdmin = session.user.role === 'SUPER_ADMIN';
  const isOperator = session.user.role === 'OPERATOR_WILAYAH';

  const [search, setSearch] = useState('');
  const [filterWilayah, setFilterWilayah] = useState('ALL');
  const [filterLembaga, setFilterLembaga] = useState('ALL');
  const [tab, setTab] = useState<'ALL' | 'DONE' | 'PENDING'>('ALL');
  const [editingKet, setEditingKet] = useState<Record<string, string>>({});
  const [selfieTarget, setSelfieTarget] = useState<PersonelComputed | null>(null);
  const [previewSelfie, setPreviewSelfie] = useState<{
    nama: string;
    subtitle?: string;
    tanggal?: string;
    selfieDataUrl: string;
  } | null>(null);

  useEffect(() => {
    setEditingKet({});
    setTab('ALL');
    setSelfieTarget(null);
  }, [mode]);

  const canEditPersonel = (p: PersonelComputed) => {
    if (isSuperAdmin) return true;
    if (!isOperator) return false;
    return p.memberships.some((m) => session.user.wilayahIds.includes(m.wilayahId));
  };

  const baseFiltered = useMemo(() => {
    return personelList.filter((p) => {
      if (filterWilayah !== 'ALL' && !p.memberships.some((m) => m.wilayahId === filterWilayah)) {
        return false;
      }
      if (filterLembaga !== 'ALL' && !p.memberships.some((m) => m.lembagaId === filterLembaga)) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.namaLengkap} ${p.gelar} ${p.kodeId} ${p.memberships.map((m) => `${m.lembagaNama} ${m.wilayahNama}`).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [personelList, filterWilayah, filterLembaga, search]);

  const filtered = useMemo(() => {
    return baseFiltered.filter((p) => {
      if (mode === 'amil' && p.status !== "AMIL SYAR'I") return false;
      if (mode === 'kehadiran') {
        if (tab === 'DONE' && !p.kehadiran.hadir) return false;
        if (tab === 'PENDING' && p.kehadiran.hadir) return false;
      }
      if (mode === 'baiat') {
        if (tab === 'DONE' && !p.baiat.sudahBaiat) return false;
        if (tab === 'PENDING' && p.baiat.sudahBaiat) return false;
      }
      return true;
    });
  }, [baseFiltered, mode, tab]);

  const counts = useMemo(() => {
    if (mode === 'kehadiran') {
      const done = baseFiltered.filter((p) => p.kehadiran.hadir).length;
      return { all: baseFiltered.length, done, pending: baseFiltered.length - done };
    }
    if (mode === 'baiat') {
      const done = baseFiltered.filter((p) => p.baiat.sudahBaiat).length;
      return { all: baseFiltered.length, done, pending: baseFiltered.length - done };
    }
    const amil = baseFiltered.filter((p) => p.status === "AMIL SYAR'I").length;
    return { all: amil, done: amil, pending: baseFiltered.length - amil };
  }, [baseFiltered, mode]);

  const title =
    mode === 'kehadiran'
      ? 'Checklist Kehadiran Pengurus'
      : mode === 'baiat'
        ? 'Pelaksanaan Baiat Amil Syar\'i'
        : "Data Amil Syar'i Terverifikasi";

  const subtitle =
    mode === 'kehadiran'
      ? 'Tandai status hadir/belum hadir per pengurus beserta tanggal, keterangan, dan foto presensi selfie 3×4.'
      : mode === 'baiat'
        ? 'Tandai pelaksanaan baiat per individu pengurus. Status Amil Syar\'i otomatis aktif bila sudah hadir dan sudah baiat.'
        : "Daftar seluruh pengurus yang telah memenuhi kedua syarat (Hadir = Ya dan Baiat = Ya).";

  const HeaderIcon = mode === 'kehadiran' ? UserCheck : mode === 'baiat' ? ClipboardCheck : ShieldCheck;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">{title}</h2>
          <p className="text-sm text-stone-600 mt-1">{subtitle}</p>
        </div>

        {mode !== 'amil' && (
          <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setTab('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'ALL' ? 'bg-white text-[#14231C] shadow-sm' : 'text-stone-600 hover:text-[#14231C]'
              }`}
            >
              Semua ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setTab('DONE')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'DONE' ? 'bg-[#064E3B] text-white shadow-sm' : 'text-stone-600 hover:text-[#14231C]'
              }`}
            >
              {mode === 'kehadiran' ? 'Hadir' : 'Sudah Baiat'} ({counts.done})
            </button>
            <button
              type="button"
              onClick={() => setTab('PENDING')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === 'PENDING' ? 'bg-amber-700 text-white shadow-sm' : 'text-stone-600 hover:text-[#14231C]'
              }`}
            >
              {mode === 'kehadiran' ? 'Belum Hadir' : 'Belum Baiat'} ({counts.pending})
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pengurus / lembaga..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
          />
        </div>
        <select
          value={filterWilayah}
          onChange={(e) => {
            setFilterWilayah(e.target.value);
            setFilterLembaga('ALL');
          }}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
        >
          <option value="ALL">Semua Wilayah</option>
          {wilayah.map((w) => (
            <option key={w.id} value={w.id}>{w.kode}. {w.nama}</option>
          ))}
        </select>
        <select
          value={filterLembaga}
          onChange={(e) => setFilterLembaga(e.target.value)}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
        >
          <option value="ALL">Semua Lembaga</option>
          {(filterWilayah === 'ALL' ? lembaga : lembaga.filter((l) => l.wilayahId === filterWilayah)).map((l) => (
            <option key={l.id} value={l.id}>{l.nama}</option>
          ))}
        </select>
        {(search || filterWilayah !== 'ALL' || filterLembaga !== 'ALL') && (
          <div className="md:col-span-3 flex items-center justify-between text-xs text-stone-500 pt-1">
            <span>Menampilkan <strong className="text-[#14231C]">{filtered.length}</strong> pengurus</span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterWilayah('ALL');
                setFilterLembaga('ALL');
              }}
              className="text-[#064E3B] font-medium hover:underline"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>

      {/* List */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <HeaderIcon className="w-9 h-9 text-stone-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-stone-700">
              {mode === 'amil'
                ? "Belum ada pengurus berstatus AMIL SYAR'I"
                : 'Belum ada data pengurus yang sesuai filter'}
            </p>
            <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
              {mode === 'amil'
                ? 'Pengurus akan otomatis muncul di halaman ini setelah checklist Kehadiran dan Baiat keduanya aktif.'
                : 'Tambahkan pengurus melalui menu Data Pengurus.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filtered.map((p) => {
              const editable = canEditPersonel(p);
              const isHadir = p.kehadiran.hadir;
              const isBaiat = p.baiat.sudahBaiat;
              const ketDraft =
                editingKet[p.id] !== undefined
                  ? editingKet[p.id]
                  : mode === 'kehadiran'
                    ? p.kehadiran.keterangan
                    : p.baiat.keterangan;

              return (
                <div
                  key={p.id}
                  className="p-4 sm:p-5 hover:bg-stone-50/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Info Personel */}
                  <div className="min-w-0 flex-1 flex items-start gap-3">
                    {(mode === 'kehadiran' || mode === 'amil') && p.kehadiran.selfieDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewSelfie({
                            nama: p.namaLengkap,
                            subtitle: p.memberships[0]
                              ? `${p.memberships[0].lembagaNama} (${p.memberships[0].jabatan})`
                              : undefined,
                            tanggal: p.kehadiran.tanggal,
                            selfieDataUrl: p.kehadiran.selfieDataUrl!,
                          })
                        }
                        title="Lihat foto selfie presensi"
                        className="w-10 h-[53px] rounded-md overflow-hidden border border-emerald-200 shadow-sm shrink-0 bg-stone-100 hover:ring-2 hover:ring-[#064E3B]/40 transition-all"
                      >
                        <img
                          src={p.kehadiran.selfieDataUrl}
                          alt={`Selfie ${p.namaLengkap}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs text-stone-500">{p.kodeId}</span>
                        <span className="text-base font-semibold text-[#14231C]">
                          {p.namaLengkap}
                          {p.gelar ? <span className="font-normal text-stone-500"> · {p.gelar}</span> : null}
                        </span>
                        <AmilStatusBadge status={p.status} compact />
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600">
                        {p.memberships.map((m) => (
                          <span key={m.keanggotaanId}>
                            {m.lembagaNama} ({m.jabatan}) · {m.wilayahKode}. {m.wilayahNama}
                          </span>
                        ))}
                      </div>
                      {mode === 'amil' && (
                        <div className="mt-2 text-xs text-stone-500 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                          <span>Tgl Hadir: <strong className="text-[#14231C]">{formatTanggalIndo(p.kehadiran.tanggal)}</strong></span>
                          <span>Tgl Baiat: <strong className="text-[#14231C]">{formatTanggalIndo(p.baiat.tanggal)}</strong></span>
                          {p.noHp && <span>HP: <strong className="font-mono text-[#14231C]">{p.noHp}</strong></span>}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Controls (Comfortable touch targets for mobile) */}
                  {mode !== 'amil' && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!editable}
                          onClick={() => {
                            if (mode === 'kehadiran') {
                              if (isHadir) return;
                              void onSaveKehadiran(p.id, p.namaLengkap, true, p.kehadiran.tanggal || todayISO(), ketDraft);
                            } else {
                              if (isBaiat) return;
                              void onSaveBaiat(p.id, p.namaLengkap, true, p.baiat.tanggal || todayISO(), ketDraft);
                            }
                          }}
                          className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap disabled:opacity-50 ${
                            (mode === 'kehadiran' ? isHadir : isBaiat)
                              ? mode === 'kehadiran'
                                ? 'bg-[#064E3B] text-white border-[#043927]'
                                : 'bg-[#B8934A] text-white border-[#9B7A37]'
                              : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {mode === 'kehadiran' ? 'Hadir' : 'Sudah Baiat'}
                        </button>
                        <button
                          type="button"
                          disabled={!editable}
                          onClick={() => {
                            if (mode === 'kehadiran') {
                              if (!isHadir) return;
                              void onSaveKehadiran(p.id, p.namaLengkap, false, '', ketDraft);
                            } else {
                              if (!isBaiat) return;
                              void onSaveBaiat(p.id, p.namaLengkap, false, '', ketDraft);
                            }
                          }}
                          className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap disabled:opacity-50 ${
                            !(mode === 'kehadiran' ? isHadir : isBaiat)
                              ? 'bg-stone-800 text-white border-stone-900'
                              : 'bg-white text-stone-600 border-stone-300 hover:bg-stone-50'
                          }`}
                        >
                          <X className="w-3.5 h-3.5" />
                          {mode === 'kehadiran' ? 'Belum Hadir' : 'Belum Baiat'}
                        </button>
                        {mode === 'kehadiran' && (
                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => setSelfieTarget(p)}
                            title={p.kehadiran.selfieDataUrl ? 'Ubah foto selfie presensi' : 'Ambil foto selfie presensi 3×4'}
                            className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap disabled:opacity-50 ${
                              p.kehadiran.selfieDataUrl
                                ? 'bg-emerald-50 text-[#064E3B] border-emerald-300 hover:bg-emerald-100'
                                : 'bg-white text-[#064E3B] border-[#064E3B]/40 hover:bg-emerald-50'
                            }`}
                          >
                            <Camera className="w-3.5 h-3.5" />
                            {p.kehadiran.selfieDataUrl ? 'Ubah Selfie' : 'Selfie'}
                          </button>
                        )}
                      </div>

                      <input
                        type="date"
                        disabled={!editable}
                        value={mode === 'kehadiran' ? p.kehadiran.tanggal || '' : p.baiat.tanggal || ''}
                        onChange={(e) => {
                          if (mode === 'kehadiran') {
                            onSaveKehadiran(p.id, p.namaLengkap, p.kehadiran.hadir, e.target.value, ketDraft);
                          } else {
                            onSaveBaiat(p.id, p.namaLengkap, p.baiat.sudahBaiat, e.target.value, ketDraft);
                          }
                        }}
                        className="min-h-[40px] px-2.5 py-1.5 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 disabled:opacity-50"
                      />

                      <input
                        type="text"
                        disabled={!editable}
                        placeholder="Keterangan..."
                        value={ketDraft}
                        onChange={(e) => setEditingKet((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        onBlur={() => {
                          const orig = mode === 'kehadiran' ? p.kehadiran.keterangan : p.baiat.keterangan;
                          if (ketDraft === orig) return;
                          if (mode === 'kehadiran') {
                            onSaveKehadiran(p.id, p.namaLengkap, p.kehadiran.hadir, p.kehadiran.tanggal, ketDraft);
                          } else {
                            onSaveBaiat(p.id, p.namaLengkap, p.baiat.sudahBaiat, p.baiat.tanggal, ketDraft);
                          }
                        }}
                        className="min-h-[40px] w-full sm:w-44 px-3 py-1.5 text-xs border border-stone-300 rounded-lg bg-white placeholder:text-stone-400 disabled:opacity-50"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <SelfieCaptureModal
        open={Boolean(selfieTarget)}
        personelNama={selfieTarget?.namaLengkap || ''}
        subtitle={
          selfieTarget?.memberships[0]
            ? `${selfieTarget.memberships[0].lembagaNama} (${selfieTarget.memberships[0].jabatan}) · Rasio 3×4 tajam (min. ~100 KB)`
            : undefined
        }
        initialDate={selfieTarget?.kehadiran.tanggal || todayISO()}
        initialSelfie={selfieTarget?.kehadiran.selfieDataUrl}
        onClose={() => setSelfieTarget(null)}
        onSave={async ({ tanggal, selfieDataUrl }) => {
          if (!selfieTarget) return;
          const ketDraft =
            editingKet[selfieTarget.id] !== undefined
              ? editingKet[selfieTarget.id]
              : selfieTarget.kehadiran.keterangan;
          await onSaveKehadiran(
            selfieTarget.id,
            selfieTarget.namaLengkap,
            selfieDataUrl ? true : selfieTarget.kehadiran.hadir,
            tanggal,
            ketDraft,
            selfieDataUrl,
          );
        }}
      />

      <SelfiePreviewModal
        target={previewSelfie}
        onClose={() => setPreviewSelfie(null)}
      />
    </div>
  );
}
