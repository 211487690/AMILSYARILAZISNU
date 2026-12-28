import type { AppSettings, JabatanType, LembagaKategori, StatusAmilSyari, Wilayah, WilayahKategori } from '../types/models';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'zaeymar@gmail.com';
export const LOGIN_ILLUSTRATION_PATH = '/src/assets/images/baiat_simple_hero_1798448017167.jpg';
export const BRAND_SEAL_PATH = '/assets/aistudio/5e4b9b0f749048c1320dd93f6a76046e_2a26043b.png';
export const FOOTNOTE_TEXT = 'Developer by PRNU Desa Toyomarto';
export const CUSTOM_LOGO_KEY = 'lazisnu_toyomarto_custom_logo_v1';

export function getCustomLogoUrl(): string {
  try {
    return localStorage.getItem(CUSTOM_LOGO_KEY) || '';
  } catch {
    return '';
  }
}

export function setCustomLogoUrl(url: string): void {
  try {
    if (!url) localStorage.removeItem(CUSTOM_LOGO_KEY);
    else localStorage.setItem(CUSTOM_LOGO_KEY, url);
  } catch {
    // ignore storage quota errors
  }
}

export const LEMBAGA_KATEGORI_LIST: LembagaKategori[] = [
  'Masjid',
  'Mushola/Musholla',
  'TPQ',
  'Yayasan',
  'Lembaga Lainnya',
];

export const JABATAN_LIST: JabatanType[] = [
  'Ketua',
  'Sekretaris',
  'Bendahara',
  'Anggota',
];

export const WILAYAH_KATEGORI_LIST: WilayahKategori[] = [
  'Dusun',
  'Lembaga Khusus',
];

export const INITIAL_WILAYAH_SEED: Wilayah[] = [
  { id: 'wilayah-a', kode: 'A', nama: 'Sumberawan', kategori: 'Dusun', keterangan: 'Wilayah Dusun Sumberawan', urutan: 1 },
  { id: 'wilayah-b', kode: 'B', nama: 'Glatik', kategori: 'Dusun', keterangan: 'Wilayah Dusun Glatik', urutan: 2 },
  { id: 'wilayah-c', kode: 'C', nama: 'Petung Wulung', kategori: 'Dusun', keterangan: 'Wilayah Dusun Petung Wulung', urutan: 3 },
  { id: 'wilayah-d', kode: 'D', nama: 'Bodean Putuk', kategori: 'Dusun', keterangan: 'Wilayah Dusun Bodean Putuk', urutan: 4 },
  { id: 'wilayah-e', kode: 'E', nama: 'Bodean Krajan', kategori: 'Dusun', keterangan: 'Wilayah Dusun Bodean Krajan', urutan: 5 },
  { id: 'wilayah-f', kode: 'F', nama: 'Ngujung', kategori: 'Dusun', keterangan: 'Wilayah Dusun Ngujung', urutan: 6 },
  { id: 'wilayah-g', kode: 'G', nama: 'Wonosari', kategori: 'Dusun', keterangan: 'Wilayah Dusun Wonosari', urutan: 7 },
  { id: 'wilayah-h', kode: 'H', nama: 'Wilayah Yayasan Miftahul Huda', kategori: 'Lembaga Khusus', keterangan: 'Kelompok lembaga khusus', urutan: 8 },
  { id: 'wilayah-i', kode: 'I', nama: "Wilayah TPQ Al-Azkiya'", kategori: 'Lembaga Khusus', keterangan: 'Kelompok lembaga khusus', urutan: 9 },
  { id: 'wilayah-j', kode: 'J', nama: "Wilayah TPQ Darul Qur'an", kategori: 'Lembaga Khusus', keterangan: 'Kelompok lembaga khusus', urutan: 10 },
];

export const DEFAULT_SETTINGS: AppSettings = {
  namaOrganisasi: 'UPZIS / LAZISNU Ranting Desa Toyomarto',
  alamatSekretariat: 'Desa Toyomarto, Kec. Singosari, Kab. Malang',
  tahunHijriah: '1448 H',
  tahunMasehi: '2026',
  namaKetuaTanfidziyah: '',
  namaKetuaLazisnu: '',
  seeded: false,
};

export function computeAmilStatus(hadir: boolean, sudahBaiat: boolean): StatusAmilSyari {
  if (hadir && sudahBaiat) return "AMIL SYAR'I";
  if (hadir && !sudahBaiat) return 'Menunggu Baiat';
  if (!hadir && sudahBaiat) return 'Baiat Selesai, Kehadiran Belum Terpenuhi';
  return 'Belum Memenuhi Syarat';
}

export function getRoleLabel(role: string): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'OPERATOR_WILAYAH':
      return 'Operator Wilayah';
    case 'VIEWER':
      return 'Viewer';
    default:
      return role;
  }
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return cleaned.slice(0, 120) || `id-${Date.now()}`;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}-${Date.now().toString(36)}-${rand}`);
}

export function clampStr(val: string | undefined | null, max: number): string {
  if (!val) return '';
  return String(val).trim().slice(0, max);
}

export function formatTanggalIndo(isoDate: string | undefined | null): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  if (Number.isNaN(m) || Number.isNaN(d) || m < 0 || m > 11) return isoDate;
  return `${d} ${bulan[m]} ${parts[0]}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const DEFAULT_ADMIN_SALT = 'lazisnu-toyomarto-v1:';
// Precomputed SHA-256 of "lazisnu-toyomarto-v1:admin123" is verified via sha256Hex at runtime
export async function verifyPassword(plain: string, salt: string, expectedHash: string): Promise<boolean> {
  const h = await sha256Hex(`${salt}${plain}`);
  return h === expectedHash;
}
