import React, { useMemo, useState } from 'react';
import { Download, FileDown, Printer } from 'lucide-react';
import { BRAND_SEAL_PATH, FOOTNOTE_TEXT, formatTanggalIndo, getCustomLogoUrl } from '../../lib/constants';
import type {
  AppSettings,
  Lembaga,
  MembershipRow,
  Wilayah,
} from '../../types/models';
import { exportRowsToExcel, exportRowsToPdf } from '../../utils/exportUtils';
import { SelfiePreviewModal } from '../SelfieCaptureModal';
import { AmilStatusBadge } from '../StatusBadge';

type QuickReportMode = 'ALL' | 'AMIL' | 'BELUM_BAIAT' | 'BELUM_HADIR' | 'BELUM_LENGKAP';

export function RekapLaporanView({
  mode,
  settings,
  wilayah,
  lembaga,
  rows,
}: {
  mode: 'rekapitulasi' | 'laporan';
  settings: AppSettings;
  wilayah: Wilayah[];
  lembaga: Lembaga[];
  rows: MembershipRow[];
}) {
  const [filterWilayah, setFilterWilayah] = useState('ALL');
  const [filterLembaga, setFilterLembaga] = useState('ALL');
  const [reportMode, setReportMode] = useState<QuickReportMode>('ALL');
  const [previewSelfie, setPreviewSelfie] = useState<{
    nama: string;
    subtitle?: string;
    tanggal?: string;
    selfieDataUrl: string;
  } | null>(null);

  const filteredLembaga = useMemo(() => {
    if (filterWilayah === 'ALL') return lembaga;
    return lembaga.filter((l) => l.wilayahId === filterWilayah);
  }, [lembaga, filterWilayah]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filterWilayah !== 'ALL' && r.wilayahId !== filterWilayah) return false;
      if (filterLembaga !== 'ALL' && r.lembagaId !== filterLembaga) return false;
      if (reportMode === 'AMIL' && r.status !== "AMIL SYAR'I") return false;
      if (reportMode === 'BELUM_BAIAT' && r.baiat.sudahBaiat) return false;
      if (reportMode === 'BELUM_HADIR' && r.kehadiran.hadir) return false;
      if (reportMode === 'BELUM_LENGKAP' && r.status === "AMIL SYAR'I") return false;
      return true;
    });
  }, [rows, filterWilayah, filterLembaga, reportMode]);

  const reportSubtitle = useMemo(() => {
    const wilText =
      filterWilayah === 'ALL'
        ? 'Seluruh Wilayah'
        : (() => {
            const w = wilayah.find((x) => x.id === filterWilayah);
            return w ? `Wilayah ${w.kode}. ${w.nama}` : 'Wilayah';
          })();
    const modeLabel =
      reportMode === 'AMIL'
        ? "Hanya Amil Syar'i"
        : reportMode === 'BELUM_BAIAT'
          ? 'Pengurus Belum Baiat'
          : reportMode === 'BELUM_HADIR'
            ? 'Pengurus Belum Hadir'
            : reportMode === 'BELUM_LENGKAP'
              ? 'Status Belum Lengkap'
              : 'Seluruh Status';
    return `${wilText} · ${modeLabel}`;
  }, [filterWilayah, wilayah, reportMode]);

  const summaryCounts = useMemo(() => {
    const unique = new Map<string, MembershipRow>();
    filteredRows.forEach((r) => {
      if (!unique.has(r.personelId)) unique.set(r.personelId, r);
    });
    const list = Array.from(unique.values());
    return {
      totalUnik: list.length,
      amil: list.filter((p) => p.status === "AMIL SYAR'I").length,
      menungguBaiat: list.filter((p) => p.status === 'Menunggu Baiat').length,
      baiatBelumHadir: list.filter((p) => p.status === 'Baiat Selesai, Kehadiran Belum Terpenuhi').length,
      belum: list.filter((p) => p.status === 'Belum Memenuhi Syarat').length,
    };
  }, [filteredRows]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print-area">
      {/* Header Controls (hidden on print) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">
            {mode === 'rekapitulasi' ? 'Rekapitulasi Data' : 'Laporan Resmi Amil Syar\'i'}
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Filter data per wilayah, lembaga, atau status lalu cetak maupun ekspor ke PDF dan Excel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white border border-stone-300 text-[#14231C] rounded-lg hover:bg-stone-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Cetak
          </button>
          <button
            type="button"
            onClick={() =>
              void exportRowsToPdf(
                filteredRows,
                settings,
                mode === 'rekapitulasi'
                  ? "Rekapitulasi Baiat Amil Syar'i"
                  : "Laporan Baiat Amil Syar'i LAZISNU Toyomarto",
                reportSubtitle,
                'laporan-amil-syari-toyomarto.pdf',
                getCustomLogoUrl() || BRAND_SEAL_PATH,
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#064E3B] text-white rounded-lg hover:bg-[#043927] whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            Ekspor PDF
          </button>
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                filteredRows,
                `laporan-amil-syari-${reportMode.toLowerCase()}.xlsx`,
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#B8934A] text-white rounded-lg hover:bg-[#9B7A37] whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Ekspor Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3 no-print">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
            {filteredLembaga.map((l) => (
              <option key={l.id} value={l.id}>{l.nama}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL', label: 'Semua Pengurus' },
            { key: 'AMIL', label: "Hanya Amil Syar'i" },
            { key: 'BELUM_BAIAT', label: 'Belum Baiat' },
            { key: 'BELUM_HADIR', label: 'Belum Hadir' },
            { key: 'BELUM_LENGKAP', label: 'Belum Lengkap' },
          ].map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => setReportMode(btn.key as QuickReportMode)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                reportMode === btn.key
                  ? 'bg-[#064E3B] text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
          {(filterWilayah !== 'ALL' || filterLembaga !== 'ALL' || reportMode !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setFilterWilayah('ALL');
                setFilterLembaga('ALL');
                setReportMode('ALL');
              }}
              className="ml-auto text-xs font-medium text-[#064E3B] hover:underline whitespace-nowrap"
            >
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Print Kop Surat (visible in Laporan preview & Print) */}
      <div className={`bg-white border border-stone-200 rounded-xl overflow-hidden ${mode === 'laporan' ? 'block' : 'hidden print-only'}`}>
        <div className="p-6 border-b-2 border-[#064E3B] bg-[#FBFBF9] flex flex-col sm:flex-row sm:items-center gap-4">
          <img
            src={getCustomLogoUrl() || BRAND_SEAL_PATH}
            alt="Logo LAZISNU Toyomarto"
            className="h-14 w-auto max-w-[190px] object-contain shrink-0"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8C6D2E]">
              {settings.namaOrganisasi}
            </p>
            <h3 className="text-xl font-bold text-[#14231C] mt-1">
              Laporan Pendataan &amp; Status Baiat Amil Syar&apos;i
            </h3>
            <p className="text-xs text-stone-600 mt-1">
              {settings.alamatSekretariat} · Periode {settings.tahunHijriah} / {settings.tahunMasehi} · {reportSubtitle}
            </p>
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-stone-200 bg-white text-center">
          <div className="p-3">
            <p className="text-[11px] text-stone-500">Personel Unik</p>
            <p className="text-lg font-bold tabular-nums text-[#14231C]">{summaryCounts.totalUnik}</p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-emerald-700">Amil Syar&apos;i</p>
            <p className="text-lg font-bold tabular-nums text-[#064E3B]">{summaryCounts.amil}</p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-amber-700">Menunggu Baiat</p>
            <p className="text-lg font-bold tabular-nums text-amber-700">{summaryCounts.menungguBaiat}</p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-sky-700">Baiat, Belum Hadir</p>
            <p className="text-lg font-bold tabular-nums text-sky-700">{summaryCounts.baiatBelumHadir}</p>
          </div>
          <div className="p-3">
            <p className="text-[11px] text-rose-700">Belum Memenuhi</p>
            <p className="text-lg font-bold tabular-nums text-rose-700">{summaryCounts.belum}</p>
          </div>
        </div>
      </div>

      {/* Main Rekapitulasi Table */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#064E3B] text-white text-xs font-semibold">
              <tr>
                <th className="px-3.5 py-3 w-12 text-center">No</th>
                <th className="px-2.5 py-3 w-14 text-center">Foto</th>
                <th className="px-3.5 py-3">Nama Pengurus</th>
                <th className="px-3.5 py-3">Wilayah</th>
                <th className="px-3.5 py-3">Lembaga</th>
                <th className="px-3.5 py-3">Jabatan</th>
                <th className="px-3.5 py-3">Kehadiran</th>
                <th className="px-3.5 py-3">Baiat</th>
                <th className="px-3.5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-stone-500">
                    Tidak ada data yang cocok dengan filter laporan saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r, idx) => (
                  <tr key={r.keanggotaanId} className="hover:bg-stone-50/70">
                    <td className="px-3.5 py-2.5 text-center tabular-nums text-stone-600">{idx + 1}</td>
                    <td className="px-2 py-2 text-center">
                      {r.kehadiran.selfieDataUrl ? (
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
                          title="Klik untuk memperbesar"
                          className="inline-block w-9 h-12 rounded-sm overflow-hidden border border-stone-300 bg-stone-100 align-middle"
                        >
                          <img
                            src={r.kehadiran.selfieDataUrl}
                            alt={`Foto ${r.namaLengkap}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ) : (
                        <span className="text-xs text-stone-300">-</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 font-medium text-[#14231C]">
                      {r.namaLengkap}
                      {r.gelar ? <span className="text-stone-500 font-normal"> ({r.gelar})</span> : null}
                    </td>
                    <td className="px-3.5 py-2.5 text-stone-700 whitespace-nowrap">
                      {r.wilayahKode}. {r.wilayahNama}
                    </td>
                    <td className="px-3.5 py-2.5 text-stone-700">{r.lembagaNama}</td>
                    <td className="px-3.5 py-2.5 text-stone-600 whitespace-nowrap">{r.jabatan}</td>
                    <td className="px-3.5 py-2.5 text-xs whitespace-nowrap">
                      {r.kehadiran.hadir ? (
                        <span className="text-[#064E3B] font-medium">
                          Hadir{r.kehadiran.tanggal ? ` · ${formatTanggalIndo(r.kehadiran.tanggal)}` : ''}
                        </span>
                      ) : (
                        <span className="text-stone-500">Belum Hadir</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs whitespace-nowrap">
                      {r.baiat.sudahBaiat ? (
                        <span className="text-[#8C6D2E] font-medium">
                          Sudah Baiat{r.baiat.tanggal ? ` · ${formatTanggalIndo(r.baiat.tanggal)}` : ''}
                        </span>
                      ) : (
                        <span className="text-stone-500">Belum Baiat</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <AmilStatusBadge status={r.status} compact />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Print Signature Block */}
        <div className={`${mode === 'laporan' ? 'block' : 'hidden print-only'} p-6 border-t border-stone-200 bg-[#FBFBF9]`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-center text-xs text-stone-700">
            <div>
              <p>Mengetahui,</p>
              <p className="font-semibold mt-0.5">Ketua Tanfidziyah PRNU Toyomarto</p>
              <div className="h-14" />
              <p className="font-semibold text-[#14231C] underline underline-offset-4">
                {settings.namaKetuaTanfidziyah || '( .................................... )'}
              </p>
            </div>
            <div>
              <p>Desa Toyomarto, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="font-semibold mt-0.5">Ketua UPZIS / LAZISNU Toyomarto</p>
              <div className="h-14" />
              <p className="font-semibold text-[#14231C] underline underline-offset-4">
                {settings.namaKetuaLazisnu || '( .................................... )'}
              </p>
            </div>
          </div>
          <p className="text-[10px] text-stone-400 text-center mt-6">{FOOTNOTE_TEXT}</p>
        </div>
      </div>

      <SelfiePreviewModal
        target={previewSelfie}
        onClose={() => setPreviewSelfie(null)}
      />
    </div>
  );
}
