import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { JABATAN_LIST, todayISO } from '../../lib/constants';
import { nextPersonelKodeId } from '../../services/dataService';
import type {
  AuthSession,
  JabatanType,
  Lembaga,
  MembershipRow,
  PersonelComputed,
  StatusAmilSyari,
  Wilayah,
} from '../../types/models';
import {
  downloadImportTemplateExcel,
  exportRowsToExcel,
  parseExcelImportFile,
  type ParsedImportRow,
} from '../../utils/exportUtils';
import { SelfieCaptureModal, SelfiePreviewModal } from '../SelfieCaptureModal';
import { AmilStatusBadge, ConfirmModal, ModalShell } from '../StatusBadge';

export function PengurusView({
  session,
  wilayah,
  lembaga,
  personelList,
  rows,
  onSavePersonel,
  onLinkExisting,
  onRemoveKeanggotaan,
  onRemovePersonel,
  onToggleKehadiran,
  onToggleBaiat,
  onImportExcel,
}: {
  session: AuthSession;
  wilayah: Wilayah[];
  lembaga: Lembaga[];
  personelList: PersonelComputed[];
  rows: MembershipRow[];
  onSavePersonel: (input: {
    id?: string;
    kodeId: string;
    namaLengkap: string;
    gelar: string;
    noHp: string;
    catatan: string;
    lembagaId?: string;
    wilayahId?: string;
    jabatan?: JabatanType;
    keanggotaanId?: string;
  }) => Promise<void>;
  onLinkExisting: (
    personelId: string,
    lembagaId: string,
    wilayahId: string,
    jabatan: JabatanType,
    personelNama: string,
    lembagaNama: string,
  ) => Promise<void>;
  onRemoveKeanggotaan: (keanggotaanId: string, detail: string) => Promise<void>;
  onRemovePersonel: (personelId: string, nama: string) => Promise<void>;
  onToggleKehadiran: (
    personelId: string,
    nama: string,
    hadir: boolean,
    tanggal: string,
    ket: string,
    selfieDataUrl?: string,
  ) => Promise<void>;
  onToggleBaiat: (personelId: string, nama: string, sudahBaiat: boolean, tanggal: string, ket: string) => Promise<void>;
  onImportExcel: (parsed: ParsedImportRow[]) => Promise<void>;
}) {
  const isSuperAdmin = session.user.role === 'SUPER_ADMIN';
  const isOperator = session.user.role === 'OPERATOR_WILAYAH';
  const canEdit = isSuperAdmin || isOperator;
  const fileRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [filterWilayah, setFilterWilayah] = useState('ALL');
  const [filterLembaga, setFilterLembaga] = useState('ALL');
  const [filterJabatan, setFilterJabatan] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<MembershipRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MembershipRow | null>(null);
  const [deleteMode, setDeleteMode] = useState<'keanggotaan' | 'personel'>('keanggotaan');
  const [saving, setSaving] = useState(false);
  const [selfieRow, setSelfieRow] = useState<MembershipRow | null>(null);
  const [previewSelfie, setPreviewSelfie] = useState<{
    nama: string;
    subtitle?: string;
    tanggal?: string;
    selfieDataUrl: string;
  } | null>(null);

  // Add/Edit Personel Form
  const [kodeId, setKodeId] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [gelar, setGelar] = useState('');
  const [noHp, setNoHp] = useState('');
  const [catatan, setCatatan] = useState('');
  const [selectedWilayahId, setSelectedWilayahId] = useState('');
  const [selectedLembagaId, setSelectedLembagaId] = useState('');
  const [jabatan, setJabatan] = useState<JabatanType>('Anggota');

  // Link Existing Personel Form
  const [linkPersonelId, setLinkPersonelId] = useState('');
  const [linkLembagaId, setLinkLembagaId] = useState('');
  const [linkJabatan, setLinkJabatan] = useState<JabatanType>('Anggota');

  const allowedWilayah = useMemo(() => {
    if (isSuperAdmin || session.user.role === 'VIEWER') return wilayah;
    return wilayah.filter((w) => session.user.wilayahIds.includes(w.id));
  }, [wilayah, session, isSuperAdmin]);

  const filteredLembagaOptions = useMemo(() => {
    if (filterWilayah === 'ALL') return lembaga;
    return lembaga.filter((l) => l.wilayahId === filterWilayah);
  }, [lembaga, filterWilayah]);

  const modalLembagaOptions = useMemo(() => {
    if (!selectedWilayahId) return lembaga;
    return lembaga.filter((l) => l.wilayahId === selectedWilayahId);
  }, [lembaga, selectedWilayahId]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filterWilayah !== 'ALL' && r.wilayahId !== filterWilayah) return false;
      if (filterLembaga !== 'ALL' && r.lembagaId !== filterLembaga) return false;
      if (filterJabatan !== 'ALL' && r.jabatan !== filterJabatan) return false;
      if (filterStatus !== 'ALL' && r.status !== (filterStatus as StatusAmilSyari)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${r.namaLengkap} ${r.gelar} ${r.kodeId} ${r.lembagaNama} ${r.wilayahNama}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, filterWilayah, filterLembaga, filterJabatan, filterStatus, search]);

  const openCreate = () => {
    setEditingRow(null);
    setKodeId(nextPersonelKodeId(personelList));
    setNamaLengkap('');
    setGelar('');
    setNoHp('');
    setCatatan('');
    const initWil = allowedWilayah.find((w) => lembaga.some((l) => l.wilayahId === w.id))?.id || allowedWilayah[0]?.id || '';
    setSelectedWilayahId(initWil);
    const firstLemb = lembaga.find((l) => l.wilayahId === initWil)?.id || '';
    setSelectedLembagaId(firstLemb);
    setJabatan('Anggota');
    setModalOpen(true);
  };

  const openEdit = (r: MembershipRow) => {
    setEditingRow(r);
    setKodeId(r.kodeId);
    setNamaLengkap(r.namaLengkap);
    setGelar(r.gelar);
    setNoHp(r.noHp);
    setCatatan(r.catatan);
    setSelectedWilayahId(r.wilayahId);
    setSelectedLembagaId(r.lembagaId);
    setJabatan(r.jabatan);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim() || !selectedLembagaId || !selectedWilayahId) return;
    setSaving(true);
    try {
      await onSavePersonel({
        id: editingRow?.personelId,
        keanggotaanId: editingRow?.keanggotaanId,
        kodeId: kodeId.trim() || nextPersonelKodeId(personelList),
        namaLengkap: namaLengkap.trim(),
        gelar: gelar.trim(),
        noHp: noHp.trim(),
        catatan: catatan.trim(),
        lembagaId: selectedLembagaId,
        wilayahId: selectedWilayahId,
        jabatan,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = personelList.find((x) => x.id === linkPersonelId);
    const l = lembaga.find((x) => x.id === linkLembagaId);
    if (!p || !l) return;
    setSaving(true);
    try {
      await onLinkExisting(p.id, l.id, l.wilayahId, linkJabatan, p.namaLengkap, l.nama);
      setLinkModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseExcelImportFile(file);
      await onImportExcel(parsed);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">Data Pengurus</h2>
          <p className="text-sm text-stone-600 mt-1">
            <span className="tabular-nums font-medium text-[#14231C]">{personelList.length}</span> personel unik ·{' '}
            <span className="tabular-nums font-medium text-[#14231C]">{rows.length}</span> penugasan lembaga. Checklist memperbarui status otomatis; keterangan lengkap diisi di menu <strong>Kehadiran</strong> / <strong>Pelaksanaan Baiat</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadImportTemplateExcel()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Template Excel (.xlsx)
          </button>
          {canEdit && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                Import Excel (.xlsx)
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => exportRowsToExcel(filteredRows)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-stone-300 text-[#064E3B] rounded-lg hover:bg-emerald-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel (.xlsx)
          </button>
          {canEdit && personelList.length > 0 && lembaga.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setLinkPersonelId(personelList[0].id);
                const allowedLem = lembaga.find(
                  (l) => isSuperAdmin || session.user.wilayahIds.includes(l.wilayahId),
                );
                setLinkLembagaId(allowedLem?.id || '');
                setLinkJabatan('Anggota');
                setLinkModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FBF6EA] border border-[#D4AF37]/60 text-[#6F551E] rounded-lg hover:bg-[#F5EBD1] whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              Kaitkan Lembaga
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={openCreate}
              disabled={lembaga.length === 0}
              title={lembaga.length === 0 ? 'Tambahkan minimal 1 lembaga terlebih dahulu' : ''}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#064E3B] text-white rounded-lg hover:bg-[#043927] disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tambah Pengurus
            </button>
          )}
        </div>
      </div>

      {lembaga.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-sm">
          Tambahkan minimal satu lembaga terlebih dahulu di menu <strong>Data Lembaga</strong> sebelum menginput pengurus, atau gunakan <strong>Import Excel</strong> (lembaga akan dibuat otomatis jika belum ada).
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama / ID..."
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
          {filteredLembagaOptions.map((l) => (
            <option key={l.id} value={l.id}>{l.nama}</option>
          ))}
        </select>
        <select
          value={filterJabatan}
          onChange={(e) => setFilterJabatan(e.target.value)}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
        >
          <option value="ALL">Semua Jabatan</option>
          {JABATAN_LIST.map((j) => (
            <option key={j} value={j}>{j}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
        >
          <option value="ALL">Semua Status</option>
          <option value="AMIL SYAR'I">AMIL SYAR&apos;I</option>
          <option value="Menunggu Baiat">Menunggu Baiat</option>
          <option value="Baiat Selesai, Kehadiran Belum Terpenuhi">Baiat Selesai (Belum Hadir)</option>
          <option value="Belum Memenuhi Syarat">Belum Memenuhi Syarat</option>
        </select>
        {(search || filterWilayah !== 'ALL' || filterLembaga !== 'ALL' || filterJabatan !== 'ALL' || filterStatus !== 'ALL') && (
          <div className="sm:col-span-2 lg:col-span-5 flex items-center justify-between text-xs text-stone-500 pt-1">
            <span>Menampilkan <strong className="text-[#14231C]">{filteredRows.length}</strong> dari {rows.length} baris</span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterWilayah('ALL');
                setFilterLembaga('ALL');
                setFilterJabatan('ALL');
                setFilterStatus('ALL');
              }}
              className="text-[#064E3B] font-medium hover:underline"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>

      {/* Main Table with Dual Checklist */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FBFBF9] border-b border-stone-200 text-xs font-semibold text-stone-600">
              <tr>
                <th className="px-4 py-3.5 min-w-[190px]">Pengurus</th>
                <th className="px-4 py-3.5 min-w-[170px]">Wilayah / Lembaga</th>
                <th className="px-4 py-3.5">Jabatan</th>
                <th className="px-4 py-3.5 min-w-[215px]">Checklist Kehadiran</th>
                <th className="px-4 py-3.5 min-w-[215px]">Checklist Baiat</th>
                <th className="px-4 py-3.5 min-w-[180px]">Status Amil Syar&apos;i</th>
                {canEdit && <th className="px-4 py-3.5 text-right w-24">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 6} className="px-4 py-14 text-center">
                    <Users className="w-9 h-9 text-stone-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-stone-700">Belum ada data pengurus sesuai filter</p>
                    <p className="text-xs text-stone-500 mt-1">
                      Tambahkan pengurus baru atau ubah filter pencarian di atas.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => {
                  const isUnlinked = r.keanggotaanId.startsWith('unlinked-');
                  const rowEditable =
                    isSuperAdmin || (isOperator && (isUnlinked || session.user.wilayahIds.includes(r.wilayahId)));
                  return (
                    <tr key={r.keanggotaanId} className="hover:bg-stone-50/70 transition-colors align-top">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#14231C]">
                          {r.namaLengkap}
                          {r.gelar ? <span className="font-normal text-stone-500"> · {r.gelar}</span> : null}
                        </div>
                        <div className="text-[11px] text-stone-500 font-mono mt-0.5">
                          {r.kodeId}
                          {r.noHp ? ` · ${r.noHp}` : ''}
                        </div>
                        {r.totalLembagaDiikuti > 1 && (
                          <div className="text-[11px] text-[#8C6D2E] mt-0.5 font-medium">
                            Terhubung di {r.totalLembagaDiikuti} lembaga (1 identitas)
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-xs font-medium text-[#14231C]">{r.lembagaNama}</div>
                        <div className="text-[11px] text-stone-500 mt-0.5">
                          {r.wilayahKode}. {r.wilayahNama}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs font-medium text-stone-700 whitespace-nowrap">
                        {r.jabatan}
                      </td>

                      {/* Checklist Kehadiran */}
                      <td className="px-4 py-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#064E3B] cursor-pointer min-h-[32px]">
                              <input
                                type="checkbox"
                                disabled={!rowEditable}
                                checked={r.kehadiran.hadir}
                                onChange={() => {
                                  if (r.kehadiran.hadir) return;
                                  void onToggleKehadiran(
                                    r.personelId,
                                    r.namaLengkap,
                                    true,
                                    r.kehadiran.tanggal || todayISO(),
                                    r.kehadiran.keterangan,
                                  );
                                }}
                                className="w-4 h-4 accent-[#064E3B] rounded"
                              />
                              Hadir
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer min-h-[32px]">
                              <input
                                type="checkbox"
                                disabled={!rowEditable}
                                checked={!r.kehadiran.hadir}
                                onChange={() => {
                                  if (!r.kehadiran.hadir) return;
                                  void onToggleKehadiran(
                                    r.personelId,
                                    r.namaLengkap,
                                    false,
                                    '',
                                    r.kehadiran.keterangan,
                                  );
                                }}
                                className="w-4 h-4 accent-stone-500 rounded"
                              />
                              Belum
                            </label>
                          </div>
                          {rowEditable && (
                            <input
                              type="date"
                              value={r.kehadiran.tanggal || ''}
                              onChange={(e) =>
                                onToggleKehadiran(
                                  r.personelId,
                                  r.namaLengkap,
                                  r.kehadiran.hadir,
                                  e.target.value,
                                  r.kehadiran.keterangan,
                                )
                              }
                              className="w-full px-2 py-1 text-[11px] border border-stone-200 rounded bg-white text-stone-700"
                            />
                          )}
                          <div className="flex items-center gap-2 flex-wrap">
                            {r.kehadiran.selfieDataUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewSelfie({
                                    nama: r.namaLengkap,
                                    subtitle: `${r.lembagaNama} (${r.jabatan})`,
                                    tanggal: r.kehadiran.tanggal,
                                    selfieDataUrl: r.kehadiran.selfieDataUrl!,
                                  })
                                }
                                title="Lihat foto selfie presensi"
                                className="w-7 h-9 rounded overflow-hidden border border-emerald-200 shrink-0 bg-stone-100 hover:ring-2 hover:ring-[#064E3B]/40"
                              >
                                <img
                                  src={r.kehadiran.selfieDataUrl}
                                  alt={`Selfie ${r.namaLengkap}`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            )}
                            {rowEditable && (
                              <button
                                type="button"
                                onClick={() => setSelfieRow(r)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-emerald-200 text-[#064E3B] bg-emerald-50/70 hover:bg-emerald-100"
                              >
                                <Camera className="w-3 h-3" />
                                {r.kehadiran.selfieDataUrl ? 'Ubah' : 'Selfie'}
                              </button>
                            )}
                          </div>
                          {r.kehadiran.keterangan && (
                            <p className="text-[11px] text-stone-500 truncate max-w-[190px]">
                              {r.kehadiran.keterangan}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Checklist Baiat */}
                      <td className="px-4 py-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D2E] cursor-pointer min-h-[32px]">
                              <input
                                type="checkbox"
                                disabled={!rowEditable}
                                checked={r.baiat.sudahBaiat}
                                onChange={() => {
                                  if (r.baiat.sudahBaiat) return;
                                  void onToggleBaiat(
                                    r.personelId,
                                    r.namaLengkap,
                                    true,
                                    r.baiat.tanggal || todayISO(),
                                    r.baiat.keterangan,
                                  );
                                }}
                                className="w-4 h-4 accent-[#B8934A] rounded"
                              />
                              Sudah
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer min-h-[32px]">
                              <input
                                type="checkbox"
                                disabled={!rowEditable}
                                checked={!r.baiat.sudahBaiat}
                                onChange={() => {
                                  if (!r.baiat.sudahBaiat) return;
                                  void onToggleBaiat(
                                    r.personelId,
                                    r.namaLengkap,
                                    false,
                                    '',
                                    r.baiat.keterangan,
                                  );
                                }}
                                className="w-4 h-4 accent-stone-500 rounded"
                              />
                              Belum
                            </label>
                          </div>
                          {rowEditable && (
                            <input
                              type="date"
                              value={r.baiat.tanggal || ''}
                              onChange={(e) =>
                                onToggleBaiat(
                                  r.personelId,
                                  r.namaLengkap,
                                  r.baiat.sudahBaiat,
                                  e.target.value,
                                  r.baiat.keterangan,
                                )
                              }
                              className="w-full px-2 py-1 text-[11px] border border-stone-200 rounded bg-white text-stone-700"
                            />
                          )}
                          {r.baiat.keterangan && (
                            <p className="text-[11px] text-stone-500 truncate max-w-[190px]">
                              {r.baiat.keterangan}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <AmilStatusBadge status={r.status} compact />
                      </td>

                      {canEdit && (
                        <td className="px-4 py-3">
                          {rowEditable && (
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(r)}
                                title="Edit pengurus & jabatan"
                                className="p-2 rounded-lg text-stone-600 hover:bg-emerald-50 hover:text-[#064E3B]"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {isSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteTarget(r);
                                    setDeleteMode(r.totalLembagaDiikuti > 1 ? 'keanggotaan' : 'personel');
                                  }}
                                  title="Hapus"
                                  className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Personel Modal */}
      <ModalShell
        open={modalOpen}
        title={editingRow ? 'Edit Data Pengurus' : 'Tambah Data Pengurus'}
        subtitle="Nama yang diedit tidak akan menghapus riwayat kehadiran maupun baiat."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">ID Pengurus *</label>
              <input
                type="text"
                required
                value={kodeId}
                onChange={(e) => setKodeId(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700 mb-1">Nama Lengkap *</label>
              <input
                type="text"
                required
                maxLength={160}
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                placeholder="Masukkan nama lengkap pengurus"
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Gelar / Panggilan (Opsional)</label>
              <input
                type="text"
                maxLength={80}
                value={gelar}
                onChange={(e) => setGelar(e.target.value)}
                placeholder="Mis: H., Ust., Gus"
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Nomor HP (Opsional)</label>
              <input
                type="text"
                maxLength={40}
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3 py-2 text-sm font-mono border border-stone-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Wilayah *</label>
              <select
                required
                value={selectedWilayahId}
                onChange={(e) => {
                  const wid = e.target.value;
                  setSelectedWilayahId(wid);
                  const match = lembaga.find((l) => l.wilayahId === wid);
                  setSelectedLembagaId(match?.id || '');
                }}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
              >
                <option value="">-- Pilih --</option>
                {(isSuperAdmin ? wilayah : allowedWilayah).map((w) => (
                  <option key={w.id} value={w.id}>{w.kode}. {w.nama}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Lembaga *</label>
              <select
                required
                value={selectedLembagaId}
                onChange={(e) => {
                  setSelectedLembagaId(e.target.value);
                  const found = lembaga.find((l) => l.id === e.target.value);
                  if (found) setSelectedWilayahId(found.wilayahId);
                }}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
              >
                <option value="">-- Pilih --</option>
                {modalLembagaOptions.map((l) => (
                  <option key={l.id} value={l.id}>{l.nama}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Jabatan *</label>
              <select
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value as JabatanType)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
              >
                {JABATAN_LIST.map((j) => (
                  <option key={j} value={j}>{j}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Catatan (Opsional)</label>
            <textarea
              rows={2}
              maxLength={500}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
            />
          </div>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#043927]"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengurus'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Link Existing Personel Modal */}
      <ModalShell
        open={linkModalOpen}
        title="Kaitkan Personel ke Lembaga Lain"
        subtitle="Satu orang yang menjabat di beberapa lembaga tetap dihitung sebagai 1 identitas unik."
        maxWidth="max-w-md"
        onClose={() => setLinkModalOpen(false)}
      >
        <form onSubmit={handleLinkSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Pilih Personel</label>
            <select
              required
              value={linkPersonelId}
              onChange={(e) => setLinkPersonelId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
            >
              {personelList.map((p) => (
                <option key={p.id} value={p.id}>{p.kodeId} - {p.namaLengkap}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Lembaga Tujuan</label>
            <select
              required
              value={linkLembagaId}
              onChange={(e) => setLinkLembagaId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
            >
              {lembaga
                .filter((l) => isSuperAdmin || session.user.wilayahIds.includes(l.wilayahId))
                .map((l) => (
                  <option key={l.id} value={l.id}>{l.nama}</option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Jabatan di Lembaga Tujuan</label>
            <select
              value={linkJabatan}
              onChange={(e) => setLinkJabatan(e.target.value as JabatanType)}
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
            >
              {JABATAN_LIST.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </div>
          <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setLinkModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#043927]"
            >
              {saving ? 'Mengaitkan...' : 'Kaitkan'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteMode === 'keanggotaan' ? 'Lepas Penugasan Lembaga' : 'Hapus Data Pengurus'}
        message={
          deleteTarget
            ? deleteMode === 'keanggotaan'
              ? `Lepas "${deleteTarget.namaLengkap}" dari lembaga "${deleteTarget.lembagaNama}"? Identitas dan status Amil Syar'i orang ini tetap tersimpan pada lembaga lain.`
              : `Hapus data pengurus "${deleteTarget.namaLengkap}" beserta seluruh riwayat kehadiran dan baiatnya?`
            : ''
        }
        confirmLabel={deleteMode === 'keanggotaan' ? 'Lepas dari Lembaga' : 'Hapus Permanen'}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          if (deleteMode === 'keanggotaan') {
            await onRemoveKeanggotaan(
              deleteTarget.keanggotaanId,
              `Melepas ${deleteTarget.namaLengkap} dari ${deleteTarget.lembagaNama}`,
            );
          } else {
            await onRemovePersonel(deleteTarget.personelId, deleteTarget.namaLengkap);
          }
          setDeleteTarget(null);
        }}
      />

      <SelfieCaptureModal
        open={Boolean(selfieRow)}
        personelNama={selfieRow?.namaLengkap || ''}
        subtitle={
          selfieRow ? `${selfieRow.lembagaNama} (${selfieRow.jabatan}) · Rasio 3×4 tajam (min. ~100 KB)` : undefined
        }
        initialDate={selfieRow?.kehadiran.tanggal || todayISO()}
        initialSelfie={selfieRow?.kehadiran.selfieDataUrl}
        onClose={() => setSelfieRow(null)}
        onSave={async ({ tanggal, selfieDataUrl }) => {
          if (!selfieRow) return;
          await onToggleKehadiran(
            selfieRow.personelId,
            selfieRow.namaLengkap,
            selfieDataUrl ? true : selfieRow.kehadiran.hadir,
            tanggal,
            selfieRow.kehadiran.keterangan,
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
