export const SELFIE_WIDTH = 120; // exact 3:4 portrait aspect ratio
export const SELFIE_HEIGHT = 160;
export const MAX_SELFIE_DATAURL_LENGTH = 20000; // safely under 24KB Firestore rule limit

const JPEG_QUALITIES = [0.62, 0.52, 0.42, 0.34, 0.26];

export function isValidSelfieDataUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.length <= 24000 &&
    /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(url)
  );
}

export function estimateDataUrlKb(dataUrl?: string): number {
  if (!dataUrl) return 0;
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  const bytes = Math.floor((base64Len * 3) / 4);
  return Math.max(0.1, Math.round((bytes / 1024) * 10) / 10);
}

/**
 * Draw any source image/video centered & cropped to exact 3:4 portrait ratio (120x160)
 * and compress as a lightweight JPEG data URL.
 */
function encode3x4JpegFromCanvasSource(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  mirror: boolean,
): string {
  const targetRatio = SELFIE_WIDTH / SELFIE_HEIGHT; // 0.75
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
    // Source is taller than 3:4 -> crop top/bottom slightly favoring upper center
    sh = srcW / targetRatio;
    sy = Math.max(0, (srcH - sh) * 0.35);
  }

  const canvas = document.createElement('canvas');
  canvas.width = SELFIE_WIDTH;
  canvas.height = SELFIE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kanvas gambar tidak tersedia di browser ini.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, SELFIE_WIDTH, SELFIE_HEIGHT);

  ctx.save();
  if (mirror) {
    ctx.translate(SELFIE_WIDTH, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, SELFIE_WIDTH, SELFIE_HEIGHT);
  ctx.restore();

  for (const q of JPEG_QUALITIES) {
    const dataUrl = canvas.toDataURL('image/jpeg', q);
    if (dataUrl.length <= MAX_SELFIE_DATAURL_LENGTH) {
      return dataUrl;
    }
  }

  // Last-resort ultra-compact size (90x120, still 3:4)
  const small = document.createElement('canvas');
  small.width = 90;
  small.height = 120;
  const sCtx = small.getContext('2d');
  if (!sCtx) throw new Error('Gagal mengompresi foto selfie.');
  sCtx.drawImage(canvas, 0, 0, 90, 120);
  return small.toDataURL('image/jpeg', 0.45);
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
  return encode3x4JpegFromCanvasSource(video, vw, vh, mirror);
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
    return encode3x4JpegFromCanvasSource(img, w, h, false);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
