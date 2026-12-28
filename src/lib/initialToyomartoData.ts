import type {
  BaiatRecord,
  JabatanType,
  KehadiranRecord,
  KeanggotaanLembaga,
  Lembaga,
  LembagaKategori,
  Personel,
  WorkspaceSnapshotData,
} from '../types/models';
import { DEFAULT_SETTINGS, INITIAL_WILAYAH_SEED } from './constants';

interface SeedMember {
  jabatan: JabatanType;
  nama: string;
  gelar?: string;
}

interface SeedInstitution {
  id: string;
  wilayahId: string;
  nama: string;
  kategori: LembagaKategori;
  members: SeedMember[];
}

const RAW_SEED_INSTITUTIONS: SeedInstitution[] = [
  // A. Sumberawan
  {
    id: 'lem-a-01',
    wilayahId: 'wilayah-a',
    nama: 'Masjid ASWAJA',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Gus', nama: 'Aminulloh' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Khoirul Anam' },
      { jabatan: 'Bendahara', gelar: 'Ust. H.', nama: 'Budiono' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: 'Moh. Yono' },
    ],
  },
  {
    id: 'lem-a-02',
    wilayahId: 'wilayah-a',
    nama: 'Musholah Nurul Ikhlas',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Namri' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Misbahul Munir' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Jiono' },
    ],
  },
  {
    id: 'lem-a-03',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Babul Khoirot',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Slamet-Arif Sujito' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Iwan' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Aji Slamet' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: 'Suwono' },
    ],
  },
  {
    id: 'lem-a-04',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Sunan Drajat',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Sukari' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Riamat' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Sutowijoyo' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: 'Wiyono' },
    ],
  },
  {
    id: 'lem-a-05',
    wilayahId: 'wilayah-a',
    nama: "Masjid Baitus Safa'ah",
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Jayadi' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Dika' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Abd Rokhim' },
      { jabatan: 'Anggota', nama: 'Supriyanto' },
      { jabatan: 'Anggota', nama: 'Suyono' },
      { jabatan: 'Anggota', nama: 'Riamin' },
    ],
  },
  {
    id: 'lem-a-06',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Sunan Kalijogo',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Raji' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Nurul Huda' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Muakim' },
    ],
  },
  {
    id: 'lem-a-07',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Sunan Muria',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Bambang' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Wildan' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Ediyanto' },
    ],
  },
  {
    id: 'lem-a-08',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Miftakhur Rohmah',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Ngatuji' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Anwar' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Tamu' },
      { jabatan: 'Anggota', gelar: 'P. Kyai.', nama: 'Paidi' },
    ],
  },
  {
    id: 'lem-a-09',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Misbahul Huda',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Sukadi' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Tohadi' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Sucipto' },
    ],
  },
  {
    id: 'lem-a-10',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Nurul Jannah',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Moh. Sahri' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Sugiono' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Darmaji' },
    ],
  },
  {
    id: 'lem-a-11',
    wilayahId: 'wilayah-a',
    nama: 'Mushola Nur Jannah',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: "Nur Ya'i" },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Nurkholis' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Didik' },
    ],
  },
  {
    id: 'lem-a-12',
    wilayahId: 'wilayah-a',
    nama: 'Yayasan Sunan Kalijogo',
    kategori: 'Yayasan',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'M. Ali Bisri' },
      { jabatan: 'Sekretaris', gelar: 'Ust. H.', nama: 'Hamdan Syakirin' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Anas Mutrofin' },
    ],
  },
  {
    id: 'lem-a-13',
    wilayahId: 'wilayah-a',
    nama: 'Musholla Darun Naja',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Nur Hilal' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Tasir' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Sugianto' },
    ],
  },

  // B. Glatik
  {
    id: 'lem-b-01',
    wilayahId: 'wilayah-b',
    nama: 'Masjid Nurul Hidayah',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Sulis' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Muhammad Habibi' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Jari' },
    ],
  },
  {
    id: 'lem-b-02',
    wilayahId: 'wilayah-b',
    nama: 'Mushola Barodatul Khoir',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Jari' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Didik Sugianto' },
    ],
  },
  {
    id: 'lem-b-03',
    wilayahId: 'wilayah-b',
    nama: 'Mushola Baitus Sholihin',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Imam Ghozali' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Khoirul Imam' },
    ],
  },
  {
    id: 'lem-b-04',
    wilayahId: 'wilayah-b',
    nama: 'Mushola Miftahur Rohmah 2',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', nama: 'Ahmad Muchtar Hasan' },
      { jabatan: 'Sekretaris', nama: 'M Zainul Rozikin' },
      { jabatan: 'Bendahara', nama: 'Sasi Ariwijaya' },
    ],
  },
  {
    id: 'lem-b-05',
    wilayahId: 'wilayah-b',
    nama: 'Mushola Darussalam',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', nama: 'Agus Slamet' },
      { jabatan: 'Sekretaris', nama: 'Wahyudi' },
    ],
  },
  {
    id: 'lem-b-06',
    wilayahId: 'wilayah-b',
    nama: 'Mushollah Nurul Iman',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'M. Aris' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'M. Shofani' },
    ],
  },
  {
    id: 'lem-b-07',
    wilayahId: 'wilayah-b',
    nama: 'Mushola Baitus Salam',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', nama: 'Moch. Hilmi' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Hariono' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Pendik' },
    ],
  },
  {
    id: 'lem-b-08',
    wilayahId: 'wilayah-b',
    nama: 'Mushola Nurul Ummah',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Haronoto' },
      { jabatan: 'Sekretaris', nama: 'Aida Musthofa' },
    ],
  },
  {
    id: 'lem-b-09',
    wilayahId: 'wilayah-b',
    nama: 'TPQ Miftahur Rohmah',
    kategori: 'TPQ',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Moh. Sukri' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'M. Robit Al-Fahmi' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Ahmad Harianto' },
    ],
  },

  // C. Petung Wulung
  {
    id: 'lem-c-01',
    wilayahId: 'wilayah-c',
    nama: 'Masjid Baiturrahim',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Aris' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Santiyok-Sali' },
      { jabatan: 'Bendahara', gelar: 'H.', nama: 'Hariono-Abd Alim' },
    ],
  },
  {
    id: 'lem-c-02',
    wilayahId: 'wilayah-c',
    nama: 'Mushola Al-Hidayah',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Suparman' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Satari' },
    ],
  },

  // D. Bodean Putuk
  {
    id: 'lem-d-01',
    wilayahId: 'wilayah-d',
    nama: 'Masjid Sabilul Muhtadin',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Sulaiman' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Arif' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Fitrianto' },
    ],
  },
  {
    id: 'lem-d-02',
    wilayahId: 'wilayah-d',
    nama: 'Mushola Darus Sholihin',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Muhammad Zainal Abidin' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Sarwadi' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Sugiono W' },
    ],
  },
  {
    id: 'lem-d-03',
    wilayahId: 'wilayah-d',
    nama: "Mushola Baitun Na'im",
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Safari' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Riamin' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Abdulloh' },
    ],
  },
  {
    id: 'lem-d-04',
    wilayahId: 'wilayah-d',
    nama: 'Mushola Babus Salam',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Khusnan' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Wateno' },
    ],
  },
  {
    id: 'lem-d-05',
    wilayahId: 'wilayah-d',
    nama: 'Mushola Al-Hidayah',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Tarimin' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Suwaji' },
      { jabatan: 'Bendahara', nama: 'Misbah' },
      { jabatan: 'Anggota', nama: 'Satari' },
    ],
  },
  {
    id: 'lem-d-06',
    wilayahId: 'wilayah-d',
    nama: 'Mushola Nurul Iman',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Kasil Effendi' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Riyanto' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Edi Selamat' },
    ],
  },
  {
    id: 'lem-d-07',
    wilayahId: 'wilayah-d',
    nama: 'Mushola Baitul Muklasin',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Fauzur Rohman' },
      { jabatan: 'Sekretaris', nama: 'Supadi' },
      { jabatan: 'Bendahara', nama: 'Abd Ghofur' },
    ],
  },

  // E. Bodean Krajan
  {
    id: 'lem-e-01',
    wilayahId: 'wilayah-e',
    nama: 'Masjid Al-Hidayah',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Muhammad Irfan' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Khusaeri' },
      { jabatan: 'Anggota', gelar: 'P.', nama: 'Misbahul Anwar' },
      { jabatan: 'Anggota', gelar: 'P.', nama: 'Ahmad Sidik' },
    ],
  },
  {
    id: 'lem-e-02',
    wilayahId: 'wilayah-e',
    nama: 'Masjid Ar-Rohman',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Asmari' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Syaifudin Zuhri' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Abd Rokhim' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: 'Nur Wahyudi' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: 'Nur Rohman' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: "Sama'i" },
    ],
  },
  {
    id: 'lem-e-03',
    wilayahId: 'wilayah-e',
    nama: 'Mushola Tanbihul Ghofilin',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Tarmuji' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Mariono' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Ahmadin' },
    ],
  },
  {
    id: 'lem-e-04',
    wilayahId: 'wilayah-e',
    nama: 'Mushola Baitul Mukminin',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'A. Rahmadi' },
      { jabatan: 'Sekretaris', nama: 'Misbakhul Anwar' },
      { jabatan: 'Bendahara', nama: 'Slamet' },
    ],
  },
  {
    id: 'lem-e-05',
    wilayahId: 'wilayah-e',
    nama: "Musholah Jam'iyyatul Istiqomah",
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'H.', nama: 'Syamsul Hadi' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Hendrik' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: 'Syamsul Hudin' },
      { jabatan: 'Anggota', gelar: 'Ust.', nama: 'Alif Rizaldi' },
    ],
  },

  // F. Ngujung
  {
    id: 'lem-f-01',
    wilayahId: 'wilayah-f',
    nama: 'Masjid Al-Ikhlas',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Idris' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Munthoha' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Ahmad Syamsuri' },
    ],
  },
  {
    id: 'lem-f-02',
    wilayahId: 'wilayah-f',
    nama: 'Mushola Al-Amin',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Giarto' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Asmari' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Yusuf' },
    ],
  },
  {
    id: 'lem-f-03',
    wilayahId: 'wilayah-f',
    nama: 'Mushola Babus Salam',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Sugianto' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Sugito' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Sholeh' },
    ],
  },
  {
    id: 'lem-f-04',
    wilayahId: 'wilayah-f',
    nama: 'Mushola Al-Ikhlas',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Ahmad Syamsuri' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Dadang' },
    ],
  },
  {
    id: 'lem-f-05',
    wilayahId: 'wilayah-f',
    nama: 'Mushola Al-Hikmah',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Ismadi' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'M Arifin' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Samsul Arifin' },
    ],
  },

  // G. Wonosari
  {
    id: 'lem-g-01',
    wilayahId: 'wilayah-g',
    nama: 'Masjid An-Nur',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Harianto' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Ahmad Prawoto' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Suparli' },
    ],
  },
  {
    id: 'lem-g-02',
    wilayahId: 'wilayah-g',
    nama: 'Masjid Ar-Rochim',
    kategori: 'Masjid',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Alimujid' },
      { jabatan: 'Sekretaris', nama: 'Amin Hartono' },
      { jabatan: 'Bendahara', nama: 'Jurianto' },
      { jabatan: 'Anggota', nama: 'Purwoto' },
    ],
  },
  {
    id: 'lem-g-03',
    wilayahId: 'wilayah-g',
    nama: 'Mushola Al-Husnah 2',
    kategori: 'Mushola/Musholla',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Sutomo' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Supriadi' },
      { jabatan: 'Bendahara', nama: 'Nuryadi' },
    ],
  },

  // H. Yayasan Miftahul Huda
  {
    id: 'lem-h-01',
    wilayahId: 'wilayah-h',
    nama: 'Yayasan Miftahul Huda',
    kategori: 'Yayasan',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Umar Zailani' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Nafis Jauhari' },
      { jabatan: 'Bendahara', gelar: 'Ust.', nama: 'Nuryasin' },
    ],
  },

  // I. TPQ Al-Azkiya'
  {
    id: 'lem-i-01',
    wilayahId: 'wilayah-i',
    nama: "TPQ Al-Azkiya'",
    kategori: 'TPQ',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Riyadi' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'M Sholehuddin' },
      { jabatan: 'Bendahara', nama: 'Robik' },
    ],
  },

  // J. TPQ Darul Qur'an (Petung Wulung)
  {
    id: 'lem-j-01',
    wilayahId: 'wilayah-j',
    nama: "TPQ Darul Qur'an (Petung Wulung)",
    kategori: 'TPQ',
    members: [
      { jabatan: 'Ketua', gelar: 'Ust.', nama: 'Junaedi' },
      { jabatan: 'Sekretaris', gelar: 'Ust.', nama: 'Santyok F' },
    ],
  },
];

export const INITIAL_SEED_VERSION = 2;

export function buildInitialToyomartoDataset(): WorkspaceSnapshotData {
  const now = new Date().toISOString();
  const wilayah = INITIAL_WILAYAH_SEED.map((w) => ({
    ...w,
    createdAt: now,
    updatedAt: now,
    createdBy: 'system',
  }));

  const lembaga: Lembaga[] = [];
  const personel: Personel[] = [];
  const keanggotaan: KeanggotaanLembaga[] = [];
  const kehadiran: Record<string, KehadiranRecord> = {};
  const baiat: Record<string, BaiatRecord> = {};

  // Deduplicate identical names within the same wilayah (e.g. Ust. Jari in Glatik, Ahmad Syamsuri in Ngujung)
  const personKeyMap = new Map<string, Personel>();
  let pnCounter = 1;
  let kgCounter = 1;

  RAW_SEED_INSTITUTIONS.forEach((inst) => {
    lembaga.push({
      id: inst.id,
      nama: inst.nama,
      wilayahId: inst.wilayahId,
      kategori: inst.kategori,
      alamat: '',
      catatan: '',
      createdAt: now,
      updatedAt: now,
      createdBy: 'system',
    });

    inst.members.forEach((m) => {
      const normalized = m.nama.trim().toLowerCase().replace(/\s+/g, ' ');
      const dedupKey = `${inst.wilayahId}:${normalized}`;
      let person = personKeyMap.get(dedupKey);
      if (!person) {
        const pid = `pn-${String(pnCounter).padStart(4, '0')}`;
        const kodeId = `PN-${String(pnCounter).padStart(4, '0')}`;
        pnCounter += 1;
        person = {
          id: pid,
          kodeId,
          namaLengkap: m.nama.trim(),
          gelar: (m.gelar || '').trim(),
          noHp: '',
          catatan: '',
          createdAt: now,
          updatedAt: now,
          createdBy: 'system',
        };
        personKeyMap.set(dedupKey, person);
        personel.push(person);
        kehadiran[pid] = {
          personelId: pid,
          hadir: false,
          tanggal: '',
          keterangan: '',
          updatedAt: now,
          updatedBy: 'system',
        };
        baiat[pid] = {
          personelId: pid,
          sudahBaiat: false,
          tanggal: '',
          keterangan: '',
          updatedAt: now,
          updatedBy: 'system',
        };
      } else if (!person.gelar && m.gelar) {
        person.gelar = m.gelar.trim();
      }

      keanggotaan.push({
        id: `kg-${String(kgCounter).padStart(4, '0')}`,
        personelId: person.id,
        lembagaId: inst.id,
        wilayahId: inst.wilayahId,
        jabatan: m.jabatan,
        createdAt: now,
        updatedAt: now,
        createdBy: 'system',
      });
      kgCounter += 1;
    });
  });

  return {
    wilayah,
    lembaga,
    personel,
    keanggotaan,
    kehadiran,
    baiat,
    logs: [
      {
        id: 'log-seed-init',
        aktorNama: 'Sistem Inisialisasi',
        aktorRole: 'SUPER_ADMIN',
        aksi: 'DATA AWAL',
        entitas: 'database',
        targetId: 'toyomarto-v2',
        detail: `Data awal ${wilayah.length} wilayah, ${lembaga.length} lembaga, dan ${personel.length} pengurus Desa Toyomarto berhasil dimuat.`,
        createdAt: now,
        createdBy: 'system',
      },
    ],
    settings: {
      ...DEFAULT_SETTINGS,
      seeded: true,
      updatedAt: now,
      updatedBy: 'system',
    },
  };
}
