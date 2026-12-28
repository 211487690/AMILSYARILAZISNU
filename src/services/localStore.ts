import {
  DEFAULT_ADMIN_SALT,
  DEFAULT_SETTINGS,
  INITIAL_WILAYAH_SEED,
  sha256Hex,
} from '../lib/constants';
import { buildInitialToyomartoDataset, INITIAL_SEED_VERSION } from '../lib/initialToyomartoData';
import type {
  AktivitasLog,
  AppSettings,
  AppUser,
  BaiatRecord,
  KehadiranRecord,
  KeanggotaanLembaga,
  Lembaga,
  Personel,
  Wilayah,
  WorkspaceSnapshotData,
} from '../types/models';

const DATA_KEY = 'lazisnu_toyomarto_data_v1';
const SEED_VER_KEY = 'lazisnu_toyomarto_seed_ver';
const USERS_KEY = 'lazisnu_toyomarto_users_v1';

export function createEmptyWorkspaceData(seedFull = true): WorkspaceSnapshotData {
  if (seedFull) {
    return buildInitialToyomartoDataset();
  }
  const now = new Date().toISOString();
  return {
    wilayah: [],
    lembaga: [],
    personel: [],
    keanggotaan: [],
    kehadiran: {},
    baiat: {},
    logs: [],
    settings: { ...DEFAULT_SETTINGS, seeded: false, updatedAt: now, updatedBy: 'system' },
  };
}

export function resetLocalToToyomartoSeed(): WorkspaceSnapshotData {
  const initial = buildInitialToyomartoDataset();
  saveLocalWorkspaceData(initial);
  try {
    localStorage.setItem(SEED_VER_KEY, String(INITIAL_SEED_VERSION));
  } catch {
    // ignore
  }
  return initial;
}

export function loadLocalWorkspaceData(): WorkspaceSnapshotData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    const ver = localStorage.getItem(SEED_VER_KEY);
    if (!raw) {
      return resetLocalToToyomartoSeed();
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshotData>;
    const loadedLembaga = Array.isArray(parsed.lembaga) ? parsed.lembaga : [];
    const loadedPersonel = Array.isArray(parsed.personel) ? parsed.personel : [];

    // Upgrade older empty v1 store automatically so user immediately sees all Toyomarto data
    if (ver !== String(INITIAL_SEED_VERSION) && loadedLembaga.length === 0 && loadedPersonel.length === 0) {
      return resetLocalToToyomartoSeed();
    }

    return {
      wilayah: Array.isArray(parsed.wilayah) ? parsed.wilayah : INITIAL_WILAYAH_SEED,
      lembaga: loadedLembaga,
      personel: loadedPersonel,
      keanggotaan: Array.isArray(parsed.keanggotaan) ? parsed.keanggotaan : [],
      kehadiran: parsed.kehadiran && typeof parsed.kehadiran === 'object' ? parsed.kehadiran : {},
      baiat: parsed.baiat && typeof parsed.baiat === 'object' ? parsed.baiat : {},
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      settings: parsed.settings
        ? { ...DEFAULT_SETTINGS, ...parsed.settings }
        : { ...DEFAULT_SETTINGS, seeded: true },
    };
  } catch {
    return resetLocalToToyomartoSeed();
  }
}

export function saveLocalWorkspaceData(data: WorkspaceSnapshotData): void {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed saving local workspace data', err);
  }
}

export async function getDefaultAdminAccount(): Promise<AppUser> {
  const hash = await sha256Hex(`${DEFAULT_ADMIN_SALT}admin123`);
  const now = new Date().toISOString();
  return {
    id: 'local-admin',
    username: 'admin',
    namaLengkap: 'Administrator LAZISNU Toyomarto',
    email: 'admin@lazisnu-toyomarto.local',
    role: 'SUPER_ADMIN',
    wilayahIds: [],
    active: true,
    passwordHash: hash,
    createdAt: now,
    updatedAt: now,
  };
}

export async function loadLocalUsers(): Promise<AppUser[]> {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      const def = await getDefaultAdminAccount();
      saveLocalUsers([def]);
      return [def];
    }
    const parsed = JSON.parse(raw) as AppUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const def = await getDefaultAdminAccount();
      saveLocalUsers([def]);
      return [def];
    }
    const hasAdmin = parsed.some((u) => u.username.toLowerCase() === 'admin');
    if (!hasAdmin) {
      const def = await getDefaultAdminAccount();
      const next = [def, ...parsed];
      saveLocalUsers(next);
      return next;
    }
    return parsed;
  } catch {
    const def = await getDefaultAdminAccount();
    return [def];
  }
}

export function saveLocalUsers(users: AppUser[]): void {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (err) {
    console.error('Failed saving local users', err);
  }
}

export function buildJsonBackup(data: WorkspaceSnapshotData): string {
  return JSON.stringify(
    {
      app: "Manajemen Baiat Amil Syar'i LAZISNU Toyomarto",
      version: '1.0',
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2,
  );
}

export function parseJsonBackup(rawText: string): WorkspaceSnapshotData {
  const parsed = JSON.parse(rawText);
  const src = parsed?.data ?? parsed;
  if (!src || !Array.isArray(src.wilayah) || !Array.isArray(src.personel)) {
    throw new Error('Format file backup tidak valid. Pastikan file berasal dari fitur Backup aplikasi ini.');
  }
  const normalizeList = <T,>(val: unknown): T[] => (Array.isArray(val) ? (val as T[]) : []);
  const normalizeMap = <T,>(val: unknown): Record<string, T> =>
    val && typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, T>) : {};

  return {
    wilayah: normalizeList<Wilayah>(src.wilayah),
    lembaga: normalizeList<Lembaga>(src.lembaga),
    personel: normalizeList<Personel>(src.personel),
    keanggotaan: normalizeList<KeanggotaanLembaga>(src.keanggotaan),
    kehadiran: normalizeMap<KehadiranRecord>(src.kehadiran),
    baiat: normalizeMap<BaiatRecord>(src.baiat),
    logs: normalizeList<AktivitasLog>(src.logs),
    settings: src.settings
      ? ({ ...DEFAULT_SETTINGS, ...src.settings } as AppSettings)
      : { ...DEFAULT_SETTINGS, seeded: true },
  };
}
