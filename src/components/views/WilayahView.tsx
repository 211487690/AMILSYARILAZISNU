import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { WILAYAH_KATEGORI_LIST } from '../../lib/constants';
import type {
  AuthSession,
  Lembaga,
  PersonelComputed,
  Wilayah,
  WilayahKategori,
} from '../../types/models';
import { ConfirmModal, ModalShell } from '../StatusBadge';

export function WilayahView({
  session,
  wilayah,
  lembaga,
  personelList,
  onSave,
  onDelete,
}: {
  session: AuthSession;
  wilayah: Wilayah[];
  lembaga: Lembaga[];
  personelList: PersonelComputed[];
  onSave: (input: {
    id?: string;
    kode: string;
    nama: string;
    kategori: WilayahKategori;
    keterangan: string;
    urutan: number;
  }) => Promise<void>;
  onDelete: (id: string, nama: string) => Promise<void>;
}) {
  const canEdit = session.user.role === 'SUPER_ADMIN';
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Wilayah | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Wilayah | null>(null);
  const [saving, setSaving] = useState(false);

  const [kode, setKode] = useState('');
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<WilayahKategori>('Dusun');
  const [keterangan, setKeterangan] = useState('');
  const [urutan, setUrutan] = useState(1);

  const openCreate = () => {
    setEditing(null);
    setKode('');
    setNama('');
    setKategori('Dusun');
    setKeterangan('');
    setUrutan(wilayah.length + 1);
    setModalOpen(true);
  };

  const openEdit = (w: Wilayah) => {
    setEditing(w);
    setKode(w.kode);
    setNama(w.nama);
    setKategori(w.kategori);
    setKeterangan(w.keterangan);
    setUrutan(w.urutan);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kode.trim() || !nama.trim()) return;
    setSaving(true);
    try {
      await onSave({
        id: editing?.id,
        kode: kode.trim(),
        nama: nama.trim(),
        kategori,
        keterangan: keterangan.trim(),
        urutan: Number(urutan) || 1,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">Data Wilayah</h2>
          <p className="text-sm text-stone-600 mt-1">
            Struktur wilayah dusun dan kelompok lembaga khusus di Desa Toyomarto.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-sm font-medium hover:bg-[#043927] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Wilayah
          </button>
        )}
      </div>

      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FBFBF9] border-b border-stone-200 text-xs font-semibold text-stone-600">
              <tr>
                <th className="px-4 py-3.5 w-20">Kode</th>
                <th className="px-4 py-3.5">Nama Wilayah</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5 text-right">Lembaga</th>
                <th className="px-4 py-3.5 text-right">Pengurus</th>
                <th className="px-4 py-3.5 text-right">Amil Syar&apos;i</th>
                <th className="px-4 py-3.5">Keterangan</th>
                {canEdit && <th className="px-4 py-3.5 text-right w-28">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {wilayah.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 8 : 7} className="px-4 py-12 text-center text-stone-500">
                    Belum ada data wilayah.
                  </td>
                </tr>
              ) : (
                wilayah.map((w) => {
                  const jmlLembaga = lembaga.filter((l) => l.wilayahId === w.id).length;
                  const pengurusWilayah = personelList.filter((p) =>
                    p.memberships.some((m) => m.wilayahId === w.id),
                  );
                  const jmlAmil = pengurusWilayah.filter((p) => p.status === "AMIL SYAR'I").length;
                  return (
                    <tr key={w.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="px-4 py-3 font-mono font-semibold text-[#064E3B]">{w.kode}</td>
                      <td className="px-4 py-3 font-medium text-[#14231C]">{w.nama}</td>
                      <td className="px-4 py-3 text-stone-600">
                        {w.kategori}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-stone-700">{jmlLembaga}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-stone-700">{pengurusWilayah.length}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-[#064E3B]">{jmlAmil}</td>
                      <td className="px-4 py-3 text-stone-500 text-xs max-w-[260px] truncate">{w.keterangan || '-'}</td>
                      {canEdit && (
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(w)}
                              aria-label={`Edit ${w.nama}`}
                              className="p-2 rounded-lg text-stone-600 hover:bg-emerald-50 hover:text-[#064E3B] transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(w)}
                              aria-label={`Hapus ${w.nama}`}
                              className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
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

      <ModalShell
        open={modalOpen}
        title={editing ? 'Edit Data Wilayah' : 'Tambah Wilayah Baru'}
        subtitle="Kategori wilayah fleksibel untuk Dusun maupun kelompok Lembaga Khusus."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Kode *</label>
              <input
                type="text"
                required
                maxLength={16}
                value={kode}
                onChange={(e) => setKode(e.target.value)}
                placeholder="Mis: K"
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700 mb-1">Kategori *</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value as WilayahKategori)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              >
                {WILAYAH_KATEGORI_LIST.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Nama Wilayah *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Sumberawan"
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700 mb-1">Keterangan</label>
              <input
                type="text"
                maxLength={500}
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Catatan opsional wilayah"
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Urutan</label>
              <input
                type="number"
                min={1}
                max={9999}
                value={urutan}
                onChange={(e) => setUrutan(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
              />
            </div>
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
              {saving ? 'Menyimpan...' : 'Simpan Wilayah'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget && lembaga.filter((l) => l.wilayahId === deleteTarget.id).length > 0
            ? 'Wilayah Masih Digunakan'
            : 'Hapus Data Wilayah'
        }
        danger={
          !(deleteTarget && lembaga.filter((l) => l.wilayahId === deleteTarget.id).length > 0)
        }
        message={
          deleteTarget
            ? (() => {
                const cnt = lembaga.filter((l) => l.wilayahId === deleteTarget.id).length;
                if (cnt > 0) {
                  return `Wilayah "${deleteTarget.kode}. ${deleteTarget.nama}" masih memiliki ${cnt} lembaga aktif. Pindahkan atau hapus lembaga tersebut terlebih dahulu melalui menu Data Lembaga sebelum menghapus wilayah ini.`;
                }
                return `Apakah Anda yakin ingin menghapus wilayah "${deleteTarget.kode}. ${deleteTarget.nama}"?`;
              })()
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const cnt = lembaga.filter((l) => l.wilayahId === deleteTarget.id).length;
          if (cnt > 0) {
            setDeleteTarget(null);
            return;
          }
          await onDelete(deleteTarget.id, deleteTarget.nama);
          setDeleteTarget(null);
        }}
        confirmLabel={
          deleteTarget && lembaga.filter((l) => l.wilayahId === deleteTarget.id).length > 0
            ? 'Mengerti'
            : 'Hapus Wilayah'
        }
      />
    </div>
  );
}
