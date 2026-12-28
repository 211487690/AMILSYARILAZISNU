import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Cloud, Menu, RefreshCw } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingSplash } from './components/LoadingSplash';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/StatusBadge';
import { ChecklistView } from './components/views/ChecklistView';
import { DashboardView } from './components/views/DashboardView';
import { LembagaView } from './components/views/LembagaView';
import { PengaturanView } from './components/views/PengaturanView';
import { PengurusView } from './components/views/PengurusView';
import { RekapLaporanView } from './components/views/RekapLaporanView';
import { WilayahView } from './components/views/WilayahView';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  BRAND_SEAL_PATH,
  computeAmilStatus,
  DEFAULT_SETTINGS,
  FOOTNOTE_TEXT,
  generateSafeId,
  getCustomLogoUrl,
  getRoleLabel,
  LEMBAGA_KATEGORI_LIST,
} from './lib/constants';
import { auth, db, googleProvider, testConnection } from './lib/firebase';
import {
  fetchAllWorkspaceData,
  linkPersonelToLembaga,
  nextPersonelKodeId,
  removeKeanggotaan,
  removeLembaga,
  removePersonel,
  removeWilayah,
  saveLembaga,
  savePersonel,
  saveSettings,
  saveWilayah,
  seedInitialWilayahToFirestore,
  subscribeWorkspaceChanges,
  syncLocalDataToFirestore,
  updateBaiat,
  updateKeanggotaan,
  updateKehadiran,
} from './services/dataService';
import { buildInitialToyomartoDataset } from './lib/initialToyomartoData';
import {
  createEmptyWorkspaceData,
  loadLocalWorkspaceData,
  resetLocalToToyomartoSeed,
  saveLocalWorkspaceData,
} from './services/localStore';
import type {
  ActiveMenuKey,
  AppSettings,
  AuthSession,
  JabatanType,
  LembagaKategori,
  MembershipRow,
  PersonelComputed,
  RoleLevel,
  ToastMessage,
  WilayahKategori,
  WorkspaceSnapshotData,
} from './types/models';
import type { ParsedImportRow } from './utils/exportUtils';

const MENU_TITLE: Record<ActiveMenuKey, string> = {
  dashboard: 'Dashboard',
  wilayah: 'Data Wilayah',
  lembaga: 'Data Lembaga',
  pengurus: 'Data Pengurus',
  kehadiran: 'Kehadiran',
  baiat: 'Pelaksanaan Baiat',
  amil: "Data Amil Syar'i",
  rekapitulasi: 'Rekapitulasi',
  laporan: 'Laporan',
  pengaturan: 'Pengaturan',
};

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [landingSplashDone, setLandingSplashDone] = useState(false);
  const [postLoginSplash, setPostLoginSplash] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [activeMenu, setActiveMenu] = useState<ActiveMenuKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoVersion, setLogoVersion] = useState(0);

  const [data, setData] = useState<WorkspaceSnapshotData>(() => createEmptyWorkspaceData(false));
  const [loadingData, setLoadingData] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const dataRef = useRef<WorkspaceSnapshotData>(data);
  const pendingGoogleSplashRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
  }, [activeMenu]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = generateSafeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadDataForSession = useCallback(
    async (activeSession: AuthSession, runSeed = false) => {
      setLoadingData(true);
      try {
        if (runSeed && activeSession.mode === 'firestore' && activeSession.user.role === 'SUPER_ADMIN') {
          await seedInitialWilayahToFirestore(activeSession);
        }
        const loaded = await fetchAllWorkspaceData(activeSession);
        setData(loaded);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat data database.';
        notify('error', msg);
      } finally {
        setLoadingData(false);
      }
    },
    [notify],
  );

  // Test Firestore connection on boot and observe Firebase Auth state
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      // Skip anonymous sessions so username-based logins retain their app role and profile
      if (fbUser && !fbUser.isAnonymous && fbUser.emailVerified) {
        const emailLower = (fbUser.email || '').toLowerCase();
        let role: RoleLevel = 'VIEWER';
        let wilayahIds: string[] = [];
        let namaLengkap = fbUser.displayName || fbUser.email || 'Pengguna';
        let username = emailLower.split('@')[0] || 'user';

        if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
          role = 'SUPER_ADMIN';
        } else {
          try {
            const userRef = doc(db, 'users', fbUser.uid);
            const snap = await getDoc(userRef);
            if (snap.exists()) {
              const u = snap.data();
              role = (u.role as RoleLevel) || 'VIEWER';
              wilayahIds = Array.isArray(u.wilayahIds) ? u.wilayahIds : [];
              namaLengkap = String(u.namaLengkap || namaLengkap);
              username = String(u.username || username);
            } else {
              // Auto-register as read-only VIEWER obeying Firestore security rules
              await setDoc(userRef, {
                username,
                namaLengkap,
                email: emailLower,
                role: 'VIEWER',
                wilayahIds: [],
                active: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (err) {
            console.warn('Profil Firestore belum dapat dibaca:', err);
          }
        }

        const fbSession: AuthSession = {
          user: {
            id: fbUser.uid,
            username,
            namaLengkap,
            email: emailLower,
            role,
            wilayahIds,
            active: true,
          },
          mode: 'firestore',
          firebaseUid: fbUser.uid,
        };
        setSession(fbSession);
        if (pendingGoogleSplashRef.current) {
          pendingGoogleSplashRef.current = false;
          setPostLoginSplash(true);
        }
        await loadDataForSession(fbSession, role === 'SUPER_ADMIN');
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadDataForSession]);

  // Real-time automatic Firestore sync across all connected operators
  useEffect(() => {
    if (!session || session.mode !== 'firestore' || !session.firebaseUid) return;
    const activeSession = session;
    const unsubscribe = subscribeWorkspaceChanges(() => {
      fetchAllWorkspaceData(activeSession)
        .then((fresh) => setData(fresh))
        .catch((err) => console.warn('Gagal menyinkronkan pembaruan real-time:', err));
    });
    return unsubscribe;
  }, [session?.mode, session?.firebaseUid]);

  const handleLocalLogin = async (localSession: AuthSession) => {
    setSession(localSession);
    setActiveMenu('dashboard');
    setPostLoginSplash(true);
    await loadDataForSession(localSession, false);
    notify('success', `Selamat datang, ${localSession.user.namaLengkap}.`);
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    pendingGoogleSplashRef.current = true;
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', 'Berhasil terhubung ke akun Google dan Cloud Firestore.');
    } catch (err) {
      pendingGoogleSplashRef.current = false;
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        notify('info', 'Login Google dibatalkan.');
      } else {
        notify('error', 'Gagal masuk dengan Google. Pastikan pop-up diizinkan browser.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogout = async () => {
    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
    }
    setSession(null);
    setPostLoginSplash(false);
    setData(createEmptyWorkspaceData(false));
    setActiveMenu('dashboard');
    notify('info', 'Anda telah keluar dari sistem.');
  };

  // Computed unique personel with individual Kehadiran, Baiat, and automatic Status Amil Syar'i
  const personelList = useMemo<PersonelComputed[]>(() => {
    const wilMap = new Map(data.wilayah.map((w) => [w.id, w]));
    const lemMap = new Map(data.lembaga.map((l) => [l.id, l]));

    return data.personel.map((p) => {
      const kehadiran = data.kehadiran[p.id] || {
        personelId: p.id,
        hadir: false,
        tanggal: '',
        keterangan: '',
      };
      const baiat = data.baiat[p.id] || {
        personelId: p.id,
        sudahBaiat: false,
        tanggal: '',
        keterangan: '',
      };
      const memberships = data.keanggotaan
        .filter((k) => k.personelId === p.id)
        .map((k) => {
          const lem = lemMap.get(k.lembagaId);
          const wil = wilMap.get(lem?.wilayahId || k.wilayahId);
          return {
            keanggotaanId: k.id,
            lembagaId: k.lembagaId,
            lembagaNama: lem?.nama || '(Lembaga dihapus)',
            lembagaKategori: lem?.kategori || 'Lembaga Lainnya',
            wilayahId: wil?.id || k.wilayahId,
            wilayahKode: wil?.kode || '-',
            wilayahNama: wil?.nama || '-',
            jabatan: k.jabatan,
          };
        });
      return {
        ...p,
        kehadiran,
        baiat,
        status: computeAmilStatus(kehadiran.hadir, baiat.sudahBaiat),
        memberships,
      };
    });
  }, [data]);

  // Flat rows per institution assignment for tables, Rekapitulasi, and reports
  const membershipRows = useMemo<MembershipRow[]>(() => {
    const pMap = new Map(personelList.map((p) => [p.id, p]));
    const rows: MembershipRow[] = [];
    personelList.forEach((p) => {
      const ref = pMap.get(p.id)!;
      if (p.memberships.length === 0) {
        // Keep unlinked personel visible so counts stay 100% synced across all menus
        rows.push({
          keanggotaanId: `unlinked-${p.id}`,
          personelId: p.id,
          kodeId: p.kodeId,
          namaLengkap: p.namaLengkap,
          gelar: p.gelar,
          noHp: p.noHp,
          catatan: p.catatan,
          lembagaId: '',
          lembagaNama: '(Belum ada lembaga)',
          lembagaKategori: 'Lembaga Lainnya',
          wilayahId: '',
          wilayahKode: '-',
          wilayahNama: 'Belum ditempatkan',
          jabatan: 'Anggota',
          kehadiran: ref.kehadiran,
          baiat: ref.baiat,
          status: ref.status,
          totalLembagaDiikuti: 0,
        });
        return;
      }
      p.memberships.forEach((m) => {
        rows.push({
          keanggotaanId: m.keanggotaanId,
          personelId: p.id,
          kodeId: p.kodeId,
          namaLengkap: p.namaLengkap,
          gelar: p.gelar,
          noHp: p.noHp,
          catatan: p.catatan,
          lembagaId: m.lembagaId,
          lembagaNama: m.lembagaNama,
          lembagaKategori: m.lembagaKategori,
          wilayahId: m.wilayahId,
          wilayahKode: m.wilayahKode,
          wilayahNama: m.wilayahNama,
          jabatan: m.jabatan,
          kehadiran: ref.kehadiran,
          baiat: ref.baiat,
          status: ref.status,
          totalLembagaDiikuti: ref.memberships.length,
        });
      });
    });
    return rows.sort(
      (a, b) =>
        a.wilayahKode.localeCompare(b.wilayahKode) ||
        a.lembagaNama.localeCompare(b.lembagaNama) ||
        a.namaLengkap.localeCompare(b.namaLengkap),
    );
  }, [personelList]);

  // ---------- Handlers ----------
  const formatActionError = (err: unknown, fallback: string): string => {
    const raw = err instanceof Error ? err.message : '';
    if (raw.includes('Missing or insufficient permissions')) {
      return 'Akses ditolak. Pastikan Anda masuk sebagai Super Admin Google untuk tindakan ini.';
    }
    return raw || fallback;
  };

  const handleSaveWilayah = async (input: {
    id?: string;
    kode: string;
    nama: string;
    kategori: WilayahKategori;
    keterangan: string;
    urutan: number;
  }) => {
    if (!session) return;
    try {
      await saveWilayah(session, input);
      await loadDataForSession(session);
      notify('success', `Wilayah ${input.kode}. ${input.nama} berhasil disimpan.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menyimpan data wilayah.'));
      throw err;
    }
  };

  const handleDeleteWilayah = async (id: string, nama: string) => {
    if (!session) return;
    try {
      await removeWilayah(session, id, nama);
      await loadDataForSession(session);
      notify('success', `Wilayah ${nama} berhasil dihapus.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menghapus wilayah.'));
    }
  };

  const handleSaveLembaga = async (input: {
    id?: string;
    nama: string;
    wilayahId: string;
    kategori: LembagaKategori;
    alamat: string;
    catatan: string;
  }) => {
    if (!session) return;
    try {
      await saveLembaga(session, input, dataRef.current.keanggotaan);
      await loadDataForSession(session);
      notify('success', `Data lembaga ${input.nama} berhasil disimpan.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menyimpan data lembaga.'));
      throw err;
    }
  };

  const handleDeleteLembaga = async (id: string, nama: string) => {
    if (!session) return;
    try {
      await removeLembaga(session, id, nama);
      await loadDataForSession(session);
      notify('success', `Lembaga ${nama} berhasil dihapus.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menghapus lembaga.'));
    }
  };

  const handleSavePersonel = async (input: {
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
  }) => {
    if (!session) return;
    try {
      const normalized = {
        ...input,
        keanggotaanId: input.keanggotaanId?.startsWith('unlinked-') ? undefined : input.keanggotaanId,
      };
      // If editing a previously unlinked personel and assigning a lembaga, link it explicitly
      if (normalized.id && !normalized.keanggotaanId && normalized.lembagaId && normalized.wilayahId && normalized.jabatan) {
        await savePersonel(session, { ...normalized, lembagaId: undefined, wilayahId: undefined, jabatan: undefined });
        const lemName = dataRef.current.lembaga.find((l) => l.id === normalized.lembagaId)?.nama || 'Lembaga';
        await linkPersonelToLembaga(
          session,
          normalized.id,
          normalized.lembagaId,
          normalized.wilayahId,
          normalized.jabatan,
          normalized.namaLengkap,
          lemName,
        );
      } else {
        await savePersonel(session, normalized);
      }
      await loadDataForSession(session);
      notify('success', `Data pengurus ${input.namaLengkap} berhasil disimpan.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menyimpan data pengurus.'));
      throw err;
    }
  };

  const handleLinkExisting = async (
    personelId: string,
    lembagaId: string,
    wilayahId: string,
    jabatan: JabatanType,
    personelNama: string,
    lembagaNama: string,
  ) => {
    if (!session) return;
    const duplicate = dataRef.current.keanggotaan.some(
      (k) => k.personelId === personelId && k.lembagaId === lembagaId,
    );
    if (duplicate) {
      notify('warning', `${personelNama} sudah terdaftar di ${lembagaNama}.`);
      return;
    }
    try {
      await linkPersonelToLembaga(session, personelId, lembagaId, wilayahId, jabatan, personelNama, lembagaNama);
      await loadDataForSession(session);
      notify('success', `${personelNama} berhasil dikaitkan ke ${lembagaNama}.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal mengaitkan pengurus ke lembaga.'));
      throw err;
    }
  };

  const handleUpdateKeanggotaan = async (
    keanggotaanId: string,
    lembagaId: string,
    wilayahId: string,
    jabatan: JabatanType,
    personelNama: string,
  ) => {
    if (!session) return;
    try {
      await updateKeanggotaan(session, keanggotaanId, { lembagaId, wilayahId, jabatan });
      await loadDataForSession(session);
      notify('success', `Jabatan ${personelNama} berhasil diubah menjadi ${jabatan}.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal memperbarui jabatan pengurus.'));
      throw err;
    }
  };

  const handleRemoveKeanggotaan = async (keanggotaanId: string, detail: string) => {
    if (!session) return;
    if (keanggotaanId.startsWith('unlinked-')) return;
    try {
      await removeKeanggotaan(session, keanggotaanId, detail);
      await loadDataForSession(session);
      notify('success', 'Penugasan lembaga berhasil dilepas.');
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal melepas penugasan lembaga.'));
    }
  };

  const handleRemovePersonel = async (personelId: string, nama: string) => {
    if (!session) return;
    try {
      await removePersonel(session, personelId, nama);
      await loadDataForSession(session);
      notify('success', `Data pengurus ${nama} berhasil dihapus.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menghapus data pengurus.'));
    }
  };

  const handleToggleKehadiran = async (
    personelId: string,
    nama: string,
    hadir: boolean,
    tanggal: string,
    ket: string,
    selfieDataUrl?: string,
  ) => {
    if (!session) return;
    setData((prev) => {
      const prevSelfie = prev.kehadiran[personelId]?.selfieDataUrl || '';
      const next = {
        ...prev,
        kehadiran: {
          ...prev.kehadiran,
          [personelId]: {
            personelId,
            hadir,
            tanggal,
            keterangan: ket,
            selfieDataUrl: selfieDataUrl !== undefined ? selfieDataUrl : prevSelfie,
          },
        },
      };
      dataRef.current = next;
      return next;
    });
    try {
      await updateKehadiran(session, personelId, nama, hadir, tanggal, ket, selfieDataUrl);
      const baiatStatus = dataRef.current.baiat[personelId]?.sudahBaiat || false;
      const newStatus = computeAmilStatus(hadir, baiatStatus);
      const selfieNote =
        selfieDataUrl === ''
          ? ' · Foto dihapus'
          : selfieDataUrl
            ? ' · Foto selfie tersimpan'
            : '';
      notify(
        'success',
        `${nama}: ${hadir ? 'Hadir' : 'Belum Hadir'}${selfieNote} · Status: ${newStatus}`,
      );
    } catch (err) {
      await loadDataForSession(session);
      notify('error', formatActionError(err, 'Gagal memperbarui kehadiran.'));
    }
  };

  const handleToggleBaiat = async (
    personelId: string,
    nama: string,
    sudahBaiat: boolean,
    tanggal: string,
    ket: string,
  ) => {
    if (!session) return;
    setData((prev) => {
      const next = {
        ...prev,
        baiat: {
          ...prev.baiat,
          [personelId]: {
            personelId,
            sudahBaiat,
            tanggal,
            keterangan: ket,
          },
        },
      };
      dataRef.current = next;
      return next;
    });
    try {
      await updateBaiat(session, personelId, nama, sudahBaiat, tanggal, ket);
      const hadirStatus = dataRef.current.kehadiran[personelId]?.hadir || false;
      const newStatus = computeAmilStatus(hadirStatus, sudahBaiat);
      notify(
        'success',
        `${nama}: ${sudahBaiat ? 'Sudah Baiat' : 'Belum Baiat'} · Status: ${newStatus}`,
      );
    } catch (err) {
      await loadDataForSession(session);
      notify('error', formatActionError(err, 'Gagal memperbarui baiat.'));
    }
  };

  const handleImportExcel = async (parsed: ParsedImportRow[]) => {
    if (!session) return;
    const validRows = parsed.filter((r) => !r.namaLengkap.toUpperCase().startsWith('CONTOH:'));
    if (validRows.length === 0) {
      notify('warning', 'Tidak ada baris valid ditemukan. Pastikan kolom Nama Lengkap dan Nama Lembaga terisi (hapus baris CONTOH).');
      return;
    }

    setLoadingData(true);
    try {
      let current = await fetchAllWorkspaceData(session);
      let importedCount = 0;

      for (const row of validRows) {
        // Match wilayah by kode or nama
        let wil = current.wilayah.find(
          (w) =>
            w.kode.toLowerCase() === row.kodeWilayah.toLowerCase() ||
            w.nama.toLowerCase() === row.kodeWilayah.toLowerCase(),
        );
        if (!wil) wil = current.wilayah[0];
        if (!wil) continue;

        // Find or create lembaga
        let lem = current.lembaga.find(
          (l) => l.nama.toLowerCase() === row.namaLembaga.toLowerCase() && l.wilayahId === wil!.id,
        );
        if (!lem) {
          const validKategori = LEMBAGA_KATEGORI_LIST.find(
            (k) => k.toLowerCase() === row.kategoriLembaga.toLowerCase(),
          ) || 'Lembaga Lainnya';
          const newLemId = await saveLembaga(session, {
            nama: row.namaLembaga,
            wilayahId: wil.id,
            kategori: validKategori,
            alamat: '',
            catatan: '',
          });
          lem = { id: newLemId, nama: row.namaLembaga, wilayahId: wil.id, kategori: validKategori, alamat: '', catatan: '' };
          current.lembaga.push(lem);
        }

        // Match existing personel within the SAME wilayah to avoid merging distinct people across dusun
        let person = current.personel.find(
          (p) =>
            p.namaLengkap.toLowerCase() === row.namaLengkap.toLowerCase() &&
            current.keanggotaan.some((k) => k.personelId === p.id && k.wilayahId === wil!.id),
        );
        if (!person) {
          const kodeId = nextPersonelKodeId(current.personel);
          const pid = await savePersonel(session, {
            kodeId,
            namaLengkap: row.namaLengkap,
            gelar: row.gelar,
            noHp: row.noHp,
            catatan: row.catatan,
            lembagaId: lem.id,
            wilayahId: wil.id,
            jabatan: row.jabatan,
          });
          person = { id: pid, kodeId, namaLengkap: row.namaLengkap, gelar: row.gelar, noHp: row.noHp, catatan: row.catatan };
          current.personel.push(person);
          current.keanggotaan.push({
            id: `kg-imp-${pid}-${lem.id}`,
            personelId: pid,
            lembagaId: lem.id,
            wilayahId: wil.id,
            jabatan: row.jabatan,
          });
        } else {
          const linked = current.keanggotaan.some(
            (k) => k.personelId === person!.id && k.lembagaId === lem!.id,
          );
          if (!linked) {
            const newKgId = await linkPersonelToLembaga(session, person.id, lem.id, wil.id, row.jabatan, person.namaLengkap, lem.nama);
            current.keanggotaan.push({
              id: newKgId,
              personelId: person.id,
              lembagaId: lem.id,
              wilayahId: wil.id,
              jabatan: row.jabatan,
            });
          }
        }

        if (row.hadir || row.tglHadir || row.ketHadir) {
          await updateKehadiran(session, person.id, person.namaLengkap, row.hadir, row.tglHadir, row.ketHadir);
        }
        if (row.sudahBaiat || row.tglBaiat || row.ketBaiat) {
          await updateBaiat(session, person.id, person.namaLengkap, row.sudahBaiat, row.tglBaiat, row.ketBaiat);
        }
        importedCount += 1;
      }

      await loadDataForSession(session);
      notify('success', `Berhasil mengimpor ${importedCount} baris data pengurus dari Excel.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal mengimpor file Excel.'));
    } finally {
      setLoadingData(false);
    }
  };

  const handleSaveSettings = async (nextSettings: AppSettings) => {
    if (!session) return;
    try {
      await saveSettings(session, nextSettings);
      await loadDataForSession(session);
      notify('success', 'Konfigurasi organisasi berhasil disimpan.');
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menyimpan konfigurasi organisasi.'));
    }
  };

  const handleRestoreBackup = async (restored: WorkspaceSnapshotData) => {
    if (!session) return;
    try {
      if (session.mode === 'firestore') {
        const synced = await syncLocalDataToFirestore(session, restored);
        await loadDataForSession(session);
        notify('success', `Restore berhasil: ${synced} dokumen ditulis ke Cloud Firestore.`);
      } else {
        saveLocalWorkspaceData(restored);
        setData(restored);
      }
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal memulihkan file backup.'));
    }
  };

  const handleSyncLocalToFirestore = async () => {
    if (!session || session.mode !== 'firestore') return;
    try {
      const localSnapshot = loadLocalWorkspaceData();
      const count = await syncLocalDataToFirestore(session, localSnapshot);
      await loadDataForSession(session);
      notify('success', `${count} dokumen berhasil disinkronkan ke Cloud Firestore.`);
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal menyinkronkan data lokal ke Firestore.'));
    }
  };

  const handleResetSeedData = async () => {
    if (!session) return;
    try {
      const freshSeed = buildInitialToyomartoDataset();
      if (session.mode === 'firestore') {
        const count = await syncLocalDataToFirestore(session, freshSeed);
        await loadDataForSession(session);
        notify('success', `Data awal Toyomarto (${count} dokumen) berhasil dimuat ulang ke Firestore.`);
      } else {
        const saved = resetLocalToToyomartoSeed();
        setData(saved);
        notify('success', `Data awal Toyomarto (${saved.wilayah.length} wilayah, ${saved.lembaga.length} lembaga, ${saved.personel.length} pengurus) berhasil dimuat ulang.`);
      }
    } catch (err) {
      notify('error', formatActionError(err, 'Gagal memuat ulang data awal Toyomarto.'));
    }
  };

  const activeLogoSrc = logoVersion >= 0 ? (getCustomLogoUrl() || BRAND_SEAL_PATH) : BRAND_SEAL_PATH;

  if (!landingSplashDone) {
    return (
      <LoadingSplash
        variant="landing"
        logoSrc={activeLogoSrc}
        ready={authReady}
        durationMs={3600}
        onComplete={() => setLandingSplashDone(true)}
      />
    );
  }

  if (!session) {
    return (
      <>
        <LoginPage
          onLocalLogin={handleLocalLogin}
          onGoogleLogin={handleGoogleLogin}
          googleLoading={googleLoading}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (postLoginSplash) {
    return (
      <LoadingSplash
        variant="post-login"
        logoSrc={activeLogoSrc}
        userName={session.user.namaLengkap}
        ready={!loadingData}
        durationMs={4000}
        onComplete={() => setPostLoginSplash(false)}
      />
    );
  }

  return (
    <div className="h-dvh overflow-hidden bg-[#F6F7F5] flex print:h-auto print:overflow-visible">
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        session={session}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        logoVersion={logoVersion}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden print:h-auto print:overflow-visible">
        {/* Static Top Header */}
        <header className="shrink-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-stone-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-stone-700 hover:bg-stone-100"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src={activeLogoSrc}
              alt="Logo LAZISNU"
              className="lg:hidden h-7 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-[#14231C] truncate">
                {MENU_TITLE[activeMenu]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {session.mode === 'local' ? (
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FBF6EA] border border-[#D4AF37]/60 text-[#6F551E] rounded-lg hover:bg-[#F5EBD1] whitespace-nowrap"
              >
                <Cloud className="w-3.5 h-3.5" />
                Hubungkan Firestore
              </button>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#064E3B] font-medium whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <Cloud className="w-3.5 h-3.5" />
                Cloud Firestore
              </span>
            )}
            <button
              type="button"
              onClick={() => loadDataForSession(session)}
              title="Muat ulang data"
              className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <div className="hidden md:block text-right border-l border-stone-200 pl-3">
              <p className="text-xs font-semibold text-[#14231C] truncate max-w-[160px]">
                {session.user.namaLengkap}
              </p>
              <p className="text-[11px] text-stone-500">{getRoleLabel(session.user.role)}</p>
            </div>
          </div>
        </header>

        {/* Scrollable Main Content Viewport */}
        <div
          ref={mainScrollRef}
          className="flex-1 overflow-y-auto overscroll-contain print:overflow-visible"
        >
          <main className="p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loadingData && data.wilayah.length === 0 ? (
            <div className="py-20 text-center text-stone-500 text-sm">
              Menyinkronkan data dari database...
            </div>
          ) : (
            <div key={activeMenu} className="anim-page">
              {activeMenu === 'dashboard' && (
                <DashboardView
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  personelList={personelList}
                  logs={data.logs}
                  onNavigate={setActiveMenu}
                />
              )}
              {activeMenu === 'wilayah' && (
                <WilayahView
                  session={session}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  personelList={personelList}
                  onSave={handleSaveWilayah}
                  onDelete={handleDeleteWilayah}
                />
              )}
              {activeMenu === 'lembaga' && (
                <LembagaView
                  session={session}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  keanggotaan={data.keanggotaan}
                  personelList={personelList}
                  onSave={handleSaveLembaga}
                  onDelete={handleDeleteLembaga}
                  onUpdateKeanggotaan={handleUpdateKeanggotaan}
                  onSavePersonel={handleSavePersonel}
                  onLinkExisting={handleLinkExisting}
                  onRemoveKeanggotaan={handleRemoveKeanggotaan}
                />
              )}
              {activeMenu === 'pengurus' && (
                <PengurusView
                  session={session}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  personelList={personelList}
                  rows={membershipRows}
                  onSavePersonel={handleSavePersonel}
                  onLinkExisting={handleLinkExisting}
                  onRemoveKeanggotaan={handleRemoveKeanggotaan}
                  onRemovePersonel={handleRemovePersonel}
                  onToggleKehadiran={handleToggleKehadiran}
                  onToggleBaiat={handleToggleBaiat}
                  onImportExcel={handleImportExcel}
                />
              )}
              {activeMenu === 'kehadiran' && (
                <ChecklistView
                  mode="kehadiran"
                  session={session}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  personelList={personelList}
                  onSaveKehadiran={handleToggleKehadiran}
                  onSaveBaiat={handleToggleBaiat}
                />
              )}
              {activeMenu === 'baiat' && (
                <ChecklistView
                  mode="baiat"
                  session={session}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  personelList={personelList}
                  onSaveKehadiran={handleToggleKehadiran}
                  onSaveBaiat={handleToggleBaiat}
                />
              )}
              {activeMenu === 'amil' && (
                <ChecklistView
                  mode="amil"
                  session={session}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  personelList={personelList}
                  onSaveKehadiran={handleToggleKehadiran}
                  onSaveBaiat={handleToggleBaiat}
                />
              )}
              {activeMenu === 'rekapitulasi' && (
                <RekapLaporanView
                  mode="rekapitulasi"
                  settings={data.settings || DEFAULT_SETTINGS}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  rows={membershipRows}
                />
              )}
              {activeMenu === 'laporan' && (
                <RekapLaporanView
                  mode="laporan"
                  settings={data.settings || DEFAULT_SETTINGS}
                  wilayah={data.wilayah}
                  lembaga={data.lembaga}
                  rows={membershipRows}
                />
              )}
              {activeMenu === 'pengaturan' && (
                <PengaturanView
                  session={session}
                  settings={data.settings || DEFAULT_SETTINGS}
                  wilayah={data.wilayah}
                  workspaceData={data}
                  onSaveSettings={handleSaveSettings}
                  onRestoreBackup={handleRestoreBackup}
                  onResetSeedData={handleResetSeedData}
                  onSyncLocalToFirestore={handleSyncLocalToFirestore}
                  onConnectGoogle={handleGoogleLogin}
                  onLogoUpdated={() => setLogoVersion((v) => v + 1)}
                  onNotify={notify}
                />
              )}
            </div>
          )}
          </main>
        </div>

        {/* Static Global Footer with required footnote */}
        <footer className="shrink-0 z-20 border-t border-stone-200 bg-white px-4 sm:px-6 lg:px-8 py-3.5 text-xs text-stone-500 flex flex-col sm:flex-row items-center justify-between gap-1.5 no-print">
          <span>{FOOTNOTE_TEXT}</span>
          <span>Manajemen Baiat Amil Syar&apos;i · LAZISNU Desa Toyomarto</span>
        </footer>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
