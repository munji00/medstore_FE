export type MediaResourceType = 'PRODUCT' | 'COMBO' | 'CATEGORY' | 'BANNER' | 'BRAND' | 'REVIEW';

export const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif'
]);

export const RESOURCE_LIMITS_MB: Record<MediaResourceType, number> = {
  PRODUCT: 5,
  COMBO: 5,
  CATEGORY: 3,
  BANNER: 8,
  BRAND: 3,
  REVIEW: 5
};

export interface OptimizedVariant {
  variant: string;
  blob: Blob;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png' | 'image/avif';
  fileSize: number;
  width: number;
  height: number;
}

export interface OptimizedImageResult {
  variants: OptimizedVariant[];
  previewUrl: string;
  originalWidth: number;
  originalHeight: number;
}

function getTargetBreakpoints(resourceType: MediaResourceType): Array<{ name: string; width: number; quality: number }> {
  switch (resourceType) {
    case 'PRODUCT':
    case 'COMBO':
      return [
        { name: '300w', width: 300, quality: 0.8 },
        { name: '600w', width: 600, quality: 0.82 },
        { name: '1200w', width: 1200, quality: 0.84 }
      ];
    case 'CATEGORY':
    case 'BRAND':
      return [
        { name: '300w', width: 300, quality: 0.82 },
        { name: '600w', width: 600, quality: 0.84 }
      ];
    case 'BANNER':
      return [
        { name: 'mobile', width: 768, quality: 0.82 },
        { name: 'desktop', width: 1440, quality: 0.85 }
      ];
    case 'REVIEW':
      return [
        { name: '900w', width: 900, quality: 0.82 }
      ];
  }
}

function resolveNormalizedMime(file: File): string {
  const raw = (file.type || '').toLowerCase().trim();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (raw) return raw;
  const lowerName = (file.name || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.avif')) return 'image/avif';
  if (lowerName.endsWith('.svg')) return 'image/svg+xml';
  return '';
}

export function validateImageFile(file: File, resourceType: MediaResourceType): void {
  const mime = resolveNormalizedMime(file);
  if (mime === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    throw new Error('SVG files are not allowed for security reasons. Please upload JPEG, PNG, WebP, or AVIF.');
  }
  if (!ALLOWED_UPLOAD_MIMES.has(mime)) {
    throw new Error('Unsupported image format. Please choose a JPEG, PNG, WebP, or AVIF file.');
  }
  if (file.size <= 0) {
    throw new Error('Selected file is empty.');
  }
  // Allow up to 25 MB raw source prior to WebP compression, while enforcing exact post-optimization cap
  const rawCapBytes = 25 * 1024 * 1024;
  if (file.size > rawCapBytes) {
    throw new Error(`Source image is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Max raw file size is 25 MB.`);
  }
  const maxMb = RESOURCE_LIMITS_MB[resourceType];
  if (file.size > maxMb * 1024 * 1024 && mime === 'image/webp') {
    // Still attempt compression at target breakpoints; final size check runs after export
  }
}

async function loadImageElement(file: File): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close()
      };
    } catch {
      // Fallback to Image element
    }
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode image in browser'));
    el.src = objectUrl;
  });

  return {
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(objectUrl)
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function optimizeImageForResource(
  file: File,
  resourceType: MediaResourceType
): Promise<OptimizedImageResult> {
  validateImageFile(file, resourceType);

  const maxBytes = RESOURCE_LIMITS_MB[resourceType] * 1024 * 1024;
  const loaded = await loadImageElement(file);
  const variants: OptimizedVariant[] = [];

  try {
    const naturalWidth = loaded.width || 1200;
    const naturalHeight = loaded.height || 1200;
    const breakpoints = getTargetBreakpoints(resourceType);
    const emittedWidths = new Set<number>();
    const uniqueTargets: Array<{ name: string; width: number; height: number; quality: number }> = [];

    for (const bp of breakpoints) {
      const targetWidth = Math.min(naturalWidth, bp.width);
      if (emittedWidths.has(targetWidth) && uniqueTargets.length > 0) {
        continue;
      }
      emittedWidths.add(targetWidth);
      const scale = targetWidth / naturalWidth;
      const targetHeight = Math.max(1, Math.round(naturalHeight * scale));
      uniqueTargets.push({
        name: bp.name,
        width: targetWidth,
        height: targetHeight,
        quality: bp.quality
      });
    }

    const encoded = await Promise.all(
      uniqueTargets.map(async (target) => {
        const canvas = document.createElement('canvas');
        canvas.width = target.width;
        canvas.height = target.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Browser Canvas 2D context is unavailable');
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        loaded.draw(ctx, target.width, target.height);

        let blob = await canvasToBlob(canvas, 'image/webp', target.quality);
        let outMime: OptimizedVariant['mimeType'] = 'image/webp';

        if (!blob || blob.type !== 'image/webp') {
          const fallbackMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          blob = await canvasToBlob(canvas, fallbackMime, target.quality);
          outMime = fallbackMime;
        }

        if (blob && blob.size > maxBytes && (outMime === 'image/webp' || outMime === 'image/jpeg')) {
          for (const q of [0.7, 0.58, 0.45]) {
            const smaller = await canvasToBlob(canvas, outMime, q);
            if (smaller) {
              blob = smaller;
              if (smaller.size <= maxBytes) break;
            }
          }
        }

        if (!blob) {
          throw new Error('Failed to encode optimized image');
        }
        if (blob.size > maxBytes) {
          throw new Error(
            `Optimized ${target.name} image (${(blob.size / (1024 * 1024)).toFixed(2)} MB) exceeds max ${RESOURCE_LIMITS_MB[resourceType]} MB limit.`
          );
        }

        return {
          variant: target.name,
          blob,
          mimeType: outMime,
          fileSize: blob.size,
          width: target.width,
          height: target.height
        };
      })
    );

    variants.push(...encoded);

    const previewBlob = variants[variants.length - 1]?.blob || file;
    const previewUrl = URL.createObjectURL(previewBlob);

    return {
      variants,
      previewUrl,
      originalWidth: loaded.width,
      originalHeight: loaded.height
    };
  } finally {
    loaded.cleanup();
  }
}
