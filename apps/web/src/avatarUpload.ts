/**
 * Processes a user-selected image or GIF file (or camera capture) into a compact data URL
 * suitable for localStorage and 2G-friendly profile display.
 * - Animated GIFs are preserved intact (up to 600KB) so GIF profile pics animate smoothly.
 * - Static images (JPEG/PNG/WebP/camera captures) are center-cropped & resized to 160x160.
 */
export async function processAvatarFile(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!file.type.startsWith('image/')) {
    return { ok: false, error: 'Please choose an image or GIF file.' };
  }

  // Preserve animated GIFs directly
  if (file.type === 'image/gif') {
    if (file.size > 600 * 1024) {
      return { ok: false, error: 'GIF is too large (max 600 KB). Choose a smaller GIF.' };
    }
    const dataUrl = await readAsDataUrl(file);
    return { ok: true, dataUrl };
  }

  // Resize & center-crop static photos / camera captures to 160x160 WebP/JPEG
  try {
    const rawUrl = await readAsDataUrl(file);
    const img = await loadImage(rawUrl);
    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { ok: true, dataUrl: rawUrl };

    const minDim = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = ((img.naturalWidth || img.width) - minDim) / 2;
    const sy = ((img.naturalHeight || img.height) - minDim) / 2;
    ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

    const webp = canvas.toDataURL('image/webp', 0.82);
    const dataUrl = webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82);
    return { ok: true, dataUrl };
  } catch {
    return { ok: false, error: 'Could not read that image. Try another file.' };
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
