export type RoleLevel = 'SUPER_ADMIN' | 'OPERATOR_WILAYAH' | 'VIEWER';

export type WilayahKategori = 'Dusun' | 'Lembaga Khusus';

export type LembagaKategori =
  | 'Masjid'
  | 'Mushola/Musholla'
  | 'TPQ'
  | 'Yayasan'
  | 'Lembaga Lainnya';

export type JabatanType = 'Ketua' | 'Sekretaris' | 'Bendahara' | 'Anggota';

export type StatusAmilSyari =
  | "AMIL SYAR'I"
  | 'Menunggu Baiat'
  | 'Baiat Selesai, Kehadiran Belum Terpenuhi'
  | 'Belum Memenuhi Syarat';

export interface Wilayah {
  id: string;
  kode: string;
  nama: string;
  kategori: WilayahKategori;
  keterangan: string;
  urutan: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface Lembaga {
  id: string;
  nama: string;
  wilayahId: string;
  kategori: LembagaKategori;
  alamat: string;
  catatan: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface Personel {
  id: string;
  kodeId: string;
  namaLengkap: string;
  gelar: string;
  noHp: string;
  catatan: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface KeanggotaanLembaga {
  id: string;
  personelId: string;
  lembagaId: string;
  wilayahId: string;
  jabatan: JabatanType;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface KehadiranRecord {
  personelId: string;
  hadir: boolean;
  tanggal: string;
  keterangan: string;
  selfieDataUrl?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface BaiatRecord {
  personelId: string;
  sudahBaiat: boolean;
  tanggal: string;
  keterangan: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface AppUser {
  id: string;
  username: string;
  namaLengkap: string;
  email: string;
  role: RoleLevel;
  wilayahIds: string[];
  active: boolean;
  passwordHash?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AktivitasLog {
  id: string;
  aktorNama: string;
  aktorRole: string;
  aksi: string;
  entitas: string;
  targetId: string;
  detail: string;
  createdAt?: string;
  createdBy?: string;
}

export interface AppSettings {
  namaOrganisasi: string;
  alamatSekretariat: string;
  tahunHijriah: string;
  tahunMasehi: string;
  namaKetuaTanfidziyah: string;
  namaKetuaLazisnu: string;
  seeded: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface WorkspaceSnapshotData {
  wilayah: Wilayah[];
  lembaga: Lembaga[];
  personel: Personel[];
  keanggotaan: KeanggotaanLembaga[];
  kehadiran: Record<string, KehadiranRecord>;
  baiat: Record<string, BaiatRecord>;
  logs: AktivitasLog[];
  settings: AppSettings;
}

export interface PersonelComputed extends Personel {
  kehadiran: KehadiranRecord;
  baiat: BaiatRecord;
  status: StatusAmilSyari;
  memberships: Array<{
    keanggotaanId: string;
    lembagaId: string;
    lembagaNama: string;
    lembagaKategori: LembagaKategori;
    wilayahId: string;
    wilayahKode: string;
    wilayahNama: string;
    jabatan: JabatanType;
  }>;
}

export interface MembershipRow {
  keanggotaanId: string;
  personelId: string;
  kodeId: string;
  namaLengkap: string;
  gelar: string;
  noHp: string;
  catatan: string;
  lembagaId: string;
  lembagaNama: string;
  lembagaKategori: LembagaKategori;
  wilayahId: string;
  wilayahKode: string;
  wilayahNama: string;
  jabatan: JabatanType;
  kehadiran: KehadiranRecord;
  baiat: BaiatRecord;
  status: StatusAmilSyari;
  totalLembagaDiikuti: number;
}

export type ActiveMenuKey =
  | 'dashboard'
  | 'wilayah'
  | 'lembaga'
  | 'pengurus'
  | 'kehadiran'
  | 'baiat'
  | 'amil'
  | 'rekapitulasi'
  | 'laporan'
  | 'pengaturan';

export type StorageMode = 'firestore' | 'local';

export interface AuthSession {
  user: AppUser;
  mode: StorageMode;
  firebaseUid?: string | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
