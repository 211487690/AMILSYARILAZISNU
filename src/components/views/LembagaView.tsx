import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { JABATAN_LIST, LEMBAGA_KATEGORI_LIST } from '../../lib/constants';
import { nextPersonelKodeId } from '../../services/dataService';
import type {
  AuthSession,
  JabatanType,
  KeanggotaanLembaga,
  Lembaga,
  LembagaKategori,
  PersonelComputed,
  Wilayah,
} from '../../types/models';
import { ConfirmModal, ModalShell } from '../StatusBadge';

const CORE_ROLES: JabatanType[] = ['Ketua', 'Sekretaris', 'Bendahara'];

type KelengkapanFilter = 'ALL' | 'LENGKAP' | 'PERLU' | 'KOSONG';

function normalizeRole(role?: string): string {
  return (role || '').trim().toLowerCase();
}

export function LembagaView({
  session,
  wilayah,
  lembaga,
  keanggotaan,
  personelList,
  onSave,
  onDelete,
  onUpdateKeanggotaan,
  onSavePersonel,
  onLinkExisting,
  onRemoveKeanggotaan,
}: {
  session: AuthSession;
  wilayah: Wilayah[];
  lembaga: Lembaga[];
  keanggotaan: KeanggotaanLembaga[];
  personelList: PersonelComputed[];
  onSave: (input: {
    id?: string;
    nama: string;
    wilayahId: string;
    kategori: LembagaKategori;
    alamat: string;
    catatan: string;
  }) => Promise<void>;
  onDelete: (id: string, nama: string) => Promise<void>;
  onUpdateKeanggotaan: (
    keanggotaanId: string,
    lembagaId: string,
    wilayahId: string,
    jabatan: JabatanType,
    personelNama: string,
  ) => Promise<void>;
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
}) {
  const isSuperAdmin = session.user.role === 'SUPER_ADMIN';
  const isOperator = session.user.role === 'OPERATOR_WILAYAH';
  const canEditWilayah = (wilId: string) =>
    isSuperAdmin || (isOperator && session.user.wilayahIds.includes(wilId));

  const allowedWilayah = useMemo(() => {
    if (isSuperAdmin || session.user.role === 'VIEWER') return wilayah;
    return wilayah.filter((w) => session.user.wilayahIds.includes(w.id));
  }, [wilayah, session, isSuperAdmin]);

  const [search, setSearch] = useState('');
  const [filterWilayah, setFilterWilayah] = useState('ALL');
  const [filterKategori, setFilterKategori] = useState('ALL');
  const [filterKelengkapan, setFilterKelengkapan] = useState<KelengkapanFilter>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [moveModal, setMoveModal] = useState<Lembaga | null>(null);
  const [moveWilayahId, setMoveWilayahId] = useState('');
  const [editing, setEditing] = useState<Lembaga | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lembaga | null>(null);
  const [saving, setSaving] = useState(false);

  // Manage pengurus modal (directly fix Kelengkapan Data from Data Lembaga)
  const [manageLembagaId, setManageLembagaId] = useState<string | null>(null);
  const [manageTab, setManageTab] = useState<'new' | 'existing'>('new');
  const [newNama, setNewNama] = useState('');
  const [newGelar, setNewGelar] = useState('');
  const [newNoHp, setNewNoHp] = useState('');
  const [newJabatan, setNewJabatan] = useState<JabatanType>('Ketua');
  const [linkPersonelId, setLinkPersonelId] = useState('');
  const [linkSearch, setLinkSearch] = useState('');
  const [linkJabatan, setLinkJabatan] = useState<JabatanType>('Ketua');
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [detachTarget, setDetachTarget] = useState<{
    keanggotaanId: string;
    personelNama: string;
    lembagaNama: string;
    jabatan: string;
  } | null>(null);

  const [nama, setNama] = useState('');
  const [wilayahId, setWilayahId] = useState('');
  const [kategori, setKategori] = useState<LembagaKategori>('Masjid');
  const [alamat, setAlamat] = useState('');
  const [catatan, setCatatan] = useState('');

  const personelMap = useMemo(() => {
    const m = new Map<string, PersonelComputed>();
    personelList.forEach((p) => m.set(p.id, p));
    return m;
  }, [personelList]);

  const wilayahMap = useMemo(() => {
    const m = new Map<string, Wilayah>();
    wilayah.forEach((w) => m.set(w.id, w));
    return m;
  }, [wilayah]);

  // Compute valid members & core role completeness per lembaga (filters out orphaned links)
  const lembagaStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        members: Array<KeanggotaanLembaga & { personel: PersonelComputed }>;
        ketuaNames: string;
        sekretarisNames: string;
        bendaharaNames: string;
        anggotaCount: number;
        missingRoles: JabatanType[];
        status: 'LENGKAP' | 'PERLU' | 'KOSONG';
      }
    >();

    lembaga.forEach((l) => {
      const members: Array<KeanggotaanLembaga & { personel: PersonelComputed }> = [];
      keanggotaan.forEach((k) => {
        if (k.lembagaId !== l.id) return;
        const p = personelMap.get(k.personelId);
        if (!p) return; // ignore orphaned keanggotaan whose personel no longer exists
        members.push({ ...k, personel: p });
      });

      const byRole = (role: JabatanType) =>
        members.filter((m) => normalizeRole(m.jabatan) === normalizeRole(role));

      const roleNames = (role: JabatanType) =>
        byRole(role)
          .map((m) => m.personel.namaLengkap)
          .filter(Boolean)
          .join(', ');

      const ketuaNames = roleNames('Ketua');
      const sekretarisNames = roleNames('Sekretaris');
      const bendaharaNames = roleNames('Bendahara');
      const anggotaCount = byRole('Anggota').length;

      const missingRoles: JabatanType[] = CORE_ROLES.filter((r) => byRole(r).length === 0);
      const status: 'LENGKAP' | 'PERLU' | 'KOSONG' =
        members.length === 0 ? 'KOSONG' : missingRoles.length === 0 ? 'LENGKAP' : 'PERLU';

      map.set(l.id, {
        members,
        ketuaNames,
        sekretarisNames,
        bendaharaNames,
        anggotaCount,
        missingRoles,
        status,
      });
    });

    return map;
  }, [lembaga, keanggotaan, personelMap]);

  const filteredLembaga = useMemo(() => {
    return lembaga.filter((l) => {
      if (filterWilayah !== 'ALL' && l.wilayahId !== filterWilayah) return false;
      if (filterKategori !== 'ALL' && l.kategori !== filterKategori) return false;
      if (filterKelengkapan !== 'ALL') {
        const st = lembagaStatsMap.get(l.id)?.status || 'KOSONG';
        if (st !== filterKelengkapan) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!l.nama.toLowerCase().includes(q) && !l.alamat.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [lembaga, filterWilayah, filterKategori, filterKelengkapan, search, lembagaStatsMap]);

  const manageLembaga = useMemo(
    () => (manageLembagaId ? lembaga.find((l) => l.id === manageLembagaId) || null : null),
    [manageLembagaId, lembaga],
  );

  const manageStats = useMemo(
    () => (manageLembaga ? lembagaStatsMap.get(manageLembaga.id) || null : null),
    [manageLembaga, lembagaStatsMap],
  );

  const availableToLink = useMemo(() => {
    if (!manageStats) return [];
    const existingIds = new Set(manageStats.members.map((m) => m.personelId));
    const q = linkSearch.trim().toLowerCase();
    return personelList.filter((p) => {
      if (existingIds.has(p.id)) return false;
      if (!q) return true;
      return (
        p.namaLengkap.toLowerCase().includes(q) ||
        p.kodeId.toLowerCase().includes(q) ||
        p.gelar.toLowerCase().includes(q)
      );
    });
  }, [personelList, manageStats, linkSearch]);

  const sortedManageMembers = useMemo(() => {
    if (!manageStats) return [];
    const order = (r: string) => {
      const idx = JABATAN_LIST.findIndex((j) => normalizeRole(j) === normalizeRole(r));
      return idx === -1 ? 99 : idx;
    };
    return [...manageStats.members].sort(
      (a, b) =>
        order(a.jabatan) - order(b.jabatan) ||
        a.personel.namaLengkap.localeCompare(b.personel.namaLengkap),
    );
  }, [manageStats]);

  const openManage = (l: Lembaga) => {
    const stats = lembagaStatsMap.get(l.id);
    const defaultRole: JabatanType = stats?.missingRoles[0] || 'Anggota';
    setManageLembagaId(l.id);
    setManageTab('new');
    setNewNama('');
    setNewGelar('');
    setNewNoHp('');
    setNewJabatan(defaultRole);
    setLinkSearch('');
    setLinkJabatan(defaultRole);
    const existingIds = new Set((stats?.members || []).map((m) => m.personelId));
    const firstAvailable = personelList.find((p) => !existingIds.has(p.id));
    setLinkPersonelId(firstAvailable?.id || '');
  };

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setWilayahId(allowedWilayah[0]?.id || '');
    setKategori('Masjid');
    setAlamat('');
    setCatatan('');
    setModalOpen(true);
  };

  const openEdit = (l: Lembaga) => {
    setEditing(l);
    setNama(l.nama);
    setWilayahId(l.wilayahId);
    setKategori(l.kategori);
    setAlamat(l.alamat);
    setCatatan(l.catatan);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !wilayahId) return;
    setSaving(true);
    try {
      await onSave({
        id: editing?.id,
        nama: nama.trim(),
        wilayahId,
        kategori,
        alamat: alamat.trim(),
        catatan: catatan.trim(),
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async () => {
    if (!moveModal || !moveWilayahId) return;
    setSaving(true);
    try {
      await onSave({
        id: moveModal.id,
        nama: moveModal.nama,
        wilayahId: moveWilayahId,
        kategori: moveModal.kategori,
        alamat: moveModal.alamat,
        catatan: moveModal.catatan,
      });
      setMoveModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleInlineRoleChange = async (
    keanggotaanId: string,
    targetLembaga: Lembaga,
    nextJabatan: JabatanType,
    personelNama: string,
    currentJabatan: string,
  ) => {
    if (normalizeRole(nextJabatan) === normalizeRole(currentJabatan)) return;
    setUpdatingRoleId(keanggotaanId);
    try {
      await onUpdateKeanggotaan(
        keanggotaanId,
        targetLembaga.id,
        targetLembaga.wilayahId,
        nextJabatan,
        personelNama,
      );
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleQuickAddPersonel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageLembaga || !newNama.trim()) return;
    setSaving(true);
    try {
      const addedRole = newJabatan;
      await onSavePersonel({
        kodeId: nextPersonelKodeId(personelList),
        namaLengkap: newNama.trim(),
        gelar: newGelar.trim(),
        noHp: newNoHp.trim(),
        catatan: '',
        lembagaId: manageLembaga.id,
        wilayahId: manageLembaga.wilayahId,
        jabatan: addedRole,
      });
      setNewNama('');
      setNewGelar('');
      setNewNoHp('');
      // Auto-select next missing core role if any remain
      const remaining = (manageStats?.missingRoles || []).filter((r) => r !== addedRole);
      if (remaining.length > 0) {
        setNewJabatan(remaining[0]);
      } else {
        setNewJabatan('Anggota');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleQuickLinkExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageLembaga || !linkPersonelId) return;
    const targetPersonel = personelMap.get(linkPersonelId);
    if (!targetPersonel) return;
    setSaving(true);
    try {
      const linkedRole = linkJabatan;
      await onLinkExisting(
        targetPersonel.id,
        manageLembaga.id,
        manageLembaga.wilayahId,
        linkedRole,
        targetPersonel.namaLengkap,
        manageLembaga.nama,
      );
      setLinkSearch('');
      const remaining = (manageStats?.missingRoles || []).filter((r) => r !== linkedRole);
      if (remaining.length > 0) {
        setLinkJabatan(remaining[0]);
      } else {
        setLinkJabatan('Anggota');
      }
      const nextPerson = availableToLink.find((p) => p.id !== targetPersonel.id);
      setLinkPersonelId(nextPerson?.id || '');
    } finally {
      setSaving(false);
    }
  };

  const hasFilter =
    Boolean(search) ||
    filterWilayah !== 'ALL' ||
    filterKategori !== 'ALL' ||
    filterKelengkapan !== 'ALL';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">Data Lembaga</h2>
          <p className="text-sm text-stone-600 mt-1">
            Pengelolaan Masjid, Mushola, TPQ, Yayasan, dan kelengkapan struktur pengurus langsung per lembaga.
          </p>
        </div>
        {(isSuperAdmin || isOperator) && allowedWilayah.length > 0 && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-sm font-medium hover:bg-[#043927] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Lembaga
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama lembaga atau alamat..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
          />
        </div>
        <select
          value={filterWilayah}
          onChange={(e) => setFilterWilayah(e.target.value)}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
        >
          <option value="ALL">Semua Wilayah</option>
          {wilayah.map((w) => (
            <option key={w.id} value={w.id}>
              {w.kode}. {w.nama}
            </option>
          ))}
        </select>
        <select
          value={filterKategori}
          onChange={(e) => setFilterKategori(e.target.value)}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
        >
          <option value="ALL">Semua Kategori</option>
          {LEMBAGA_KATEGORI_LIST.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <select
          value={filterKelengkapan}
          onChange={(e) => setFilterKelengkapan(e.target.value as KelengkapanFilter)}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
        >
          <option value="ALL">Semua Kelengkapan Data</option>
          <option value="LENGKAP">Struktur Inti Lengkap</option>
          <option value="PERLU">Perlu Dilengkapi</option>
          <option value="KOSONG">Belum Ada Pengurus</option>
        </select>
        {hasFilter && (
          <div className="md:col-span-2 lg:col-span-4 flex items-center justify-between text-xs text-stone-500 pt-1">
            <span>
              Menampilkan <strong className="text-[#14231C]">{filteredLembaga.length}</strong> dari{' '}
              {lembaga.length} lembaga
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterWilayah('ALL');
                setFilterKategori('ALL');
                setFilterKelengkapan('ALL');
              }}
              className="text-[#064E3B] font-medium hover:underline"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FBFBF9] border-b border-stone-200 text-xs font-semibold text-stone-600">
              <tr>
                <th className="px-4 py-3.5">Nama Lembaga</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Wilayah</th>
                <th className="px-4 py-3.5">Struktur Pengurus</th>
                <th className="px-4 py-3.5 text-right">Jumlah</th>
                <th className="px-4 py-3.5">Kelengkapan Data</th>
                <th className="px-4 py-3.5 text-right w-32">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredLembaga.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    <Building2 className="w-9 h-9 text-stone-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-stone-700">Belum ada data lembaga</p>
                    <p className="text-xs text-stone-500 mt-1">
                      Klik &ldquo;Tambah Lembaga&rdquo; atau sesuaikan filter pencarian.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLembaga.map((l) => {
                  const w = wilayahMap.get(l.wilayahId);
                  const stats = lembagaStatsMap.get(l.id)!;
                  const editable = canEditWilayah(l.wilayahId);
                  return (
                    <tr key={l.id} className="hover:bg-stone-50/70 transition-colors align-top">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#14231C]">{l.nama}</p>
                        {l.alamat && <p className="text-xs text-stone-500 mt-0.5">{l.alamat}</p>}
                      </td>
                      <td className="px-4 py-3 text-stone-600 whitespace-nowrap">{l.kategori}</td>
                      <td className="px-4 py-3 text-stone-700 whitespace-nowrap">
                        {w ? `${w.kode}. ${w.nama}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600 space-y-0.5 min-w-[215px]">
                        <div>
                          Ketua:{' '}
                          <span
                            className={
                              stats.ketuaNames
                                ? 'text-[#14231C] font-medium'
                                : 'text-amber-700 italic'
                            }
                          >
                            {stats.ketuaNames || 'Belum diisi'}
                          </span>
                        </div>
                        <div>
                          Sekretaris:{' '}
                          <span
                            className={
                              stats.sekretarisNames
                                ? 'text-[#14231C] font-medium'
                                : 'text-amber-700 italic'
                            }
                          >
                            {stats.sekretarisNames || 'Belum diisi'}
                          </span>
                        </div>
                        <div>
                          Bendahara:{' '}
                          <span
                            className={
                              stats.bendaharaNames
                                ? 'text-[#14231C] font-medium'
                                : 'text-amber-700 italic'
                            }
                          >
                            {stats.bendaharaNames || 'Belum diisi'}
                          </span>
                        </div>
                        <div>
                          Anggota: <span className="tabular-nums font-medium">{stats.anggotaCount}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#14231C]">
                        {stats.members.length}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">
                        <div className="space-y-1.5">
                          {stats.status === 'KOSONG' ? (
                            <div>
                              <span className="font-semibold text-rose-700">Belum Ada Pengurus</span>
                              <p className="text-[11px] text-rose-600/90 mt-0.5">
                                Kurang: Ketua, Sekretaris, Bendahara
                              </p>
                            </div>
                          ) : stats.status === 'LENGKAP' ? (
                            <span className="font-semibold text-[#064E3B] inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Struktur Inti Lengkap
                            </span>
                          ) : (
                            <div>
                              <span className="font-semibold text-amber-700 inline-flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5" />
                                Perlu Dilengkapi
                              </span>
                              <p className="text-[11px] text-amber-700/90 mt-0.5">
                                Kurang: {stats.missingRoles.join(', ')}
                              </p>
                            </div>
                          )}

                          {editable && (
                            <button
                              type="button"
                              onClick={() => openManage(l)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                                stats.status === 'LENGKAP'
                                  ? 'bg-white border-stone-200 text-stone-700 hover:bg-emerald-50 hover:text-[#064E3B] hover:border-emerald-200'
                                  : stats.status === 'KOSONG'
                                  ? 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                                  : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                              }`}
                            >
                              <Users className="w-3 h-3" />
                              {stats.status === 'LENGKAP' ? 'Kelola Pengurus' : 'Lengkapi Pengurus'}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {editable ? (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(l)}
                              title="Edit lembaga"
                              className="p-2 rounded-lg text-stone-600 hover:bg-emerald-50 hover:text-[#064E3B]"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {isSuperAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMoveModal(l);
                                  setMoveWilayahId(l.wilayahId);
                                }}
                                title="Pindah wilayah"
                                className="p-2 rounded-lg text-stone-600 hover:bg-amber-50 hover:text-amber-800"
                              >
                                <ArrowRightLeft className="w-4 h-4" />
                              </button>
                            )}
                            {isSuperAdmin && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(l)}
                                title="Hapus lembaga"
                                className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-stone-400">Hanya Lihat</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage / Complete Pengurus Modal */}
      <ModalShell
        open={Boolean(manageLembaga && manageStats)}
        title={manageLembaga ? `Struktur Pengurus — ${manageLembaga.nama}` : 'Struktur Pengurus'}
        subtitle={
          manageLembaga
            ? `${wilayahMap.get(manageLembaga.wilayahId)?.nama || '-'} · Ubah jabatan langsung, tambah pengurus baru, atau kaitkan pengurus yang sudah ada.`
            : ''
        }
        maxWidth="max-w-3xl"
        onClose={() => setManageLembagaId(null)}
      >
        {manageLembaga && manageStats && (
          <div className="space-y-5">
            {/* Live Completeness Status */}
            <div
              className={`rounded-xl border px-4 py-3 flex items-start gap-3 ${
                manageStats.status === 'LENGKAP'
                  ? 'bg-emerald-50/70 border-emerald-200 text-[#064E3B]'
                  : manageStats.status === 'KOSONG'
                  ? 'bg-rose-50/70 border-rose-200 text-rose-800'
                  : 'bg-amber-50/70 border-amber-200 text-amber-800'
              }`}
            >
              {manageStats.status === 'LENGKAP' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#064E3B]" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-sm">
                  {manageStats.status === 'LENGKAP'
                    ? 'Struktur Inti Lengkap'
                    : manageStats.status === 'KOSONG'
                    ? 'Belum Ada Pengurus'
                    : 'Perlu Dilengkapi'}
                </p>
                <p className="mt-0.5">
                  {manageStats.status === 'LENGKAP'
                    ? 'Jabatan Ketua, Sekretaris, dan Bendahara sudah terisi. Anda tetap dapat menambah atau mengubah jabatan kapan saja.'
                    : `Jabatan inti yang masih kosong: ${manageStats.missingRoles.join(', ')}.`}
                </p>
              </div>
            </div>

            {/* Core Roles Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CORE_ROLES.map((role) => {
                const names =
                  role === 'Ketua'
                    ? manageStats.ketuaNames
                    : role === 'Sekretaris'
                    ? manageStats.sekretarisNames
                    : manageStats.bendaharaNames;
                const filled = Boolean(names);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setNewJabatan(role);
                      setLinkJabatan(role);
                    }}
                    className={`text-left rounded-lg border px-3 py-2.5 transition-colors ${
                      filled
                        ? 'bg-white border-emerald-200/80 hover:border-emerald-300'
                        : 'bg-amber-50/40 border-amber-200 hover:bg-amber-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                        {role}
                      </span>
                      {filled ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#064E3B]" />
                      ) : (
                        <span className="text-[10px] font-semibold text-amber-700">Kosong</span>
                      )}
                    </div>
                    <p
                      className={`text-xs mt-1 truncate ${
                        filled ? 'font-medium text-[#14231C]' : 'text-amber-700 italic'
                      }`}
                    >
                      {names || 'Klik untuk isi'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Current Members List */}
            <div>
              <h4 className="text-xs font-semibold text-stone-700 uppercase tracking-wide mb-2">
                Daftar Pengurus Saat Ini ({sortedManageMembers.length})
              </h4>
              {sortedManageMembers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-center text-xs text-stone-500">
                  Belum ada pengurus terdaftar di lembaga ini. Gunakan formulir di bawah untuk menambahkan.
                </div>
              ) : (
                <div className="border border-stone-200 rounded-xl divide-y divide-stone-100 max-h-60 overflow-y-auto">
                  {sortedManageMembers.map((m) => (
                    <div
                      key={m.id}
                      className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-stone-50/60"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#14231C] truncate">
                          {m.personel.gelar ? `${m.personel.gelar} ` : ''}
                          {m.personel.namaLengkap}
                        </p>
                        <p className="text-[11px] text-stone-500 font-mono">
                          {m.personel.kodeId}
                          {m.personel.noHp ? ` · ${m.personel.noHp}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Jabatan ${m.personel.namaLengkap}`}
                          disabled={updatingRoleId === m.id}
                          value={
                            JABATAN_LIST.find((j) => normalizeRole(j) === normalizeRole(m.jabatan)) ||
                            m.jabatan
                          }
                          onChange={(e) =>
                            handleInlineRoleChange(
                              m.id,
                              manageLembaga,
                              e.target.value as JabatanType,
                              m.personel.namaLengkap,
                              m.jabatan,
                            )
                          }
                          className="px-2.5 py-1.5 text-xs font-medium border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B] disabled:opacity-60"
                        >
                          {JABATAN_LIST.map((j) => (
                            <option key={j} value={j}>
                              {j}
                            </option>
                          ))}
                        </select>
                        {updatingRoleId === m.id && (
                          <span className="text-[11px] text-stone-500">Menyimpan...</span>
                        )}
                        {isSuperAdmin && (
                          <button
                            type="button"
                            title="Lepas dari lembaga"
                            onClick={() =>
                              setDetachTarget({
                                keanggotaanId: m.id,
                                personelNama: m.personel.namaLengkap,
                                lembagaNama: manageLembaga.nama,
                                jabatan: m.jabatan,
                              })
                            }
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Add / Link Section */}
            <div className="border-t border-stone-200 pt-4">
              <div className="flex items-center gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setManageTab('new')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    manageTab === 'new'
                      ? 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Tambah Pengurus Baru
                </button>
                <button
                  type="button"
                  onClick={() => setManageTab('existing')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    manageTab === 'existing'
                      ? 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Kaitkan Pengurus Lama
                </button>
              </div>

              {manageTab === 'new' ? (
                <form
                  onSubmit={handleQuickAddPersonel}
                  className="bg-[#FBFBF9] border border-stone-200 rounded-xl p-3.5 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-stone-700 mb-1">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={newNama}
                        onChange={(e) => setNewNama(e.target.value)}
                        placeholder="Masukkan nama pengurus"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-stone-700 mb-1">
                        Jabatan *
                      </label>
                      <select
                        value={newJabatan}
                        onChange={(e) => setNewJabatan(e.target.value as JabatanType)}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
                      >
                        {JABATAN_LIST.map((j) => (
                          <option key={j} value={j}>
                            {j}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-stone-700 mb-1">
                        Gelar / Panggilan (Opsional)
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={newGelar}
                        onChange={(e) => setNewGelar(e.target.value)}
                        placeholder="Mis: Ust., H., Gus"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-stone-700 mb-1">
                        Nomor HP (Opsional)
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={newNoHp}
                        onChange={(e) => setNewNoHp(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving || !newNama.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#043927] disabled:opacity-60"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {saving ? 'Menyimpan...' : `Tambah sebagai ${newJabatan}`}
                    </button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={handleQuickLinkExisting}
                  className="bg-[#FBFBF9] border border-stone-200 rounded-xl p-3.5 space-y-3"
                >
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={linkSearch}
                      onChange={(e) => setLinkSearch(e.target.value)}
                      placeholder="Cari nama atau kode pengurus yang sudah terdaftar..."
                      className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-stone-700 mb-1">
                        Pilih Pengurus *
                      </label>
                      <select
                        required
                        value={linkPersonelId}
                        onChange={(e) => setLinkPersonelId(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
                      >
                        <option value="">-- Pilih Pengurus --</option>
                        {availableToLink.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.kodeId} — {p.gelar ? `${p.gelar} ` : ''}
                            {p.namaLengkap}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-stone-700 mb-1">
                        Jabatan *
                      </label>
                      <select
                        value={linkJabatan}
                        onChange={(e) => setLinkJabatan(e.target.value as JabatanType)}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
                      >
                        {JABATAN_LIST.map((j) => (
                          <option key={j} value={j}>
                            {j}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving || !linkPersonelId}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#043927] disabled:opacity-60"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      {saving ? 'Mengaitkan...' : `Kaitkan sebagai ${linkJabatan}`}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="pt-2 border-t border-stone-200 flex justify-end">
              <button
                type="button"
                onClick={() => setManageLembagaId(null)}
                className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </ModalShell>

      {/* Add/Edit Modal */}
      <ModalShell
        open={modalOpen}
        title={editing ? 'Edit Data Lembaga' : 'Tambah Lembaga Baru'}
        subtitle="Lengkapi informasi lembaga. Kolom alamat dan catatan bersifat opsional."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Nama Lembaga *</label>
            <input
              type="text"
              required
              maxLength={160}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Masjid Al-Ikhlas"
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Wilayah *</label>
              <select
                required
                value={wilayahId}
                onChange={(e) => setWilayahId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              >
                <option value="">-- Pilih Wilayah --</option>
                {(editing && isSuperAdmin ? wilayah : allowedWilayah).map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.kode}. {w.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Kategori Lembaga *
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as LembagaKategori)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              >
                {LEMBAGA_KATEGORI_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Alamat (Opsional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="RT/RW atau patokan lokasi"
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
            />
          </div>
          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#043927] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Lembaga'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Move Region Modal */}
      <ModalShell
        open={Boolean(moveModal)}
        title="Pindah Wilayah Lembaga"
        subtitle={moveModal ? `Memindahkan "${moveModal.nama}" beserta relasi pengurusnya.` : ''}
        maxWidth="max-w-md"
        onClose={() => setMoveModal(null)}
      >
        <div className="space-y-4">
          <select
            value={moveWilayahId}
            onChange={(e) => setMoveWilayahId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
          >
            {wilayah.map((w) => (
              <option key={w.id} value={w.id}>
                {w.kode}. {w.nama}
              </option>
            ))}
          </select>
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setMoveModal(null)}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleMove}
              className="px-5 py-2 text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#043927]"
            >
              {saving ? 'Memindahkan...' : 'Pindahkan'}
            </button>
          </div>
        </div>
      </ModalShell>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Lembaga"
        message={
          deleteTarget
            ? `Yakin ingin menghapus "${deleteTarget.nama}"? Relasi kepengurusan pada lembaga ini akan dilepas, namun identitas personel tidak akan dihapus.`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await onDelete(deleteTarget.id, deleteTarget.nama);
          setDeleteTarget(null);
        }}
      />

      <ConfirmModal
        open={Boolean(detachTarget)}
        title="Lepas Pengurus dari Lembaga"
        message={
          detachTarget
            ? `Yakin ingin melepas "${detachTarget.personelNama}" (${detachTarget.jabatan}) dari "${detachTarget.lembagaNama}"? Identitas pengurus tetap tersimpan di database.`
            : ''
        }
        onCancel={() => setDetachTarget(null)}
        onConfirm={async () => {
          if (!detachTarget) return;
          await onRemoveKeanggotaan(
            detachTarget.keanggotaanId,
            `Melepas ${detachTarget.personelNama} (${detachTarget.jabatan}) dari ${detachTarget.lembagaNama}`,
          );
          setDetachTarget(null);
        }}
      />
    </div>
  );
}
