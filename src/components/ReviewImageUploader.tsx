import React, { useEffect, useRef, useState } from 'react';
import { Camera, Paperclip, X, RefreshCw, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { RESOURCE_LIMITS_MB, validateImageFile } from '../lib/image-optimizer';
import { uploadOptimizedImageToR2 } from '../lib/r2-upload';

interface ReviewImageItem {
  id: string;
  previewUrl: string;
  uploadedUrl?: string;
  status: 'uploading' | 'done' | 'error';
  progress: number;
  error?: string;
  file?: File;
}

interface ReviewImageUploaderProps {
  productId: string;
  uploadScope: 'review' | 'admin';
  value: string[];
  onChange: (urls: string[]) => void;
  onUploadingChange?: (isUploading: boolean) => void;
  maxImages?: number;
}

export const ReviewImageUploader: React.FC<ReviewImageUploaderProps> = ({
  productId,
  uploadScope,
  value,
  onChange,
  onUploadingChange,
  maxImages = 5
}) => {
  const attachInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<ReviewImageItem[]>(() =>
    value.map((url, idx) => ({
      id: `init_${idx}_${url}`,
      previewUrl: url,
      uploadedUrl: url,
      status: 'done' as const,
      progress: 100
    }))
  );
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const itemsRef = useRef<ReviewImageItem[]>(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Reset local item list when parent resets value to empty (e.g. after submit or product switch)
  useEffect(() => {
    if (value.length === 0 && itemsRef.current.some((it) => it.status === 'done')) {
      setItems((prev) => {
        prev.forEach((it) => {
          if (it.previewUrl.startsWith('blob:')) URL.revokeObjectURL(it.previewUrl);
        });
        return prev.filter((it) => it.status === 'uploading');
      });
    }
  }, [value]);

  useEffect(() => {
    const anyUploading = items.some((it) => it.status === 'uploading');
    onUploadingChange?.(anyUploading);
  }, [items, onUploadingChange]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((it) => {
        if (it.previewUrl.startsWith('blob:')) URL.revokeObjectURL(it.previewUrl);
      });
    };
  }, []);

  const syncUrlsFromItems = (nextItems: ReviewImageItem[]) => {
    const doneUrls = nextItems
      .filter((it) => it.status === 'done' && it.uploadedUrl)
      .map((it) => it.uploadedUrl as string);
    onChange(doneUrls);
  };

  const uploadSingleItem = async (itemId: string, file: File) => {
    try {
      validateImageFile(file, 'REVIEW');
    } catch (err: any) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? { ...it, status: 'error', progress: 0, error: err.message || 'Invalid image' }
            : it
        )
      );
      return;
    }

    try {
      const result = await uploadOptimizedImageToR2({
        file,
        resourceType: 'REVIEW',
        resourceId: productId,
        uploadScope,
        sortOrder: 0,
        onProgress: (pct) => {
          setItems((prev) =>
            prev.map((it) => (it.id === itemId ? { ...it, progress: pct } : it))
          );
        }
      });

      setItems((prev) => {
        const next = prev.map((it) =>
          it.id === itemId
            ? {
                ...it,
                uploadedUrl: result.publicUrl,
                status: 'done' as const,
                progress: 100,
                error: undefined
              }
            : it
        );
        syncUrlsFromItems(next);
        return next;
      });
    } catch (err: any) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? {
                ...it,
                status: 'error' as const,
                error: err?.message || 'Upload failed'
              }
            : it
        )
      );
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (!fileList.length || !productId) return;

    setLimitNotice(null);
    const availableSlots = Math.max(0, maxImages - items.length);
    if (availableSlots <= 0) {
      setLimitNotice(`You can attach up to ${maxImages} photos per review.`);
      return;
    }

    const chosen = fileList.slice(0, availableSlots);
    if (fileList.length > availableSlots) {
      setLimitNotice(`Only the first ${availableSlots} photo(s) were added (max ${maxImages}).`);
    }

    const newItems: ReviewImageItem[] = chosen.map((file, idx) => ({
      id: `revimg_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      previewUrl: URL.createObjectURL(file),
      status: 'uploading',
      progress: 5,
      file
    }));

    setItems((prev) => [...prev, ...newItems]);

    await Promise.all(
      newItems.map((item) => (item.file ? uploadSingleItem(item.id, item.file) : Promise.resolve()))
    );
  };

  const handleRetry = (item: ReviewImageItem) => {
    if (!item.file) return;
    setItems((prev) =>
      prev.map((it) =>
        it.id === item.id ? { ...it, status: 'uploading', progress: 5, error: undefined } : it
      )
    );
    void uploadSingleItem(item.id, item.file);
  };

  const handleRemove = (itemId: string) => {
    setLimitNotice(null);
    setItems((prev) => {
      const target = prev.find((it) => it.id === itemId);
      if (target && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const next = prev.filter((it) => it.id !== itemId);
      syncUrlsFromItems(next);
      return next;
    });
  };

  const canAddMore = items.length < maxImages;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block font-bold text-gray-800 text-xs">
          Add Photos (Optional)
        </label>
        <span className="text-[10px] text-gray-500">
          {items.length}/{maxImages} · Max {RESOURCE_LIMITS_MB.REVIEW} MB each
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!canAddMore}
          onClick={() => attachInputRef.current?.click()}
          className="px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-gray-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Paperclip className="w-3.5 h-3.5 text-[#174E37]" />
          <span>Attach Photos</span>
        </button>

        <button
          type="button"
          disabled={!canAddMore}
          onClick={() => cameraInputRef.current?.click()}
          className="px-3 py-2 rounded-lg border border-[#174E37]/40 bg-emerald-50/70 hover:bg-emerald-100/70 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-[#174E37] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Take Photo</span>
        </button>
      </div>

      {limitNotice && (
        <p className="text-[11px] font-medium text-amber-700 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{limitNotice}</span>
        </p>
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="relative aspect-square rounded-lg border border-gray-200 bg-gray-50 overflow-hidden group"
            >
              {item.previewUrl ? (
                <img
                  src={item.previewUrl}
                  alt="Review attachment preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="w-5 h-5 text-gray-300" />
                </div>
              )}

              {item.status === 'uploading' && (
                <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-2 text-white">
                  <span className="text-[10px] font-bold mb-1">{item.progress}%</span>
                  <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-150"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              )}

              {item.status === 'error' && (
                <div
                  className="absolute inset-0 bg-red-950/75 flex flex-col items-center justify-center p-1.5 text-center text-white gap-1"
                  title={item.error}
                >
                  <AlertCircle className="w-4 h-4 text-red-300" />
                  <button
                    type="button"
                    onClick={() => handleRetry(item)}
                    className="px-2 py-0.5 rounded bg-white text-red-700 text-[10px] font-bold inline-flex items-center gap-1 hover:bg-red-50 cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleRemove(item.id)}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                title="Remove photo"
                aria-label="Remove review photo"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Attach from device gallery / files */}
      <input
        ref={attachInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        className="hidden"
        onChange={handleFilesSelected}
      />

      {/* Capture directly via phone camera */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        capture="environment"
        className="hidden"
        onChange={handleFilesSelected}
      />
    </div>
  );
};
