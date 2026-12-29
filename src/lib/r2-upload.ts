import { api } from './api';
import { optimizeImageForResource, type MediaResourceType } from './image-optimizer';

export interface UploadedR2MediaGroup {
  groupId: string;
  objectKey: string;
  publicUrl: string;
  srcSet?: string;
  assetIds: string[];
  primaryAssetId: string;
  width?: number | null;
  height?: number | null;
  variants: Record<string, string>;
}

function putBlobWithProgress(
  uploadUrl: string,
  blob: Blob,
  headers: Record<string, string>,
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);

    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(evt.loaded, evt.total);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(blob.size, blob.size);
        resolve();
      } else {
        reject(new Error(`Direct R2 upload failed with HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network/CORS error while uploading directly to Cloudflare R2'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Timed out while uploading image to Cloudflare R2'));
    };

    xhr.timeout = 60000;
    xhr.send(blob);
  });
}

export async function uploadOptimizedImageToR2(params: {
  file: File;
  resourceType: MediaResourceType;
  resourceId: string;
  uploadScope?: 'admin' | 'review';
  altText?: string;
  isPrimary?: boolean;
  sortOrder?: number;
  isDraft?: boolean;
  registerImmediately?: boolean;
  replaceObjectKey?: string;
  onProgress?: (percent: number) => void;
}): Promise<UploadedR2MediaGroup> {
  const {
    file,
    resourceType,
    resourceId,
    uploadScope = 'admin',
    altText,
    isPrimary = false,
    sortOrder = 0,
    isDraft = false,
    registerImmediately = false,
    replaceObjectKey,
    onProgress
  } = params;

  onProgress?.(5);
  const optimized = await optimizeImageForResource(file, resourceType);

  try {
    onProgress?.(15);
    const filePayload = optimized.variants.map((v) => ({
      variant: v.variant,
      mimeType: v.mimeType,
      fileSize: v.fileSize,
      width: v.width,
      height: v.height,
      altText,
      sortOrder,
      isPrimary
    }));

    const presignRes =
      uploadScope === 'review'
        ? await api.presignReviewMedia({
            productId: resourceId,
            files: filePayload
          })
        : await api.presignMedia({
            resourceType,
            resourceId,
            isDraft,
            files: filePayload
          });

    const uploads = presignRes?.data?.uploads || [];
    const groupId = presignRes?.data?.groupId;
    if (!uploads.length || uploads.length !== optimized.variants.length) {
      throw new Error('Invalid presigned upload response from server');
    }

    const totalBytes = optimized.variants.reduce((acc, v) => acc + v.fileSize, 0) || 1;
    const loadedByIdx = new Array(optimized.variants.length).fill(0);

    // Upload all responsive WebP variants directly to R2 with exact signed headers
    await Promise.all(
      uploads.map((slot: any, idx: number) => {
        const variant = optimized.variants[idx];
        return putBlobWithProgress(
          slot.uploadUrl,
          variant.blob,
          slot.requiredHeaders || { 'Content-Type': variant.mimeType },
          (loaded) => {
            loadedByIdx[idx] = loaded;
            const totalLoaded = loadedByIdx.reduce((a, b) => a + b, 0);
            const pct = Math.min(88, 15 + Math.round((totalLoaded / totalBytes) * 73));
            onProgress?.(pct);
          }
        );
      })
    );

    onProgress?.(92);
    const assetIds = uploads.map((u: any) => u.assetId);
    const verifyRes =
      uploadScope === 'review'
        ? await api.verifyReviewMedia(assetIds)
        : await api.verifyMedia(assetIds);
    const verifiedAssets = verifyRes?.data?.assets || [];
    if (!verifiedAssets.length) {
      throw new Error('Server failed to verify uploaded R2 objects');
    }

    if (registerImmediately) {
      await api.registerMedia({
        resourceType,
        resourceId,
        groups: [
          {
            groupId,
            assetIds,
            altText,
            sortOrder,
            isPrimary,
            ...(replaceObjectKey ? { replaceObjectKey } : {})
          }
        ]
      });
    }

    onProgress?.(100);

    const sorted = [...verifiedAssets].sort((a: any, b: any) => (a.width || 0) - (b.width || 0));
    const preferred =
      sorted.find((a: any) => a.variant === '600w') ||
      sorted.find((a: any) => a.variant === 'desktop') ||
      sorted[sorted.length - 1];

    const variantsMap: Record<string, string> = {};
    const srcSetParts: string[] = [];
    for (const a of sorted) {
      variantsMap[a.variant] = a.publicUrl;
      if (a.width && a.width > 0) {
        srcSetParts.push(`${a.publicUrl} ${a.width}w`);
      }
    }

    return {
      groupId,
      objectKey: preferred.objectKey,
      publicUrl: preferred.publicUrl,
      srcSet: srcSetParts.length > 0 ? srcSetParts.join(', ') : undefined,
      assetIds,
      primaryAssetId: preferred.id,
      width: preferred.width,
      height: preferred.height,
      variants: variantsMap
    };
  } finally {
    URL.revokeObjectURL(optimized.previewUrl);
  }
}
