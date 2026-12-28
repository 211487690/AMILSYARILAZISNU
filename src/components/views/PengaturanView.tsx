import React, { useEffect, useRef, useState } from 'react';
import {
  CloudUpload,
  Database,
  Download,
  Image as ImageIcon,
  KeyRound,
  Pencil,
  Plus,
  RefreshCcw,
  Save,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  BRAND_SEAL_PATH,
  DEFAULT_ADMIN_SALT,
  generateSafeId,
  getCustomLogoUrl,
  getRoleLabel,
  setCustomLogoUrl,
  sha256Hex,
} from '../../lib/constants';
import { auth, getFirebaseProjectInfo } from '../../lib/firebase';
import {
  buildJsonBackup,
  loadLocalUsers,
  parseJsonBackup,
  saveLocalUsers,
} from '../../services/localStore';
import {
  deleteAppAccountFromFirestore,
  deleteFirestoreUser,
  fetchAppAccountsFromFirestore,
  fetchFirestoreUsers,
  saveAppAccountToFirestore,
  saveFirestoreUserRole,
} from '../../services/dataService';
import type {
  AppSettings,
  AppUser,
  AuthSession,
  RoleLevel,
  Wilayah,
  WorkspaceSnapshotData,
} from '../../types/models';
import { ConfirmModal, ModalShell } from '../StatusBadge';

export function PengaturanView({
  session,
  settings,
  wilayah,
  workspaceData,
  onSaveSettings,
  onRestoreBackup,
  onResetSeedData,
  onSyncLocalToFirestore,
  onConnectGoogle,
  onLogoUpdated,
  onNotify,
}: {
  session: AuthSession;
  settings: AppSettings;
  wilayah: Wilayah[];
  workspaceData: WorkspaceSnapshotData;
  onSaveSettings: (s: AppSettings) => Promise<void>;
  onRestoreBackup: (data: WorkspaceSnapshotData) => Promise<void>;
  onResetSeedData: () => Promise<void>;
  onSyncLocalToFirestore: () => Promise<void>;
  onConnectGoogle: () => Promise<void>;
  onLogoUpdated: () => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
}) {
  const isSuperAdmin = session.user.role === 'SUPER_ADMIN';
  const isCloudSuperAdmin =
    isSuperAdmin &&
    session.mode === 'firestore' &&
    Boolean(auth.currentUser && !auth.currentUser.isAnonymous && auth.currentUser.emailVerified);
  const firebaseInfo = getFirebaseProjectInfo();
  const fileRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  const [formSettings, setFormSettings] = useState<AppSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Logo custom
  const [logoInputUrl, setLogoInputUrl] = useState(() => getCustomLogoUrl());
  const [logoPreview, setLogoPreview] = useState(() => getCustomLogoUrl() || BRAND_SEAL_PATH);

  // Manajemen Pengguna (Username & Password lokal + Firestore Role)
  const [localUsers, setLocalUsers] = useState<AppUser[]>([]);
  const [firestoreUsers, setFirestoreUsers] = useState<AppUser[]>([]);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [editingMode, setEditingMode] = useState<'local' | 'firestore'>('local');
  const [deleteUserTarget, setDeleteUserTarget] = useState<{ user: AppUser; mode: 'local' | 'firestore' } | null>(null);
  const [resetSeedConfirm, setResetSeedConfirm] = useState(false);
  const [resettingSeed, setResettingSeed] = useState(false);

  // Reset password modal
  const [pwUser, setPwUser] = useState<AppUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Form fields for Add/Edit user
  const [uUsername, setUUsername] = useState('');
  const [uNama, setUNama] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState<RoleLevel>('OPERATOR_WILAYAH');
  const [uWilayahIds, setUWilayahIds] = useState<string[]>([]);
  const [uActive, setUActive] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncingAccounts, setSyncingAccounts] = useState(false);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    let active = true;
    const loadUsers = async () => {
      const locals = await loadLocalUsers();
      if (session.mode === 'firestore') {
        try {
          const cloudAccounts = await fetchAppAccountsFromFirestore();
          const map = new Map(locals.map((u) => [u.username.toLowerCase(), u]));
          cloudAccounts.forEach((cu) => map.set(cu.username.toLowerCase(), cu));
          if (active) setLocalUsers(Array.from(map.values()));
        } catch {
          if (active) setLocalUsers(locals);
        }
        if (isCloudSuperAdmin) {
          fetchFirestoreUsers().then((list) => active && setFirestoreUsers(list)).catch(() => {});
        }
      } else if (active) {
        setLocalUsers(locals);
      }
    };
    loadUsers();
    return () => {
      active = false;
    };
  }, [isSuperAdmin, isCloudSuperAdmin, session.mode]);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings(formSettings);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      onNotify('warning', 'Ukuran logo maksimal 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl.startsWith('data:image/')) {
        setCustomLogoUrl(dataUrl);
        setLogoPreview(dataUrl);
        setLogoInputUrl('');
        onLogoUpdated();
        onNotify('success', 'Logo organisasi berhasil diperbarui.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveLogoUrl = () => {
    const trimmed = logoInputUrl.trim();
    if (!trimmed) {
      setCustomLogoUrl('');
      setLogoPreview(BRAND_SEAL_PATH);
      onLogoUpdated();
      onNotify('info', 'Logo dikembalikan ke logo default.');
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      onNotify('warning', 'Masukkan URL gambar langsung yang diawali https:// (PNG/JPG/SVG).');
      return;
    }
    setCustomLogoUrl(trimmed);
    setLogoPreview(trimmed);
    onLogoUpdated();
    onNotify('success', 'URL logo berhasil disimpan.');
  };

  const handleDownloadBackup = () => {
    const json = buildJsonBackup(workspaceData);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-amil-syari-toyomarto-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'File backup database JSON berhasil diunduh.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseJsonBackup(text);
      await onRestoreBackup(restored);
      onNotify('success', 'Database berhasil dipulihkan dari file backup.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal membaca file backup.');
    } finally {
      e.target.value = '';
    }
  };

  const openAddUser = (mode: 'local' | 'firestore') => {
    setEditingMode(mode);
    setEditingUser(null);
    setUUsername('');
    setUNama('');
    setUEmail('');
    setUPassword('');
    setURole('OPERATOR_WILAYAH');
    setUWilayahIds([]);
    setUActive(true);
    setUserModalOpen(true);
  };

  const openEditUser = (u: AppUser, mode: 'local' | 'firestore') => {
    setEditingMode(mode);
    setEditingUser(u);
    setUUsername(u.username);
    setUNama(u.namaLengkap);
    setUEmail(u.email);
    setUPassword('');
    setURole(u.role);
    setUWilayahIds(u.wilayahIds || []);
    setUActive(u.active);
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uUsername.trim() || !uNama.trim()) return;

    if (editingMode === 'firestore') {
      if (!uEmail.trim()) {
        onNotify('warning', 'Untuk akun Google Firestore, isi alamat Email Google pengguna.');
        return;
      }
      const userObj: AppUser = {
        id: editingUser?.id || generateSafeId('usr'),
        username: uUsername.trim(),
        namaLengkap: uNama.trim(),
        email: uEmail.trim().toLowerCase(),
        role: uRole,
        wilayahIds: uRole === 'OPERATOR_WILAYAH' ? uWilayahIds : [],
        active: uActive,
      };
      await saveFirestoreUserRole(userObj);
      setFirestoreUsers(await fetchFirestoreUsers());
      onNotify('success', `Pengguna Firestore ${userObj.namaLengkap} berhasil disimpan.`);
    } else {
      const existing = await loadLocalUsers();
      const map = new Map(existing.map((x) => [x.username.toLowerCase(), x]));
      localUsers.forEach((x) => map.set(x.username.toLowerCase(), x));
      const merged = Array.from(map.values());
      const unameClean = uUsername.trim().toLowerCase();
      if (!editingUser && merged.some((x) => x.username.toLowerCase() === unameClean)) {
        onNotify('warning', `Username "${unameClean}" sudah digunakan.`);
        return;
      }
      if (!editingUser && (!uPassword.trim() || uPassword.length < 6)) {
        onNotify('warning', 'Password minimal 6 karakter.');
        return;
      }

      let passwordHash = editingUser?.passwordHash;
      if (uPassword.trim()) {
        if (uPassword.length < 6) {
          onNotify('warning', 'Password minimal 6 karakter.');
          return;
        }
        passwordHash = await sha256Hex(`${DEFAULT_ADMIN_SALT}${uPassword}`);
      }

      const now = new Date().toISOString();
      const savedUser: AppUser = {
        id: editingUser?.id || generateSafeId('lusr'),
        username: editingUser?.username === 'admin' ? 'admin' : unameClean,
        namaLengkap: uNama.trim(),
        email: uEmail.trim() || `${unameClean}@lazisnu-toyomarto.local`,
        role: editingUser?.username === 'admin' ? 'SUPER_ADMIN' : uRole,
        wilayahIds: (editingUser?.username === 'admin' ? 'SUPER_ADMIN' : uRole) === 'OPERATOR_WILAYAH' ? uWilayahIds : [],
        active: editingUser?.username === 'admin' ? true : uActive,
        passwordHash,
        createdAt: editingUser?.createdAt || now,
        updatedAt: now,
      };

      const next = editingUser
        ? merged.map((x) => (x.id === editingUser.id ? savedUser : x))
        : [...merged, savedUser];
      saveLocalUsers(next);
      setLocalUsers(next);

      if (isCloudSuperAdmin && savedUser.passwordHash) {
        try {
          await saveAppAccountToFirestore(savedUser);
          onNotify('success', `Akun "${savedUser.username}" disimpan dan disinkronkan ke Cloud Firestore.`);
        } catch {
          onNotify('warning', `Akun "${savedUser.username}" tersimpan lokal, namun gagal sinkron ke Cloud.`);
        }
      } else {
        onNotify('success', `Akun login "${savedUser.username}" berhasil disimpan.`);
      }
    }
    setUserModalOpen(false);
  };

  const handleSyncAccountsToCloud = async () => {
    if (!isCloudSuperAdmin) return;
    setSyncingAccounts(true);
    try {
      const list = await loadLocalUsers();
      const map = new Map(localUsers.map((u) => [u.username.toLowerCase(), u]));
      list.forEach((u) => {
        if (!map.has(u.username.toLowerCase())) map.set(u.username.toLowerCase(), u);
      });
      const toSync = Array.from(map.values()).filter((u) => u.passwordHash && u.passwordHash.length >= 32);
      for (const acc of toSync) {
        await saveAppAccountToFirestore(acc);
      }
      const cloudAccounts = await fetchAppAccountsFromFirestore();
      setLocalUsers(cloudAccounts);
      onNotify('success', `${toSync.length} akun username berhasil disinkronkan ke Cloud Firestore.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal menyinkronkan akun ke Cloud.');
    } finally {
      setSyncingAccounts(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwUser) return;
    if (newPassword.length < 6) {
      onNotify('warning', 'Password baru minimal 6 karakter.');
      return;
    }
    const existing = await loadLocalUsers();
    const map = new Map(existing.map((u) => [u.username.toLowerCase(), u]));
    localUsers.forEach((u) => map.set(u.username.toLowerCase(), u));
    const hash = await sha256Hex(`${DEFAULT_ADMIN_SALT}${newPassword}`);
    const updatedTarget: AppUser = {
      ...pwUser,
      passwordHash: hash,
      updatedAt: new Date().toISOString(),
    };
    const next = Array.from(map.values()).map((u) => (u.id === pwUser.id ? updatedTarget : u));
    saveLocalUsers(next);
    setLocalUsers(next);

    if (isCloudSuperAdmin) {
      try {
        await saveAppAccountToFirestore(updatedTarget);
        onNotify('success', `Password "${pwUser.username}" diperbarui di lokal dan Cloud Firestore.`);
      } catch {
        onNotify('warning', `Password "${pwUser.username}" diperbarui lokal, gagal sinkron ke Cloud.`);
      }
    } else {
      onNotify('success', `Password untuk "${pwUser.username}" berhasil diperbarui.`);
    }
    setPwUser(null);
    setNewPassword('');
  };

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return;
    if (deleteUserTarget.user.username === 'admin') {
      onNotify('warning', 'Akun default admin tidak dapat dihapus.');
      setDeleteUserTarget(null);
      return;
    }
    if (deleteUserTarget.mode === 'firestore') {
      await deleteFirestoreUser(deleteUserTarget.user.id);
      setFirestoreUsers(await fetchFirestoreUsers());
    } else {
      const next = localUsers.filter((u) => u.id !== deleteUserTarget.user.id);
      saveLocalUsers(next);
      setLocalUsers(next);
      if (isCloudSuperAdmin) {
        await deleteAppAccountFromFirestore(deleteUserTarget.user.id).catch(() => {});
      }
    }
    onNotify('success', `Akun ${deleteUserTarget.user.namaLengkap} telah dihapus.`);
    setDeleteUserTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#14231C] tracking-tight">Pengaturan &amp; Sistem</h2>
        <p className="text-sm text-stone-600 mt-1">
          Kelola identitas organisasi, logo, akun login username &amp; password, koneksi Firestore, dan backup database.
        </p>
      </div>

      {/* Firebase Status Card */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#064E3B] flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#14231C]">
              Status Penyimpanan: {session.mode === 'firestore' ? 'Firebase Cloud Firestore Aktif' : 'Penyimpanan Lokal Browser'}
            </h3>
            <p className="text-xs text-stone-600 mt-1">
              Project ID: <span className="font-mono text-[#14231C]">{firebaseInfo.projectId}</span>
              <span className="mx-2 text-stone-300">·</span>
              Database: <span className="font-mono text-[#14231C]">{firebaseInfo.databaseId}</span>
            </p>
            <p className="text-[11px] text-emerald-800/90 mt-1.5">
              Agar operator yang login dengan username (tanpa email) otomatis tersinkron ke Firestore lintas perangkat, pastikan metode <strong>Anonymous</strong> aktif di Firebase Console &rarr; Authentication &rarr; Sign-in method.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {session.mode !== 'firestore' ? (
            <button
              type="button"
              onClick={onConnectGoogle}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#064E3B] text-white rounded-lg hover:bg-[#043927] whitespace-nowrap"
            >
              <CloudUpload className="w-4 h-4" />
              Hubungkan Google &amp; Firestore
            </button>
          ) : (
            isCloudSuperAdmin && (
              <button
                type="button"
                disabled={syncing}
                onClick={async () => {
                  setSyncing(true);
                  try {
                    await onSyncLocalToFirestore();
                  } finally {
                    setSyncing(false);
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#B8934A] text-white rounded-lg hover:bg-[#9B7A37] disabled:opacity-60 whitespace-nowrap"
              >
                <CloudUpload className="w-4 h-4" />
                {syncing ? 'Menyinkronkan...' : 'Unggah Data Lokal ke Firestore'}
              </button>
            )
          )}
        </div>
      </div>

      {/* Logo Custom */}
      <div className="bg-white border border-stone-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-44 h-20 rounded-xl border border-stone-200 bg-white px-3 py-2 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={logoPreview}
              alt="Pratinjau Logo"
              referrerPolicy="no-referrer"
              onError={() => setLogoPreview(BRAND_SEAL_PATH)}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex-1 space-y-3">
            <div>
              <h3 className="text-base font-semibold text-[#14231C]">Logo Organisasi (Login &amp; Sidebar)</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Unggah file logo resmi LAZISNU (PNG/JPG/SVG maks. 1 MB) atau tempel URL gambar langsung. Link Google Share perlu diunduh terlebih dahulu sebagai file gambar agar tampil stabil tanpa terblokir browser.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={logoFileRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                className="hidden"
                onChange={handleLogoFileChange}
              />
              <button
                type="button"
                onClick={() => logoFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#064E3B] text-white rounded-lg hover:bg-[#043927]"
              >
                <ImageIcon className="w-4 h-4" />
                Unggah File Logo
              </button>
              <input
                type="url"
                value={logoInputUrl}
                onChange={(e) => setLogoInputUrl(e.target.value)}
                placeholder="Atau URL gambar langsung https://..."
                className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-stone-300 rounded-lg"
              />
              <button
                type="button"
                onClick={handleSaveLogoUrl}
                className="px-3.5 py-2 text-xs font-medium bg-white border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50"
              >
                Terapkan URL
              </button>
              {getCustomLogoUrl() && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomLogoUrl('');
                    setLogoInputUrl('');
                    setLogoPreview(BRAND_SEAL_PATH);
                    onLogoUpdated();
                    onNotify('info', 'Logo dikembalikan ke bawaan.');
                  }}
                  className="px-3 py-2 text-xs text-rose-700 hover:bg-rose-50 rounded-lg"
                >
                  Reset Logo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Manajemen Pengguna Login Username & Password */}
      {isSuperAdmin && (
        <div className="bg-white border border-stone-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#14231C]">
                Manajemen Pengguna (Login Username &amp; Password)
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Tambah operator wilayah atau viewer yang dapat masuk menggunakan username dan password.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isCloudSuperAdmin && (
                <button
                  type="button"
                  disabled={syncingAccounts}
                  onClick={handleSyncAccountsToCloud}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#B8934A] text-white rounded-lg hover:bg-[#9B7A37] disabled:opacity-60 whitespace-nowrap"
                >
                  <CloudUpload className="w-4 h-4" />
                  {syncingAccounts ? 'Menyinkronkan...' : 'Sinkronkan Akun ke Cloud'}
                </button>
              )}
              <button
                type="button"
                onClick={() => openAddUser('local')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#064E3B] text-white rounded-lg hover:bg-[#043927] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Tambah Akun Username
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FBFBF9] border-b border-stone-200 text-xs font-semibold text-stone-600">
                <tr>
                  <th className="px-4 py-2.5">Username</th>
                  <th className="px-4 py-2.5">Nama Lengkap</th>
                  <th className="px-4 py-2.5">Level Akses</th>
                  <th className="px-4 py-2.5">Wilayah Tugas</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right w-32">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {localUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#064E3B]">{u.username}</td>
                    <td className="px-4 py-2.5 font-medium text-[#14231C]">{u.namaLengkap}</td>
                    <td className="px-4 py-2.5 text-xs font-medium text-stone-700">{getRoleLabel(u.role)}</td>
                    <td className="px-4 py-2.5 text-xs text-stone-600">
                      {u.role === 'SUPER_ADMIN'
                        ? 'Seluruh Wilayah'
                        : u.role === 'VIEWER'
                          ? 'Hanya Lihat'
                          : u.wilayahIds.length > 0
                            ? u.wilayahIds.map((wid) => wilayah.find((w) => w.id === wid)?.kode || wid).join(', ')
                            : 'Belum ditugaskan'}
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <span className={u.active ? 'text-[#064E3B] font-medium' : 'text-rose-700 font-medium'}>
                        {u.active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditUser(u, 'local')}
                          title="Edit pengguna"
                          className="p-1.5 rounded text-stone-600 hover:bg-emerald-50 hover:text-[#064E3B]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPwUser(u);
                            setNewPassword('');
                          }}
                          title="Ganti password"
                          className="p-1.5 rounded text-stone-600 hover:bg-amber-50 hover:text-amber-800"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        {u.username !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => setDeleteUserTarget({ user: u, mode: 'local' })}
                            title="Hapus akun"
                            className="p-1.5 rounded text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manajemen Pengguna Google Firestore (khusus Super Admin Google terverifikasi) */}
      {isCloudSuperAdmin && (
        <div className="bg-white border border-stone-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#14231C]">Hak Akses Akun Google (Cloud Firestore)</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Atur role bagi pengguna yang masuk menggunakan tombol Login Google.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAddUser('firestore')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#B8934A] text-white rounded-lg hover:bg-[#9B7A37] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tambah Akun Google
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FBFBF9] border-b border-stone-200 text-xs font-semibold text-stone-600">
                <tr>
                  <th className="px-4 py-2.5">Email Google</th>
                  <th className="px-4 py-2.5">Nama</th>
                  <th className="px-4 py-2.5">Level Akses</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right w-24">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {firestoreUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-xs text-stone-500">
                      <Users className="w-6 h-6 text-stone-300 mx-auto mb-1" />
                      Belum ada pengguna Google tambahan yang terdaftar.
                    </td>
                  </tr>
                ) : (
                  firestoreUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-2.5 font-mono text-xs text-[#14231C]">{u.email}</td>
                      <td className="px-4 py-2.5 font-medium text-[#14231C]">{u.namaLengkap}</td>
                      <td className="px-4 py-2.5 text-xs font-medium text-[#064E3B]">{getRoleLabel(u.role)}</td>
                      <td className="px-4 py-2.5 text-xs">{u.active ? 'Aktif' : 'Nonaktif'}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditUser(u, 'firestore')}
                            className="p-1.5 rounded text-stone-600 hover:bg-emerald-50 hover:text-[#064E3B]"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteUserTarget({ user: u, mode: 'firestore' })}
                            className="p-1.5 rounded text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Identitas Organisasi */}
      <div className="bg-white border border-stone-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-[#14231C] mb-1">Identitas Organisasi &amp; Kop Laporan</h3>
        <p className="text-xs text-stone-500 mb-5">Ditampilkan pada laporan resmi cetak dan ekspor PDF.</p>
        <form onSubmit={handleSaveOrg} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Nama Organisasi</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formSettings.namaOrganisasi}
                onChange={(e) => setFormSettings((s) => ({ ...s, namaOrganisasi: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg disabled:bg-stone-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Alamat Sekretariat</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formSettings.alamatSekretariat}
                onChange={(e) => setFormSettings((s) => ({ ...s, alamatSekretariat: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg disabled:bg-stone-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Tahun Hijriah</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formSettings.tahunHijriah}
                onChange={(e) => setFormSettings((s) => ({ ...s, tahunHijriah: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg disabled:bg-stone-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Tahun Masehi</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                value={formSettings.tahunMasehi}
                onChange={(e) => setFormSettings((s) => ({ ...s, tahunMasehi: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg disabled:bg-stone-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Ketua Tanfidziyah PRNU</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                placeholder="Kosongkan jika belum diisi"
                value={formSettings.namaKetuaTanfidziyah}
                onChange={(e) => setFormSettings((s) => ({ ...s, namaKetuaTanfidziyah: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg disabled:bg-stone-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Ketua LAZISNU</label>
              <input
                type="text"
                disabled={!isSuperAdmin}
                placeholder="Kosongkan jika belum diisi"
                value={formSettings.namaKetuaLazisnu}
                onChange={(e) => setFormSettings((s) => ({ ...s, namaKetuaLazisnu: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg disabled:bg-stone-50"
              />
            </div>
          </div>

          {isSuperAdmin && (
            <div className="pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#064E3B] text-white rounded-lg hover:bg-[#043927] disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingSettings ? 'Menyimpan...' : 'Simpan Konfigurasi'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Backup, Restore & Reset Data Awal */}
      <div className="bg-white border border-stone-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-[#14231C] mb-1">Backup, Restore &amp; Data Awal</h3>
        <p className="text-xs text-stone-500 mb-4">
          Unduh seluruh database dalam format JSON, pulihkan dari arsip backup, atau muat ulang data awal Desa Toyomarto (10 Wilayah, 47 Lembaga).
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#064E3B] text-white rounded-lg hover:bg-[#043927]"
          >
            <Download className="w-4 h-4" />
            Unduh Backup (.json)
          </button>
          {isSuperAdmin && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleRestoreFile}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-white border border-stone-300 text-[#14231C] rounded-lg hover:bg-stone-50"
              >
                <Upload className="w-4 h-4" />
                Restore Backup (.json)
              </button>
              <button
                type="button"
                onClick={() => setResetSeedConfirm(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-amber-50 border border-amber-300 text-amber-900 rounded-lg hover:bg-amber-100"
              >
                <RefreshCcw className="w-4 h-4" />
                Muat Ulang Data Awal Toyomarto
              </button>
            </>
          )}
        </div>
      </div>

      {/* Add / Edit User Modal */}
      <ModalShell
        open={userModalOpen}
        title={editingUser ? `Edit Pengguna: ${editingUser.username}` : editingMode === 'firestore' ? 'Tambah Akun Google Firestore' : 'Tambah Pengguna Username & Password'}
        subtitle={
          editingMode === 'firestore'
            ? 'Masukkan email Google pengguna agar terhubung dengan Firebase Authentication.'
            : 'Password disimpan secara aman menggunakan hash SHA-256.'
        }
        onClose={() => setUserModalOpen(false)}
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Username *</label>
              <input
                type="text"
                required
                disabled={editingUser?.username === 'admin'}
                value={uUsername}
                onChange={(e) => setUUsername(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg disabled:bg-stone-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={uNama}
                onChange={(e) => setUNama(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Email {editingMode === 'firestore' ? '*' : '(Opsional)'}
              </label>
              <input
                type="email"
                required={editingMode === 'firestore'}
                value={uEmail}
                onChange={(e) => setUEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
            </div>
            {editingMode === 'local' && (
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  {editingUser ? 'Password Baru (Kosongkan jika tetap)' : 'Password *'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={6}
                  value={uPassword}
                  onChange={(e) => setUPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Level Akses *</label>
              <select
                disabled={editingUser?.username === 'admin'}
                value={uRole}
                onChange={(e) => setURole(e.target.value as RoleLevel)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white disabled:bg-stone-100"
              >
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="OPERATOR_WILAYAH">Operator Wilayah</option>
                <option value="VIEWER">Viewer</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={editingUser?.username === 'admin'}
                  checked={uActive}
                  onChange={(e) => setUActive(e.target.checked)}
                  className="w-4 h-4 accent-[#064E3B]"
                />
                Akun Aktif
              </label>
            </div>
          </div>

          {uRole === 'OPERATOR_WILAYAH' && (
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-2">
                Pilih Wilayah yang Dikelola
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 border border-stone-200 rounded-lg bg-stone-50">
                {wilayah.map((w) => {
                  const checked = uWilayahIds.includes(w.id);
                  return (
                    <label key={w.id} className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) setUWilayahIds((prev) => [...prev, w.id]);
                          else setUWilayahIds((prev) => prev.filter((id) => id !== w.id));
                        }}
                        className="accent-[#064E3B]"
                      />
                      <span>{w.kode}. {w.nama}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#043927]"
            >
              Simpan Akun
            </button>
          </div>
        </form>
      </ModalShell>

      {/* Reset Password Modal */}
      <ModalShell
        open={Boolean(pwUser)}
        title="Ganti Password Pengguna"
        subtitle={pwUser ? `Username: ${pwUser.username} (${pwUser.namaLengkap})` : ''}
        maxWidth="max-w-md"
        onClose={() => setPwUser(null)}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Password Baru (min. 6 karakter)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
            />
          </div>
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setPwUser(null)}
              className="px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#064E3B] rounded-lg hover:bg-[#043927]"
            >
              Perbarui Password
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmModal
        open={Boolean(deleteUserTarget)}
        title="Hapus Akun Pengguna"
        message={
          deleteUserTarget
            ? `Hapus akun "${deleteUserTarget.user.namaLengkap}" (${deleteUserTarget.user.username}) dari sistem?`
            : ''
        }
        onCancel={() => setDeleteUserTarget(null)}
        onConfirm={handleDeleteUser}
      />

      <ConfirmModal
        open={resetSeedConfirm}
        title="Muat Ulang Data Awal Toyomarto"
        message="Tindakan ini akan memuat kembali 10 Wilayah (A–J), 47 Lembaga, dan seluruh daftar pengurus awal Desa Toyomarto. Disarankan unduh Backup JSON terlebih dahulu jika Anda sudah mengubah data."
        confirmLabel="Muat Ulang Data"
        danger={false}
        loading={resettingSeed}
        onCancel={() => setResetSeedConfirm(false)}
        onConfirm={async () => {
          setResettingSeed(true);
          try {
            await onResetSeedData();
            setResetSeedConfirm(false);
          } finally {
            setResettingSeed(false);
          }
        }}
      />
    </div>
  );
}
