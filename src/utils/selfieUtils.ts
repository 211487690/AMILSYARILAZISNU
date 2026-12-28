export const SELFIE_WIDTH = 600; // crisp 3:4 portrait aspect ratio
export const SELFIE_HEIGHT = 800;
export const MIN_SELFIE_TARGET_BYTES = 100 * 1024; // ~100 KB target minimum for sharp print/PDF
export const MAX_SELFIE_DATAURL_LENGTH = 340000; // ~255 KB binary JPEG, safely under 360KB Firestore rule limit

const HIGH_QUALITIES = [0.92, 0.88, 0.84, 0.78, 0.72, 0.65, 0.56];
const RESOLUTION_STEPS: Array<{ w: number; h: number }> = [
  { w: 600, h: 800 },
  { w: 750, h: 1000 },
  { w: 900, h: 1200 },
];

export function isValidSelfieDataUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.length <= 360000 &&
    url.startsWith('data:image/jpeg;base64,') &&
    /^[A-Za-z0-9+/=]+$/.test(url.slice('data:image/jpeg;base64,'.length))
  );
}

export function estimateDataUrlBytes(dataUrl?: string): number {
  if (!dataUrl) return 0;
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.floor((base64Len * 3) / 4);
}

export function estimateDataUrlKb(dataUrl?: string): number {
  const bytes = estimateDataUrlBytes(dataUrl);
  if (!bytes) return 0;
  return Math.max(0.1, Math.round((bytes / 1024) * 10) / 10);
}

function drawCropped3x4(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
  mirror: boolean,
): HTMLCanvasElement {
  const targetRatio = targetW / targetH; // 0.75
  const srcRatio = srcW / srcH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcRatio > targetRatio) {
    // Source is wider than 3:4 -> crop left/right equally
    sw = srcH * targetRatio;
    sx = (srcW - sw) / 2;
  } else {
    // Source is taller than 3:4 -> crop top/bottom favoring upper center (head/face)
    sh = srcW / targetRatio;
    sy = Math.max(0, (srcH - sh) * 0.35);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kanvas gambar tidak tersedia di browser ini.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);

  ctx.save();
  if (mirror) {
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetW, targetH);
  ctx.restore();

  return canvas;
}

/**
 * Draw any source image/video centered & cropped to exact 3:4 portrait ratio
 * targeting crisp JPEG quality (>= ~100 KB when source detail allows, capped safely
 * below 340,000 base64 chars / ~255 KB binary for Firestore & PDF reliability).
 */
function encode3x4JpegFromCanvasSource(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  mirror: boolean,
): { dataUrl: string; width: number; height: number } {
  let best: { dataUrl: string; width: number; height: number; bytes: number } | null = null;

  for (const step of RESOLUTION_STEPS) {
    const canvas = drawCropped3x4(source, srcW, srcH, step.w, step.h, mirror);

    // Find highest quality that fits under MAX_SELFIE_DATAURL_LENGTH
    let stepResult: string | null = null;
    for (const q of HIGH_QUALITIES) {
      const candidate = canvas.toDataURL('image/jpeg', q);
      if (candidate.length <= MAX_SELFIE_DATAURL_LENGTH) {
        stepResult = candidate;
        break;
      }
    }

    if (stepResult) {
      const bytes = estimateDataUrlBytes(stepResult);
      if (!best || bytes >= best.bytes) {
        best = { dataUrl: stepResult, width: step.w, height: step.h, bytes };
      }
      // Once we reach >= 100 KB crisp JPEG inside safe cap, stop immediately
      if (bytes >= MIN_SELFIE_TARGET_BYTES) {
        return { dataUrl: stepResult, width: step.w, height: step.h };
      }

      // If still below 100 KB (e.g. plain background), try max JPEG quality at this resolution
      const maxQ = canvas.toDataURL('image/jpeg', 0.98);
      if (maxQ.length <= MAX_SELFIE_DATAURL_LENGTH) {
        const maxBytes = estimateDataUrlBytes(maxQ);
        if (!best || maxBytes >= best.bytes) {
          best = { dataUrl: maxQ, width: step.w, height: step.h, bytes: maxBytes };
        }
        if (maxBytes >= MIN_SELFIE_TARGET_BYTES) {
          return { dataUrl: maxQ, width: step.w, height: step.h };
        }
      }
    }
  }

  if (best) {
    return { dataUrl: best.dataUrl, width: best.width, height: best.height };
  }

  // Fallback compact high-detail frame
  const fallback = drawCropped3x4(source, srcW, srcH, 450, 600, mirror);
  return {
    dataUrl: fallback.toDataURL('image/jpeg', 0.72),
    width: 450,
    height: 600,
  };
}

export function captureVideoFrameTo3x4Jpeg(
  video: HTMLVideoElement,
  mirror = true,
): string {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    throw new Error('Kamera belum siap. Tunggu sebentar lalu coba lagi.');
  }
  return encode3x4JpegFromCanvasSource(video, vw, vh, mirror).dataUrl;
}

export async function compressImageFileTo3x4Jpeg(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG/PNG/WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      img.src = objectUrl;
    });
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) throw new Error('Dimensi gambar tidak valid.');
    return encode3x4JpegFromCanvasSource(img, w, h, false).dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
