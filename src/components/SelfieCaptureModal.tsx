import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, RotateCcw, Trash2, Upload } from 'lucide-react';
import { formatTanggalIndo, todayISO } from '../lib/constants';
import {
  captureVideoFrameTo3x4Jpeg,
  compressImageFileTo3x4Jpeg,
  estimateDataUrlKb,
  SELFIE_HEIGHT,
  SELFIE_WIDTH,
} from '../utils/selfieUtils';
import { ModalShell } from './StatusBadge';

export function SelfieCaptureModal({
  open,
  personelNama,
  subtitle,
  initialDate,
  initialSelfie,
  onClose,
  onSave,
}: {
  open: boolean;
  personelNama: string;
  subtitle?: string;
  initialDate: string;
  initialSelfie?: string;
  onClose: () => void;
  onSave: (result: { tanggal: string; selfieDataUrl: string }) => Promise<void>;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tanggal, setTanggal] = useState(initialDate || todayISO());
  const [preview, setPreview] = useState<string>(initialSelfie || '');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [startingCamera, setStartingCamera] = useState(false);
  const [saving, setSaving] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError('');
    setStartingCamera(true);
    stopCamera();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Browser tidak mendukung akses kamera langsung. Gunakan tombol Unggah / Kamera HP.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 480 },
          height: { ideal: 640 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Izin kamera belum aktif atau perangkat tidak memiliki kamera. Anda tetap bisa memakai tombol Unggah / Kamera HP di bawah.',
      );
    } finally {
      setStartingCamera(false);
    }
  }, [stopCamera]);

  useEffect(() => {
    if (open) {
      setTanggal(initialDate || todayISO());
      setPreview(initialSelfie || '');
      setCameraError('');
      if (!initialSelfie) {
        void startCamera();
      }
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [open, initialDate, initialSelfie, startCamera, stopCamera]);

  const handleCapture = () => {
    if (!videoRef.current) return;
    try {
      const dataUrl = captureVideoFrameTo3x4Jpeg(videoRef.current, true);
      setPreview(dataUrl);
      stopCamera();
      setCameraError('');
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Gagal mengambil foto.');
    }
  };

  const handleRetake = () => {
    setPreview('');
    void startCamera();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileTo3x4Jpeg(file);
      stopCamera();
      setPreview(compressed);
      setCameraError('');
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      e.target.value = '';
    }
  };

  const handleRemoveSelfie = async () => {
    setSaving(true);
    try {
      await onSave({ tanggal, selfieDataUrl: '' });
      stopCamera();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      await onSave({ tanggal: tanggal || todayISO(), selfieDataUrl: preview });
      stopCamera();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const sizeKb = estimateDataUrlKb(preview);

  return (
    <ModalShell
      open={open}
      title={`Presensi Selfie — ${personelNama}`}
      subtitle={
        subtitle ||
        `Foto otomatis dipotong & dikompresi rasio 3×4 (${SELFIE_WIDTH}×${SELFIE_HEIGHT} px) agar sangat hemat penyimpanan.`
      }
      maxWidth="max-w-md"
      onClose={() => {
        stopCamera();
        onClose();
      }}
    >
      <div className="space-y-4">
        {/* 3:4 Portrait Camera / Preview Frame */}
        <div className="flex flex-col items-center">
          <div className="relative w-52 aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#064E3B]/30 bg-stone-900 shadow-inner flex items-center justify-center">
            {preview ? (
              <img
                src={preview}
                alt={`Selfie ${personelNama}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover -scale-x-100 ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && (
                  <div className="p-4 text-center text-stone-300 space-y-2">
                    <Camera className="w-9 h-9 mx-auto text-stone-400" />
                    <p className="text-xs leading-snug">
                      {startingCamera ? 'Membuka kamera...' : 'Kamera belum aktif'}
                    </p>
                  </div>
                )}
                {cameraActive && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-[62%] h-[58%] rounded-[999px] border-2 border-dashed border-white/60 -mt-3" />
                  </div>
                )}
              </>
            )}
            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-medium text-white tabular-nums">
              3×4
            </span>
          </div>

          {preview ? (
            <p className="mt-2 text-[11px] text-[#064E3B] font-medium tabular-nums">
              Ukuran foto: ~{sizeKb} KB · {SELFIE_WIDTH}×{SELFIE_HEIGHT} px (hemat penyimpanan)
            </p>
          ) : (
            cameraError && (
              <p className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center leading-snug w-full">
                {cameraError}
              </p>
            )
          )}
        </div>

        {/* Camera Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="user"
            className="hidden"
            onChange={handleFileChange}
          />
          {!preview ? (
            <>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={handleCapture}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#043927]"
                >
                  <Camera className="w-4 h-4" />
                  Ambil Foto
                </button>
              ) : (
                <button
                  type="button"
                  disabled={startingCamera}
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#043927] disabled:opacity-60"
                >
                  <Camera className="w-4 h-4" />
                  Buka Kamera
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50"
              >
                <Upload className="w-3.5 h-3.5" />
                Unggah / Kamera HP
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Ambil Ulang
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50"
              >
                <Upload className="w-3.5 h-3.5" />
                Ganti Foto
              </button>
              {initialSelfie && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleRemoveSelfie()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-100 disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              )}
            </>
          )}
        </div>

        {/* Date Picker */}
        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1">Tanggal Kehadiran</label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
          />
        </div>

        {/* Footer Buttons */}
        <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-4 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!preview || saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg hover:bg-[#043927] disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan & Tandai Hadir'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function SelfiePreviewModal({
  target,
  onClose,
}: {
  target: {
    nama: string;
    subtitle?: string;
    tanggal?: string;
    selfieDataUrl: string;
  } | null;
  onClose: () => void;
}) {
  return (
    <ModalShell
      open={Boolean(target)}
      title={target ? `Foto Presensi — ${target.nama}` : 'Foto Presensi'}
      subtitle={
        target
          ? [target.subtitle, target.tanggal ? `Hadir: ${formatTanggalIndo(target.tanggal)}` : '']
              .filter(Boolean)
              .join(' · ')
          : ''
      }
      maxWidth="max-w-sm"
      onClose={onClose}
    >
      {target && (
        <div className="flex flex-col items-center space-y-3">
          <div className="w-48 aspect-[3/4] rounded-xl overflow-hidden border border-stone-200 shadow-sm bg-stone-100">
            <img
              src={target.selfieDataUrl}
              alt={`Foto selfie ${target.nama}`}
              className="w-full h-full object-cover"
            />
          </div>
          <p className="text-[11px] text-stone-500 tabular-nums">
            Resolusi 3×4 ({SELFIE_WIDTH}×{SELFIE_HEIGHT} px) · ~{estimateDataUrlKb(target.selfieDataUrl)} KB
          </p>
        </div>
      )}
    </ModalShell>
  );
}
