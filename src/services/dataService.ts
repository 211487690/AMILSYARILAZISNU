import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  clampStr,
  DEFAULT_SETTINGS,
  generateSafeId,
  sanitizeId,
} from '../lib/constants';
import { buildInitialToyomartoDataset } from '../lib/initialToyomartoData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AktivitasLog,
  AppSettings,
  AppUser,
  AuthSession,
  BaiatRecord,
  JabatanType,
  KehadiranRecord,
  KeanggotaanLembaga,
  Lembaga,
  LembagaKategori,
  Personel,
  Wilayah,
  WilayahKategori,
  WorkspaceSnapshotData,
} from '../types/models';
import { loadLocalWorkspaceData, saveLocalWorkspaceData } from './localStore';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function logActivity(
  session: AuthSession,
  aksi: string,
  entitas: string,
  targetId: string,
  detail: string,
): Promise<void> {
  const id = generateSafeId('log');
  const entry: AktivitasLog = {
    id,
    aktorNama: clampStr(session.user.namaLengkap, 120) || 'System',
    aktorRole: clampStr(session.user.role, 40) || 'VIEWER',
    aksi: clampStr(aksi, 80),
    entitas: clampStr(entitas, 60),
    targetId: clampStr(targetId, 128),
    detail: clampStr(detail, 500),
    createdAt: new Date().toISOString(),
    createdBy: session.firebaseUid || session.user.id || 'local-user',
  };

  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      await setDoc(doc(db, 'aktivitas_log', id), {
        aktorNama: entry.aktorNama,
        aktorRole: entry.aktorRole,
        aksi: entry.aksi,
        entitas: entry.entitas,
        targetId: entry.targetId,
        detail: entry.detail,
        createdAt: serverTimestamp(),
        createdBy: session.firebaseUid,
      });
    } catch (err) {
      // Do not break primary action if log write fails
      console.warn('Gagal mencatat log aktivitas ke Firestore:', err);
    }
    return;
  }

  const data = loadLocalWorkspaceData();
  data.logs = [entry, ...data.logs].slice(0, 300);
  saveLocalWorkspaceData(data);
}

export async function fetchAllWorkspaceData(session: AuthSession): Promise<WorkspaceSnapshotData> {
  if (session.mode !== 'firestore') {
    return loadLocalWorkspaceData();
  }

  const [wilayahSnap, lembagaSnap, personelSnap, keanggotaanSnap, kehadiranSnap, baiatSnap, logsSnap, metaSnap] =
    await Promise.all([
      getDocs(query(collection(db, 'wilayah'), limit(100))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'wilayah'),
      ),
      getDocs(query(collection(db, 'lembaga'), limit(500))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'lembaga'),
      ),
      getDocs(query(collection(db, 'personel'), limit(1000))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'personel'),
      ),
      getDocs(query(collection(db, 'keanggotaan_lembaga'), limit(2000))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'keanggotaan_lembaga'),
      ),
      getDocs(query(collection(db, 'kehadiran'), limit(1000))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'kehadiran'),
      ),
      getDocs(query(collection(db, 'baiat'), limit(1000))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'baiat'),
      ),
      getDocs(query(collection(db, 'aktivitas_log'), limit(150))).catch((e) =>
        handleFirestoreError(e, OperationType.LIST, 'aktivitas_log'),
      ),
      getDoc(doc(db, 'meta', 'settings')).catch((e) =>
        handleFirestoreError(e, OperationType.GET, 'meta/settings'),
      ),
    ]);

  const wilayah: Wilayah[] = wilayahSnap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        kode: String(x.kode || ''),
        nama: String(x.nama || ''),
        kategori: (x.kategori === 'Lembaga Khusus' ? 'Lembaga Khusus' : 'Dusun') as WilayahKategori,
        keterangan: String(x.keterangan || ''),
        urutan: typeof x.urutan === 'number' ? x.urutan : 99,
        createdAt: tsToIso(x.createdAt),
        updatedAt: tsToIso(x.updatedAt),
        createdBy: String(x.createdBy || ''),
      };
    })
    .sort((a, b) => a.urutan - b.urutan || a.kode.localeCompare(b.kode));

  const lembaga: Lembaga[] = lembagaSnap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        nama: String(x.nama || ''),
        wilayahId: String(x.wilayahId || ''),
        kategori: (x.kategori || 'Lembaga Lainnya') as LembagaKategori,
        alamat: String(x.alamat || ''),
        catatan: String(x.catatan || ''),
        createdAt: tsToIso(x.createdAt),
        updatedAt: tsToIso(x.updatedAt),
        createdBy: String(x.createdBy || ''),
      };
    })
    .sort((a, b) => a.nama.localeCompare(b.nama));

  const personel: Personel[] = personelSnap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        kodeId: String(x.kodeId || d.id),
        namaLengkap: String(x.namaLengkap || ''),
        gelar: String(x.gelar || ''),
        noHp: String(x.noHp || ''),
        catatan: String(x.catatan || ''),
        createdAt: tsToIso(x.createdAt),
        updatedAt: tsToIso(x.updatedAt),
        createdBy: String(x.createdBy || ''),
      };
    })
    .sort((a, b) => a.kodeId.localeCompare(b.kodeId));

  const keanggotaan: KeanggotaanLembaga[] = keanggotaanSnap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      personelId: String(x.personelId || ''),
      lembagaId: String(x.lembagaId || ''),
      wilayahId: String(x.wilayahId || ''),
      jabatan: (x.jabatan || 'Anggota') as JabatanType,
      createdAt: tsToIso(x.createdAt),
      updatedAt: tsToIso(x.updatedAt),
      createdBy: String(x.createdBy || ''),
    };
  });

  const kehadiran: Record<string, KehadiranRecord> = {};
  kehadiranSnap.docs.forEach((d) => {
    const x = d.data();
    kehadiran[d.id] = {
      personelId: String(x.personelId || d.id),
      hadir: Boolean(x.hadir),
      tanggal: String(x.tanggal || ''),
      keterangan: String(x.keterangan || ''),
      selfieDataUrl: typeof x.selfieDataUrl === 'string' ? x.selfieDataUrl : '',
      updatedAt: tsToIso(x.updatedAt),
      updatedBy: String(x.updatedBy || ''),
    };
  });

  const baiat: Record<string, BaiatRecord> = {};
  baiatSnap.docs.forEach((d) => {
    const x = d.data();
    baiat[d.id] = {
      personelId: String(x.personelId || d.id),
      sudahBaiat: Boolean(x.sudahBaiat),
      tanggal: String(x.tanggal || ''),
      keterangan: String(x.keterangan || ''),
      updatedAt: tsToIso(x.updatedAt),
      updatedBy: String(x.updatedBy || ''),
    };
  });

  const logs: AktivitasLog[] = logsSnap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        aktorNama: String(x.aktorNama || ''),
        aktorRole: String(x.aktorRole || ''),
        aksi: String(x.aksi || ''),
        entitas: String(x.entitas || ''),
        targetId: String(x.targetId || ''),
        detail: String(x.detail || ''),
        createdAt: tsToIso(x.createdAt),
        createdBy: String(x.createdBy || ''),
      };
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const settingsData = metaSnap.exists() ? metaSnap.data() : null;
  const settings: AppSettings = settingsData
    ? {
        namaOrganisasi: String(settingsData.namaOrganisasi || DEFAULT_SETTINGS.namaOrganisasi),
        alamatSekretariat: String(settingsData.alamatSekretariat || DEFAULT_SETTINGS.alamatSekretariat),
        tahunHijriah: String(settingsData.tahunHijriah || DEFAULT_SETTINGS.tahunHijriah),
        tahunMasehi: String(settingsData.tahunMasehi || DEFAULT_SETTINGS.tahunMasehi),
        namaKetuaTanfidziyah: String(settingsData.namaKetuaTanfidziyah || ''),
        namaKetuaLazisnu: String(settingsData.namaKetuaLazisnu || ''),
        seeded: Boolean(settingsData.seeded),
        updatedAt: tsToIso(settingsData.updatedAt),
        updatedBy: String(settingsData.updatedBy || ''),
      }
    : { ...DEFAULT_SETTINGS };

  return { wilayah, lembaga, personel, keanggotaan, kehadiran, baiat, logs, settings };
}

/**
 * Subscribe to real-time updates across workspace collections so every operator
 * sees changes automatically without manual refresh. Uses bounded limit() queries
 * and debounces reloads; never performs writes inside snapshot callbacks.
 */
export function subscribeWorkspaceChanges(onChange: () => void): () => void {
  let timer: number | null = null;
  const trigger = () => {
    if (timer !== null) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      onChange();
    }, 350);
  };

  const specs: Array<{ name: string; max: number }> = [
    { name: 'wilayah', max: 100 },
    { name: 'lembaga', max: 500 },
    { name: 'personel', max: 1000 },
    { name: 'keanggotaan_lembaga', max: 2000 },
    { name: 'kehadiran', max: 1000 },
    { name: 'baiat', max: 1000 },
    { name: 'aktivitas_log', max: 150 },
  ];

  const unsubs = specs.map(({ name, max }) => {
    let firstEmission = true;
    const q = query(collection(db, name), limit(max));
    return onSnapshot(
      q,
      () => {
        if (firstEmission) {
          firstEmission = false;
          return;
        }
        trigger();
      },
      (err) => {
        console.warn(`Listener Firestore ${name} terputus:`, err);
      },
    );
  });

  let firstMeta = true;
  const metaUnsub = onSnapshot(
    doc(db, 'meta', 'settings'),
    () => {
      if (firstMeta) {
        firstMeta = false;
        return;
      }
      trigger();
    },
    (err) => {
      console.warn('Listener Firestore meta/settings terputus:', err);
    },
  );
  unsubs.push(metaUnsub);

  return () => {
    if (timer !== null) window.clearTimeout(timer);
    unsubs.forEach((fn) => fn());
  };
}

export async function seedInitialWilayahToFirestore(session: AuthSession): Promise<void> {
  if (session.mode !== 'firestore' || !session.firebaseUid) return;
  try {
    const metaRef = doc(db, 'meta', 'settings');
    const [metaSnap, existingLembaga] = await Promise.all([
      getDoc(metaRef),
      getDocs(query(collection(db, 'lembaga'), limit(1))),
    ]);
    if (metaSnap.exists() && metaSnap.data().seeded === true && !existingLembaga.empty) {
      return;
    }
    const seed = buildInitialToyomartoDataset();
    await syncLocalDataToFirestore(session, seed);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'wilayah/seed');
  }
}

export async function syncLocalDataToFirestore(
  session: AuthSession,
  sourceData: WorkspaceSnapshotData,
): Promise<number> {
  if (session.mode !== 'firestore' || !session.firebaseUid) {
    throw new Error('Sambungkan akun Google Firebase terlebih dahulu untuk sinkronisasi ke Firestore.');
  }
  const uid = session.firebaseUid;
  let count = 0;

  type BatchOp = {
    type: 'set' | 'update';
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
  };

  const commitChunks = async (ops: BatchOp[]) => {
    for (let i = 0; i < ops.length; i += 350) {
      const batch = writeBatch(db);
      ops.slice(i, i + 350).forEach((op) => {
        if (op.type === 'set') batch.set(op.ref, op.data);
        else batch.update(op.ref, op.data);
      });
      await batch.commit();
      count += Math.min(350, ops.length - i);
    }
  };

  const fetchExistingIds = async (colName: string): Promise<Set<string>> => {
    const snap = await getDocs(query(collection(db, colName), limit(2000)));
    return new Set(snap.docs.map((d) => d.id));
  };

  try {
    // 1. Wilayah MUST be committed FIRST so lembaga creation passes exists() check
    const existingWilayah = await fetchExistingIds('wilayah');
    const wilayahOps: BatchOp[] = sourceData.wilayah.map((w) => {
      const id = sanitizeId(w.id);
      const mutable = {
        kode: sanitizeId(w.kode).slice(0, 16).toUpperCase() || 'X',
        nama: clampStr(w.nama, 120) || 'Wilayah',
        kategori: w.kategori === 'Lembaga Khusus' ? 'Lembaga Khusus' : 'Dusun',
        keterangan: clampStr(w.keterangan, 500),
        urutan: typeof w.urutan === 'number' && Number.isFinite(w.urutan) ? w.urutan : 1,
        updatedAt: serverTimestamp(),
      };
      if (existingWilayah.has(id)) {
        return { type: 'update', ref: doc(db, 'wilayah', id), data: mutable };
      }
      return {
        type: 'set',
        ref: doc(db, 'wilayah', id),
        data: { ...mutable, createdAt: serverTimestamp(), createdBy: uid },
      };
    });
    if (wilayahOps.length > 0) await commitChunks(wilayahOps);

    // 2. Lembaga
    const existingLembaga = await fetchExistingIds('lembaga');
    const lembagaOps: BatchOp[] = sourceData.lembaga.map((l) => {
      const id = sanitizeId(l.id);
      const mutable = {
        nama: clampStr(l.nama, 160),
        wilayahId: sanitizeId(l.wilayahId),
        kategori: l.kategori,
        alamat: clampStr(l.alamat, 300),
        catatan: clampStr(l.catatan, 500),
        updatedAt: serverTimestamp(),
      };
      if (existingLembaga.has(id)) {
        return { type: 'update', ref: doc(db, 'lembaga', id), data: mutable };
      }
      return {
        type: 'set',
        ref: doc(db, 'lembaga', id),
        data: { ...mutable, createdAt: serverTimestamp(), createdBy: uid },
      };
    });
    if (lembagaOps.length > 0) await commitChunks(lembagaOps);

    // 3. Personel & Keanggotaan
    const [existingPersonel, existingKeanggotaan] = await Promise.all([
      fetchExistingIds('personel'),
      fetchExistingIds('keanggotaan_lembaga'),
    ]);
    const personelOps: BatchOp[] = sourceData.personel.map((p) => {
      const id = sanitizeId(p.id);
      const mutable = {
        kodeId: sanitizeId(p.kodeId).slice(0, 32) || id,
        namaLengkap: clampStr(p.namaLengkap, 160),
        gelar: clampStr(p.gelar, 80),
        noHp: clampStr(p.noHp, 40),
        catatan: clampStr(p.catatan, 500),
        updatedAt: serverTimestamp(),
      };
      if (existingPersonel.has(id)) {
        return { type: 'update', ref: doc(db, 'personel', id), data: mutable };
      }
      return {
        type: 'set',
        ref: doc(db, 'personel', id),
        data: { ...mutable, createdAt: serverTimestamp(), createdBy: uid },
      };
    });
    const keanggotaanOps: BatchOp[] = sourceData.keanggotaan.map((k) => {
      const id = sanitizeId(k.id);
      const mutable = {
        personelId: sanitizeId(k.personelId),
        lembagaId: sanitizeId(k.lembagaId),
        wilayahId: sanitizeId(k.wilayahId),
        jabatan: k.jabatan,
        updatedAt: serverTimestamp(),
      };
      if (existingKeanggotaan.has(id)) {
        return { type: 'update', ref: doc(db, 'keanggotaan_lembaga', id), data: mutable };
      }
      return {
        type: 'set',
        ref: doc(db, 'keanggotaan_lembaga', id),
        data: { ...mutable, createdAt: serverTimestamp(), createdBy: uid },
      };
    });
    if (personelOps.length > 0) await commitChunks(personelOps);
    if (keanggotaanOps.length > 0) await commitChunks(keanggotaanOps);

    // 4. Kehadiran, Baiat, & Meta Settings
    const [existingKehadiran, existingBaiat, metaSnap] = await Promise.all([
      fetchExistingIds('kehadiran'),
      fetchExistingIds('baiat'),
      getDoc(doc(db, 'meta', 'settings')),
    ]);

    const checklistOps: BatchOp[] = [];
    Object.entries(sourceData.kehadiran).forEach(([pid, r]) => {
      const id = sanitizeId(pid);
      const validSelfie =
        typeof r.selfieDataUrl === 'string' &&
        r.selfieDataUrl.length <= 360000 &&
        (r.selfieDataUrl === '' ||
          (r.selfieDataUrl.startsWith('data:image/jpeg;base64,') &&
            /^[A-Za-z0-9+/=]+$/.test(r.selfieDataUrl.slice('data:image/jpeg;base64,'.length))))
          ? r.selfieDataUrl
          : undefined;
      const mutable: Record<string, unknown> = {
        hadir: Boolean(r.hadir),
        tanggal: clampStr(r.tanggal, 32),
        keterangan: clampStr(r.keterangan, 500),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      if (validSelfie !== undefined) {
        mutable.selfieDataUrl = validSelfie;
      }
      if (existingKehadiran.has(id)) {
        checklistOps.push({ type: 'update', ref: doc(db, 'kehadiran', id), data: mutable });
      } else {
        checklistOps.push({
          type: 'set',
          ref: doc(db, 'kehadiran', id),
          data: { personelId: id, ...mutable },
        });
      }
    });

    Object.entries(sourceData.baiat).forEach(([pid, r]) => {
      const id = sanitizeId(pid);
      const mutable = {
        sudahBaiat: Boolean(r.sudahBaiat),
        tanggal: clampStr(r.tanggal, 32),
        keterangan: clampStr(r.keterangan, 500),
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      };
      if (existingBaiat.has(id)) {
        checklistOps.push({ type: 'update', ref: doc(db, 'baiat', id), data: mutable });
      } else {
        checklistOps.push({
          type: 'set',
          ref: doc(db, 'baiat', id),
          data: { personelId: id, ...mutable },
        });
      }
    });

    const settingsPayload = {
      namaOrganisasi: clampStr(sourceData.settings.namaOrganisasi, 160),
      alamatSekretariat: clampStr(sourceData.settings.alamatSekretariat, 300),
      tahunHijriah: clampStr(sourceData.settings.tahunHijriah, 32),
      tahunMasehi: clampStr(sourceData.settings.tahunMasehi, 32),
      namaKetuaTanfidziyah: clampStr(sourceData.settings.namaKetuaTanfidziyah, 120),
      namaKetuaLazisnu: clampStr(sourceData.settings.namaKetuaLazisnu, 120),
      seeded: true,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    };
    checklistOps.push({
      type: metaSnap.exists() ? 'update' : 'set',
      ref: doc(db, 'meta', 'settings'),
      data: settingsPayload,
    });

    await commitChunks(checklistOps);
    await logActivity(session, 'SINKRONISASI', 'database', 'all', `Sinkronisasi ${count} dokumen ke Cloud Firestore`);
    return count;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sync');
  }
}

// ---------- WILAYAH CRUD ----------
export async function saveWilayah(
  session: AuthSession,
  input: Omit<Wilayah, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'> & { id?: string },
): Promise<string> {
  const isNew = !input.id;
  const id = input.id ? sanitizeId(input.id) : generateSafeId('wilayah');
  const kode = sanitizeId(input.kode).slice(0, 16).toUpperCase();
  const payload = {
    kode: kode || 'X',
    nama: clampStr(input.nama, 120),
    kategori: (input.kategori === 'Lembaga Khusus' ? 'Lembaga Khusus' : 'Dusun') as WilayahKategori,
    keterangan: clampStr(input.keterangan, 500),
    urutan: Number.isFinite(input.urutan) ? input.urutan : 99,
  };

  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      if (isNew) {
        await setDoc(doc(db, 'wilayah', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: session.firebaseUid,
        });
      } else {
        await updateDoc(doc(db, 'wilayah', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `wilayah/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    const now = new Date().toISOString();
    if (isNew) {
      data.wilayah.push({ id, ...payload, createdAt: now, updatedAt: now, createdBy: session.user.id });
    } else {
      data.wilayah = data.wilayah.map((w) => (w.id === id ? { ...w, ...payload, updatedAt: now } : w));
    }
    data.wilayah.sort((a, b) => a.urutan - b.urutan || a.kode.localeCompare(b.kode));
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, isNew ? 'TAMBAH' : 'UBAH', 'wilayah', id, `${isNew ? 'Menambah' : 'Mengubah'} wilayah ${payload.kode}. ${payload.nama}`);
  return id;
}

export async function removeWilayah(session: AuthSession, id: string, nama: string): Promise<void> {
  const safeId = sanitizeId(id);
  if (session.mode === 'firestore') {
    try {
      await deleteDoc(doc(db, 'wilayah', safeId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `wilayah/${safeId}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    data.wilayah = data.wilayah.filter((w) => w.id !== safeId);
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, 'HAPUS', 'wilayah', safeId, `Menghapus wilayah ${nama}`);
}

// ---------- LEMBAGA CRUD ----------
export async function saveLembaga(
  session: AuthSession,
  input: Omit<Lembaga, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'> & { id?: string },
  currentKeanggotaan?: KeanggotaanLembaga[],
): Promise<string> {
  const isNew = !input.id;
  const id = input.id ? sanitizeId(input.id) : generateSafeId('lembaga');
  const payload = {
    nama: clampStr(input.nama, 160),
    wilayahId: sanitizeId(input.wilayahId),
    kategori: input.kategori,
    alamat: clampStr(input.alamat, 300),
    catatan: clampStr(input.catatan, 500),
  };

  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      if (isNew) {
        await setDoc(doc(db, 'lembaga', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: session.firebaseUid,
        });
      } else {
        const batch = writeBatch(db);
        batch.update(doc(db, 'lembaga', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        // Keep wilayahId synced on linked keanggotaan when lembaga moves region
        if (currentKeanggotaan) {
          currentKeanggotaan
            .filter((k) => k.lembagaId === id && k.wilayahId !== payload.wilayahId)
            .forEach((k) => {
              batch.update(doc(db, 'keanggotaan_lembaga', k.id), {
                wilayahId: payload.wilayahId,
                updatedAt: serverTimestamp(),
              });
            });
        }
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `lembaga/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    const now = new Date().toISOString();
    if (isNew) {
      data.lembaga.push({ id, ...payload, createdAt: now, updatedAt: now, createdBy: session.user.id });
    } else {
      data.lembaga = data.lembaga.map((l) => (l.id === id ? { ...l, ...payload, updatedAt: now } : l));
      data.keanggotaan = data.keanggotaan.map((k) =>
        k.lembagaId === id ? { ...k, wilayahId: payload.wilayahId, updatedAt: now } : k,
      );
    }
    data.lembaga.sort((a, b) => a.nama.localeCompare(b.nama));
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, isNew ? 'TAMBAH' : 'UBAH', 'lembaga', id, `${isNew ? 'Menambah' : 'Mengubah'} lembaga ${payload.nama}`);
  return id;
}

export async function removeLembaga(session: AuthSession, id: string, nama: string): Promise<void> {
  const safeId = sanitizeId(id);
  if (session.mode === 'firestore') {
    try {
      const linkedSnap = await getDocs(
        query(collection(db, 'keanggotaan_lembaga'), where('lembagaId', '==', safeId), limit(1000)),
      );
      const batch = writeBatch(db);
      linkedSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'lembaga', safeId));
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `lembaga/${safeId}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    data.lembaga = data.lembaga.filter((l) => l.id !== safeId);
    data.keanggotaan = data.keanggotaan.filter((k) => k.lembagaId !== safeId);
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, 'HAPUS', 'lembaga', safeId, `Menghapus lembaga ${nama}`);
}

// ---------- PERSONEL & KEANGGOTAAN CRUD ----------
export function nextPersonelKodeId(existing: Personel[]): string {
  let maxNum = 0;
  existing.forEach((p) => {
    const match = p.kodeId.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return `PN-${String(maxNum + 1).padStart(4, '0')}`;
}

export async function savePersonel(
  session: AuthSession,
  input: {
    id?: string;
    kodeId: string;
    namaLengkap: string;
    gelar: string;
    noHp: string;
    catatan: string;
    // Optional initial membership when creating new
    lembagaId?: string;
    wilayahId?: string;
    jabatan?: JabatanType;
    // Optional edit of an existing keanggotaan record
    keanggotaanId?: string;
  },
): Promise<string> {
  const isNew = !input.id;
  const personelId = input.id ? sanitizeId(input.id) : generateSafeId('pn');
  const payload = {
    kodeId: sanitizeId(input.kodeId).slice(0, 32) || `PN-${Date.now().toString().slice(-4)}`,
    namaLengkap: clampStr(input.namaLengkap, 160),
    gelar: clampStr(input.gelar, 80),
    noHp: clampStr(input.noHp, 40),
    catatan: clampStr(input.catatan, 500),
  };

  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      const batch = writeBatch(db);
      if (isNew) {
        batch.set(doc(db, 'personel', personelId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: session.firebaseUid,
        });
        batch.set(doc(db, 'kehadiran', personelId), {
          personelId,
          hadir: false,
          tanggal: '',
          keterangan: '',
          updatedAt: serverTimestamp(),
          updatedBy: session.firebaseUid,
        });
        batch.set(doc(db, 'baiat', personelId), {
          personelId,
          sudahBaiat: false,
          tanggal: '',
          keterangan: '',
          updatedAt: serverTimestamp(),
          updatedBy: session.firebaseUid,
        });
        if (input.lembagaId && input.wilayahId && input.jabatan) {
          const keId = generateSafeId('kg');
          batch.set(doc(db, 'keanggotaan_lembaga', keId), {
            personelId,
            lembagaId: sanitizeId(input.lembagaId),
            wilayahId: sanitizeId(input.wilayahId),
            jabatan: input.jabatan,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            createdBy: session.firebaseUid,
          });
        }
      } else {
        batch.update(doc(db, 'personel', personelId), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        if (input.keanggotaanId && input.lembagaId && input.wilayahId && input.jabatan) {
          batch.update(doc(db, 'keanggotaan_lembaga', sanitizeId(input.keanggotaanId)), {
            lembagaId: sanitizeId(input.lembagaId),
            wilayahId: sanitizeId(input.wilayahId),
            jabatan: input.jabatan,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `personel/${personelId}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    const now = new Date().toISOString();
    if (isNew) {
      data.personel.push({ id: personelId, ...payload, createdAt: now, updatedAt: now, createdBy: session.user.id });
      data.kehadiran[personelId] = { personelId, hadir: false, tanggal: '', keterangan: '', updatedAt: now, updatedBy: session.user.id };
      data.baiat[personelId] = { personelId, sudahBaiat: false, tanggal: '', keterangan: '', updatedAt: now, updatedBy: session.user.id };
      if (input.lembagaId && input.wilayahId && input.jabatan) {
        data.keanggotaan.push({
          id: generateSafeId('kg'),
          personelId,
          lembagaId: sanitizeId(input.lembagaId),
          wilayahId: sanitizeId(input.wilayahId),
          jabatan: input.jabatan,
          createdAt: now,
          updatedAt: now,
          createdBy: session.user.id,
        });
      }
    } else {
      data.personel = data.personel.map((p) => (p.id === personelId ? { ...p, ...payload, updatedAt: now } : p));
      if (input.keanggotaanId && input.lembagaId && input.wilayahId && input.jabatan) {
        data.keanggotaan = data.keanggotaan.map((k) =>
          k.id === input.keanggotaanId
            ? {
                ...k,
                lembagaId: sanitizeId(input.lembagaId!),
                wilayahId: sanitizeId(input.wilayahId!),
                jabatan: input.jabatan!,
                updatedAt: now,
              }
            : k,
        );
      }
    }
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, isNew ? 'TAMBAH' : 'UBAH', 'personel', personelId, `${isNew ? 'Menambah' : 'Mengubah'} data pengurus ${payload.namaLengkap}`);
  return personelId;
}

export async function linkPersonelToLembaga(
  session: AuthSession,
  personelId: string,
  lembagaId: string,
  wilayahId: string,
  jabatan: JabatanType,
  personelNama: string,
  lembagaNama: string,
): Promise<string> {
  const id = generateSafeId('kg');
  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      await setDoc(doc(db, 'keanggotaan_lembaga', id), {
        personelId: sanitizeId(personelId),
        lembagaId: sanitizeId(lembagaId),
        wilayahId: sanitizeId(wilayahId),
        jabatan,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: session.firebaseUid,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `keanggotaan_lembaga/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    const now = new Date().toISOString();
    data.keanggotaan.push({
      id,
      personelId: sanitizeId(personelId),
      lembagaId: sanitizeId(lembagaId),
      wilayahId: sanitizeId(wilayahId),
      jabatan,
      createdAt: now,
      updatedAt: now,
      createdBy: session.user.id,
    });
    saveLocalWorkspaceData(data);
  }
  await logActivity(
    session,
    'KAITKAN',
    'keanggotaan_lembaga',
    id,
    `Mengaitkan ${personelNama} sebagai ${jabatan} di ${lembagaNama}`,
  );
  return id;
}

export async function updateKeanggotaan(
  session: AuthSession,
  keanggotaanId: string,
  updates: { lembagaId: string; wilayahId: string; jabatan: JabatanType },
): Promise<void> {
  const id = sanitizeId(keanggotaanId);
  if (session.mode === 'firestore') {
    try {
      await updateDoc(doc(db, 'keanggotaan_lembaga', id), {
        lembagaId: sanitizeId(updates.lembagaId),
        wilayahId: sanitizeId(updates.wilayahId),
        jabatan: updates.jabatan,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `keanggotaan_lembaga/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    const now = new Date().toISOString();
    data.keanggotaan = data.keanggotaan.map((k) =>
      k.id === id ? { ...k, ...updates, updatedAt: now } : k,
    );
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, 'UBAH', 'keanggotaan_lembaga', id, `Mengubah penugasan jabatan menjadi ${updates.jabatan}`);
}

export async function removeKeanggotaan(session: AuthSession, keanggotaanId: string, detail: string): Promise<void> {
  const id = sanitizeId(keanggotaanId);
  if (session.mode === 'firestore') {
    try {
      await deleteDoc(doc(db, 'keanggotaan_lembaga', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `keanggotaan_lembaga/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    data.keanggotaan = data.keanggotaan.filter((k) => k.id !== id);
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, 'LEPAS', 'keanggotaan_lembaga', id, detail);
}

export async function removePersonel(session: AuthSession, personelId: string, nama: string): Promise<void> {
  const id = sanitizeId(personelId);
  if (session.mode === 'firestore') {
    try {
      const linkedSnap = await getDocs(
        query(collection(db, 'keanggotaan_lembaga'), where('personelId', '==', id), limit(200)),
      );
      const batch = writeBatch(db);
      linkedSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'personel', id));
      batch.delete(doc(db, 'kehadiran', id));
      batch.delete(doc(db, 'baiat', id));
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `personel/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    data.personel = data.personel.filter((p) => p.id !== id);
    data.keanggotaan = data.keanggotaan.filter((k) => k.personelId !== id);
    delete data.kehadiran[id];
    delete data.baiat[id];
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, 'HAPUS', 'personel', id, `Menghapus data personel ${nama}`);
}

// ---------- KEHADIRAN & BAIAT ----------
export async function updateKehadiran(
  session: AuthSession,
  personelId: string,
  personelNama: string,
  hadir: boolean,
  tanggal: string,
  keterangan: string,
  selfieDataUrl?: string,
): Promise<void> {
  const id = sanitizeId(personelId);
  const sanitizedSelfie =
    selfieDataUrl === undefined
      ? undefined
      : selfieDataUrl === '' ||
          (selfieDataUrl.length <= 360000 &&
            selfieDataUrl.startsWith('data:image/jpeg;base64,') &&
            /^[A-Za-z0-9+/=]+$/.test(selfieDataUrl.slice('data:image/jpeg;base64,'.length)))
        ? selfieDataUrl
        : '';

  const payload = {
    personelId: id,
    hadir: Boolean(hadir),
    tanggal: clampStr(tanggal, 32),
    keterangan: clampStr(keterangan, 500),
  };

  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      const ref = doc(db, 'kehadiran', id);
      const snap = await getDoc(ref);
      const fields: Record<string, unknown> = {
        hadir: payload.hadir,
        tanggal: payload.tanggal,
        keterangan: payload.keterangan,
        updatedAt: serverTimestamp(),
        updatedBy: session.firebaseUid,
      };
      if (sanitizedSelfie !== undefined) {
        fields.selfieDataUrl = sanitizedSelfie;
      }
      if (snap.exists()) {
        await updateDoc(ref, fields);
      } else {
        await setDoc(ref, {
          personelId: id,
          ...fields,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `kehadiran/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    const prevSelfie = data.kehadiran[id]?.selfieDataUrl || '';
    data.kehadiran[id] = {
      ...payload,
      selfieDataUrl: sanitizedSelfie !== undefined ? sanitizedSelfie : prevSelfie,
      updatedAt: new Date().toISOString(),
      updatedBy: session.user.id,
    };
    saveLocalWorkspaceData(data);
  }
  await logActivity(
    session,
    'KEHADIRAN',
    'kehadiran',
    id,
    `${personelNama}: ${hadir ? 'Hadir' : 'Belum Hadir'}${sanitizedSelfie ? ' (dengan foto selfie)' : ''}${tanggal ? ` (${tanggal})` : ''}`,
  );
}

export async function updateBaiat(
  session: AuthSession,
  personelId: string,
  personelNama: string,
  sudahBaiat: boolean,
  tanggal: string,
  keterangan: string,
): Promise<void> {
  const id = sanitizeId(personelId);
  const payload = {
    personelId: id,
    sudahBaiat: Boolean(sudahBaiat),
    tanggal: clampStr(tanggal, 32),
    keterangan: clampStr(keterangan, 500),
  };

  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      const ref = doc(db, 'baiat', id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          sudahBaiat: payload.sudahBaiat,
          tanggal: payload.tanggal,
          keterangan: payload.keterangan,
          updatedAt: serverTimestamp(),
          updatedBy: session.firebaseUid,
        });
      } else {
        await setDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
          updatedBy: session.firebaseUid,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `baiat/${id}`);
    }
  } else {
    const data = loadLocalWorkspaceData();
    data.baiat[id] = {
      ...payload,
      updatedAt: new Date().toISOString(),
      updatedBy: session.user.id,
    };
    saveLocalWorkspaceData(data);
  }
  await logActivity(
    session,
    'BAIAT',
    'baiat',
    id,
    `${personelNama}: ${sudahBaiat ? 'Sudah Baiat' : 'Belum Baiat'}${tanggal ? ` (${tanggal})` : ''}`,
  );
}

// ---------- SETTINGS ----------
export async function saveSettings(session: AuthSession, settings: AppSettings): Promise<void> {
  const payload = {
    namaOrganisasi: clampStr(settings.namaOrganisasi, 160),
    alamatSekretariat: clampStr(settings.alamatSekretariat, 300),
    tahunHijriah: clampStr(settings.tahunHijriah, 32),
    tahunMasehi: clampStr(settings.tahunMasehi, 32),
    namaKetuaTanfidziyah: clampStr(settings.namaKetuaTanfidziyah, 120),
    namaKetuaLazisnu: clampStr(settings.namaKetuaLazisnu, 120),
    seeded: true,
  };

  if (session.mode === 'firestore' && session.firebaseUid) {
    try {
      const ref = doc(db, 'meta', 'settings');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
          updatedBy: session.firebaseUid,
        });
      } else {
        await setDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
          updatedBy: session.firebaseUid,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'meta/settings');
    }
  } else {
    const data = loadLocalWorkspaceData();
    data.settings = { ...payload, updatedAt: new Date().toISOString(), updatedBy: session.user.id };
    saveLocalWorkspaceData(data);
  }
  await logActivity(session, 'PENGATURAN', 'meta', 'settings', 'Memperbarui konfigurasi organisasi');
}

// ---------- FIRESTORE USERS MANAGEMENT (RBAC) ----------
export async function fetchFirestoreUsers(): Promise<AppUser[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        username: String(x.username || ''),
        namaLengkap: String(x.namaLengkap || ''),
        email: String(x.email || ''),
        role: x.role || 'VIEWER',
        wilayahIds: Array.isArray(x.wilayahIds) ? x.wilayahIds : [],
        active: Boolean(x.active),
        createdAt: tsToIso(x.createdAt),
        updatedAt: tsToIso(x.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function saveFirestoreUserRole(user: AppUser): Promise<void> {
  const id = sanitizeId(user.id);
  try {
    const ref = doc(db, 'users', id);
    const snap = await getDoc(ref);
    const payload = {
      username: clampStr(user.username, 64),
      namaLengkap: clampStr(user.namaLengkap, 120),
      email: clampStr(user.email, 160),
      role: user.role,
      wilayahIds: user.wilayahIds.slice(0, 20),
      active: Boolean(user.active),
    };
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${id}`);
  }
}

export async function deleteFirestoreUser(userId: string): Promise<void> {
  const id = sanitizeId(userId);
  try {
    await deleteDoc(doc(db, 'users', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${id}`);
  }
}

// ---------- CENTRALIZED APP ACCOUNTS (USERNAME + PASSWORD HASH) ----------
export async function fetchAppAccountsFromFirestore(): Promise<AppUser[]> {
  try {
    const snap = await getDocs(query(collection(db, 'app_accounts'), limit(100)));
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        username: String(x.username || ''),
        namaLengkap: String(x.namaLengkap || ''),
        email: String(x.email || ''),
        role: (x.role || 'VIEWER') as AppUser['role'],
        wilayahIds: Array.isArray(x.wilayahIds) ? x.wilayahIds.map(String) : [],
        active: Boolean(x.active),
        passwordHash: String(x.passwordHash || ''),
        createdAt: tsToIso(x.createdAt),
        updatedAt: tsToIso(x.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'app_accounts');
  }
}

export async function saveAppAccountToFirestore(account: AppUser): Promise<void> {
  const id = sanitizeId(account.id);
  const hash = clampStr(account.passwordHash || '', 128);
  if (hash.length < 32) {
    throw new Error('Hash password tidak valid untuk disimpan ke Firestore.');
  }
  const payload = {
    username: clampStr(account.username.toLowerCase(), 64),
    namaLengkap: clampStr(account.namaLengkap, 120),
    email: clampStr(account.email, 160),
    role: account.role,
    wilayahIds: (account.wilayahIds || []).slice(0, 20),
    active: Boolean(account.active),
    passwordHash: hash,
  };
  try {
    const ref = doc(db, 'app_accounts', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `app_accounts/${id}`);
  }
}

export async function deleteAppAccountFromFirestore(accountId: string): Promise<void> {
  const id = sanitizeId(accountId);
  try {
    await deleteDoc(doc(db, 'app_accounts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `app_accounts/${id}`);
  }
}
