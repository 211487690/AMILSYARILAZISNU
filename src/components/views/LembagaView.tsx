import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, Building2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { LEMBAGA_KATEGORI_LIST } from '../../lib/constants';
import type {
  AuthSession,
  KeanggotaanLembaga,
  Lembaga,
  LembagaKategori,
  PersonelComputed,
  Wilayah,
} from '../../types/models';
import { ConfirmModal, ModalShell } from '../StatusBadge';

export function LembagaView({
  session,
  wilayah,
  lembaga,
  keanggotaan,
  personelList,
  onSave,
  onDelete,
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

  const [modalOpen, setModalOpen] = useState(false);
  const [moveModal, setMoveModal] = useState<Lembaga | null>(null);
  const [moveWilayahId, setMoveWilayahId] = useState('');
  const [editing, setEditing] = useState<Lembaga | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lembaga | null>(null);
  const [saving, setSaving] = useState(false);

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

  const filteredLembaga = useMemo(() => {
    return lembaga.filter((l) => {
      if (filterWilayah !== 'ALL' && l.wilayahId !== filterWilayah) return false;
      if (filterKategori !== 'ALL' && l.kategori !== filterKategori) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!l.nama.toLowerCase().includes(q) && !l.alamat.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [lembaga, filterWilayah, filterKategori, search]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">Data Lembaga</h2>
          <p className="text-sm text-stone-600 mt-1">
            Pengelolaan Masjid, Mushola, TPQ, Yayasan, dan lembaga lainnya di tiap wilayah.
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
      <div className="bg-white border border-stone-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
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
            <option key={w.id} value={w.id}>{w.kode}. {w.nama}</option>
          ))}
        </select>
        <select
          value={filterKategori}
          onChange={(e) => setFilterKategori(e.target.value)}
          className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
        >
          <option value="ALL">Semua Kategori</option>
          {LEMBAGA_KATEGORI_LIST.map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </select>
        {(search || filterWilayah !== 'ALL' || filterKategori !== 'ALL') && (
          <div className="md:col-span-3 flex items-center justify-between text-xs text-stone-500 pt-1">
            <span>Menampilkan <strong className="text-[#14231C]">{filteredLembaga.length}</strong> dari {lembaga.length} lembaga</span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilterWilayah('ALL');
                setFilterKategori('ALL');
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
                      Klik &ldquo;Tambah Lembaga&rdquo; atau gunakan fitur Import Excel pada menu Data Pengurus.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLembaga.map((l) => {
                  const w = wilayahMap.get(l.wilayahId);
                  const members = keanggotaan.filter((k) => k.lembagaId === l.id);
                  const getNames = (jabatan: string) =>
                    members
                      .filter((m) => m.jabatan === jabatan)
                      .map((m) => personelMap.get(m.personelId)?.namaLengkap)
                      .filter(Boolean)
                      .join(', ');
                  const ketua = getNames('Ketua');
                  const sekretaris = getNames('Sekretaris');
                  const bendahara = getNames('Bendahara');
                  const anggotaCount = members.filter((m) => m.jabatan === 'Anggota').length;
                  const lengkap = Boolean(ketua && sekretaris && bendahara);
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
                      <td className="px-4 py-3 text-xs text-stone-600 space-y-0.5 min-w-[210px]">
                        <div>Ketua: <span className="text-[#14231C] font-medium">{ketua || 'Belum diisi'}</span></div>
                        <div>Sekretaris: <span className="text-[#14231C] font-medium">{sekretaris || 'Belum diisi'}</span></div>
                        <div>Bendahara: <span className="text-[#14231C] font-medium">{bendahara || 'Belum diisi'}</span></div>
                        <div>Anggota: <span className="tabular-nums font-medium">{anggotaCount}</span></div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#14231C]">
                        {members.length}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs font-medium">
                        {members.length === 0 ? (
                          <span className="text-rose-700">Belum Ada Pengurus</span>
                        ) : lengkap ? (
                          <span className="text-[#064E3B]">Struktur Inti Lengkap</span>
                        ) : (
                          <span className="text-amber-700">Perlu Dilengkapi</span>
                        )}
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
                  <option key={w.id} value={w.id}>{w.kode}. {w.nama}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Kategori Lembaga *</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as LembagaKategori)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              >
                {LEMBAGA_KATEGORI_LIST.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Alamat (Opsional)</label>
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
            <label className="block text-xs font-medium text-stone-700 mb-1">Catatan (Opsional)</label>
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
              <option key={w.id} value={w.id}>{w.kode}. {w.nama}</option>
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
    </div>
  );
}
