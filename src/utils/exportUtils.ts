import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { FOOTNOTE_TEXT, formatTanggalIndo } from '../lib/constants';
import type { AppSettings, JabatanType, MembershipRow } from '../types/models';

export interface ExportRow {
  No: number;
  'ID Pengurus': string;
  'Nama Pengurus': string;
  Gelar: string;
  Wilayah: string;
  Lembaga: string;
  'Kategori Lembaga': string;
  Jabatan: string;
  'No. HP': string;
  Kehadiran: string;
  'Tgl Hadir': string;
  'Foto Selfie': string;
  'Ket. Kehadiran': string;
  Baiat: string;
  'Tgl Baiat': string;
  'Ket. Baiat': string;
  'Status Amil Syar\'i': string;
}

export function mapRowsForExport(rows: MembershipRow[]): ExportRow[] {
  return rows.map((r, i) => ({
    No: i + 1,
    'ID Pengurus': r.kodeId,
    'Nama Pengurus': r.namaLengkap,
    Gelar: r.gelar,
    Wilayah: `${r.wilayahKode}. ${r.wilayahNama}`,
    Lembaga: r.lembagaNama,
    'Kategori Lembaga': r.lembagaKategori,
    Jabatan: r.jabatan,
    'No. HP': r.noHp,
    Kehadiran: r.kehadiran.hadir ? 'Hadir' : 'Belum Hadir',
    'Tgl Hadir': r.kehadiran.tanggal ? formatTanggalIndo(r.kehadiran.tanggal) : '-',
    'Foto Selfie': r.kehadiran.selfieDataUrl ? 'Ada' : '-',
    'Ket. Kehadiran': r.kehadiran.keterangan || '',
    Baiat: r.baiat.sudahBaiat ? 'Sudah Baiat' : 'Belum Baiat',
    'Tgl Baiat': r.baiat.tanggal ? formatTanggalIndo(r.baiat.tanggal) : '-',
    'Ket. Baiat': r.baiat.keterangan || '',
    "Status Amil Syar'i": r.status,
  }));
}

export function exportRowsToExcel(rows: MembershipRow[], filename = 'rekap-amil-syari-toyomarto.xlsx'): void {
  const data = mapRowsForExport(rows);
  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 26 },
    { wch: 12 },
    { wch: 24 },
    { wch: 28 },
    { wch: 18 },
    { wch: 13 },
    { wch: 16 },
    { wch: 13 },
    { wch: 14 },
    { wch: 12 },
    { wch: 20 },
    { wch: 13 },
    { wch: 14 },
    { wch: 20 },
    { wch: 30 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekapitulasi');
  XLSX.writeFile(wb, filename);
}

export function downloadImportTemplateExcel(): void {
  const headers = [
    'Nama Lengkap',
    'Gelar',
    'Kode Wilayah',
    'Nama Lembaga',
    'Kategori Lembaga',
    'Jabatan',
    'No HP',
    'Hadir',
    'Tanggal Hadir (YYYY-MM-DD)',
    'Keterangan Hadir',
    'Sudah Baiat',
    'Tanggal Baiat (YYYY-MM-DD)',
    'Keterangan Baiat',
    'Catatan',
  ];

  const exampleRow = {
    'Nama Lengkap': 'CONTOH: Hapus baris ini sebelum impor',
    Gelar: 'Ust.',
    'Kode Wilayah': 'A',
    'Nama Lembaga': 'Masjid ASWAJA',
    'Kategori Lembaga': 'Masjid',
    Jabatan: 'Anggota',
    'No HP': '081234567890',
    Hadir: 'TIDAK',
    'Tanggal Hadir (YYYY-MM-DD)': '2026-03-15',
    'Keterangan Hadir': '',
    'Sudah Baiat': 'TIDAK',
    'Tanggal Baiat (YYYY-MM-DD)': '',
    'Keterangan Baiat': '',
    Catatan: '',
  };

  const ws = XLSX.utils.json_to_sheet([exampleRow], { header: headers });
  ws['!cols'] = [
    { wch: 34 },
    { wch: 12 },
    { wch: 14 },
    { wch: 28 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 10 },
    { wch: 26 },
    { wch: 22 },
    { wch: 13 },
    { wch: 26 },
    { wch: 22 },
    { wch: 24 },
  ];

  const panduan = [
    { Kolom: 'Nama Lengkap', Keterangan: 'Wajib diisi. Nama yang sama di wilayah sama akan otomatis digabung tanpa duplikasi.' },
    { Kolom: 'Gelar', Keterangan: 'Opsional. Contoh: Ust., Ust. H., Gus, H., P., P. Kyai.' },
    { Kolom: 'Kode Wilayah', Keterangan: 'A=Sumberawan, B=Glatik, C=Petung Wulung, D=Bodean Putuk, E=Bodean Krajan, F=Ngujung, G=Wonosari, H=Yayasan Miftahul Huda, I=TPQ Al-Azkiya\', J=TPQ Darul Qur\'an.' },
    { Kolom: 'Nama Lembaga', Keterangan: 'Wajib diisi. Jika lembaga belum ada di wilayah tersebut, sistem otomatis membuatnya.' },
    { Kolom: 'Kategori Lembaga', Keterangan: 'Pilihan: Masjid, Mushola/Musholla, TPQ, Yayasan, Lembaga Lainnya.' },
    { Kolom: 'Jabatan', Keterangan: 'Pilihan: Ketua, Sekretaris, Bendahara, Anggota.' },
    { Kolom: 'Hadir / Sudah Baiat', Keterangan: 'Isi YA atau TIDAK. Status AMIL SYAR\'I otomatis aktif jika keduanya YA.' },
    { Kolom: 'Tanggal Hadir / Baiat', Keterangan: 'Opsional. Gunakan format YYYY-MM-DD (contoh: 2026-03-15).' },
  ];
  const wsGuide = XLSX.utils.json_to_sheet(panduan);
  wsGuide['!cols'] = [{ wch: 24 }, { wch: 90 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template_Import');
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Panduan_Pengisian');
  XLSX.writeFile(wb, 'template-import-amil-syari-toyomarto.xlsx');
}

export interface ParsedImportRow {
  namaLengkap: string;
  gelar: string;
  kodeWilayah: string;
  namaLembaga: string;
  kategoriLembaga: string;
  jabatan: JabatanType;
  noHp: string;
  hadir: boolean;
  tglHadir: string;
  ketHadir: string;
  sudahBaiat: boolean;
  tglBaiat: string;
  ketBaiat: string;
  catatan: string;
}

function parseBoolFlag(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '').trim().toUpperCase();
  return ['YA', 'YES', 'TRUE', '1', 'HADIR', 'SUDAH', 'SUDAH BAIAT'].includes(s);
}

function normalizeJabatan(val: unknown): JabatanType {
  const s = String(val ?? '').trim().toLowerCase();
  if (s.includes('ketua')) return 'Ketua';
  if (s.includes('sekretaris')) return 'Sekretaris';
  if (s.includes('bendahara')) return 'Bendahara';
  return 'Anggota';
}

export async function parseExcelImportFile(file: File): Promise<ParsedImportRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const ws = wb.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });

  return json
    .map((row) => ({
      namaLengkap: String(row['Nama Lengkap'] || row['Nama Pengurus'] || row['Nama'] || '').trim(),
      gelar: String(row['Gelar'] || row['Gelar/Panggilan'] || '').trim(),
      kodeWilayah: String(row['Kode Wilayah'] || row['Wilayah'] || 'A').trim(),
      namaLembaga: String(row['Nama Lembaga'] || row['Lembaga'] || '').trim(),
      kategoriLembaga: String(row['Kategori Lembaga'] || 'Masjid').trim(),
      jabatan: normalizeJabatan(row['Jabatan']),
      noHp: String(row['No HP'] || row['No. HP'] || row['HP'] || '').trim(),
      hadir: parseBoolFlag(row['Hadir'] ?? row['Kehadiran']),
      tglHadir: String(row['Tanggal Hadir (YYYY-MM-DD)'] || row['Tgl Hadir'] || '').trim(),
      ketHadir: String(row['Keterangan Hadir'] || '').trim(),
      sudahBaiat: parseBoolFlag(row['Sudah Baiat'] ?? row['Baiat']),
      tglBaiat: String(row['Tanggal Baiat (YYYY-MM-DD)'] || row['Tgl Baiat'] || '').trim(),
      ketBaiat: String(row['Keterangan Baiat'] || '').trim(),
      catatan: String(row['Catatan'] || '').trim(),
    }))
    .filter((r) => r.namaLengkap.length > 0 && r.namaLembaga.length > 0);
}

async function loadLogoPng(url: string): Promise<{ dataUrl: string; aspect: number } | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('logo load failed'));
      img.src = url;
    });
    const w = img.naturalWidth || 1;
    const h = img.naturalHeight || 1;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    return { dataUrl: canvas.toDataURL('image/png'), aspect: w / h };
  } catch {
    return null;
  }
}

export async function exportRowsToPdf(
  rows: MembershipRow[],
  settings: AppSettings,
  title: string,
  subtitle: string,
  filename = 'laporan-amil-syari-toyomarto.pdf',
  logoUrl?: string,
): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Institutional header bar
  doc.setFillColor(6, 78, 59);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setDrawColor(184, 147, 74);
  doc.setLineWidth(0.8);
  doc.line(0, 26, 297, 26);

  let textX = 14;
  if (logoUrl) {
    const loaded = await loadLogoPng(logoUrl);
    if (loaded) {
      const boxH = 16;
      const boxW = Math.min(44, Math.max(20, boxH * loaded.aspect + 4));
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(12, 5, boxW, boxH, 2, 2, 'F');
      const imgH = boxH - 3;
      const imgW = Math.min(boxW - 4, imgH * loaded.aspect);
      const drawH = imgW / loaded.aspect;
      const imgX = 12 + (boxW - imgW) / 2;
      const imgY = 5 + (boxH - drawH) / 2;
      doc.addImage(loaded.dataUrl, 'PNG', imgX, imgY, imgW, drawH);
      textX = 12 + boxW + 6;
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title.toUpperCase(), textX, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(settings.namaOrganisasi || 'UPZIS / LAZISNU Ranting Desa Toyomarto', textX, 17);
  doc.text(`${subtitle}  |  Tahun ${settings.tahunHijriah} / ${settings.tahunMasehi}`, textX, 22);

  const hasAnySelfie = rows.some((r) => Boolean(r.kehadiran.selfieDataUrl));

  const tableRows = rows.map((r, i) => [
    String(i + 1),
    r.kehadiran.selfieDataUrl ? '' : '-',
    r.kodeId,
    r.gelar ? `${r.namaLengkap} (${r.gelar})` : r.namaLengkap,
    `${r.wilayahKode}. ${r.wilayahNama}`,
    r.lembagaNama,
    r.jabatan,
    r.kehadiran.hadir ? `Hadir${r.kehadiran.tanggal ? `\n${formatTanggalIndo(r.kehadiran.tanggal)}` : ''}` : 'Belum Hadir',
    r.baiat.sudahBaiat ? `Sudah Baiat${r.baiat.tanggal ? `\n${formatTanggalIndo(r.baiat.tanggal)}` : ''}` : 'Belum Baiat',
    r.status,
  ]);

  autoTable(doc, {
    startY: 32,
    head: [['No', 'Foto', 'ID', 'Nama Pengurus', 'Wilayah', 'Lembaga', 'Jabatan', 'Kehadiran', 'Baiat', "Status Amil Syar'i"]],
    body: tableRows,
    styles: {
      fontSize: 7.8,
      cellPadding: 2.2,
      valign: 'middle',
      textColor: [20, 35, 28],
    },
    headStyles: {
      fillColor: [6, 78, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [246, 247, 245],
    },
    bodyStyles: hasAnySelfie
      ? { minCellHeight: 19 }
      : undefined,
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 18 },
      3: { cellWidth: 39 },
      4: { cellWidth: 33 },
      5: { cellWidth: 37 },
      6: { cellWidth: 21 },
      7: { cellWidth: 25 },
      8: { cellWidth: 25 },
      9: { cellWidth: 46 },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 9) {
        const val = String(data.cell.raw || '');
        if (val === "AMIL SYAR'I") {
          data.cell.styles.textColor = [6, 78, 59];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Menunggu Baiat') {
          data.cell.styles.textColor = [146, 64, 14];
        } else if (val.startsWith('Baiat Selesai')) {
          data.cell.styles.textColor = [29, 78, 216];
        } else {
          data.cell.styles.textColor = [185, 28, 28];
        }
      }
    },
    didDrawCell(data) {
      if (data.section === 'body' && data.column.index === 1) {
        const row = rows[data.row.index];
        const selfie = row?.kehadiran?.selfieDataUrl;
        if (selfie && selfie.startsWith('data:image/jpeg;base64,')) {
          const imgW = 12; // exact 3:4 portrait proportion
          const imgH = 16;
          const x = data.cell.x + (data.cell.width - imgW) / 2;
          const y = data.cell.y + (data.cell.height - imgH) / 2;
          try {
            doc.setDrawColor(214, 211, 209);
            doc.setLineWidth(0.2);
            doc.rect(x - 0.3, y - 0.3, imgW + 0.6, imgH + 0.6);
            doc.addImage(selfie, 'JPEG', x, y, imgW, imgH);
          } catch {
            // Skip invalid image safely so PDF export never fails
          }
        }
      }
    },
    didDrawPage() {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `${FOOTNOTE_TEXT}  •  Dicetak pada ${new Date().toLocaleDateString('id-ID')}`,
        14,
        203,
      );
      doc.text(`Halaman ${pageCount}`, 283, 203, { align: 'right' });
    },
  });

  doc.save(filename);
}
