import React, { useRef, useState } from 'react';
import { Upload, RefreshCw, Trash2, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { RESOURCE_LIMITS_MB, validateImageFile, type MediaResourceType } from '../lib/image-optimizer';
import { uploadOptimizedImageToR2 } from '../lib/r2-upload';

interface AdminImageUploaderProps {
  resourceType: MediaResourceType;
  resourceId: string;
  value?: string | null;
  label?: string;
  helperText?: string;
  onChange: (publicUrl: string, meta?: { objectKey?: string; assetIds?: string[] }) => void;
  onRemove?: () => void;
  compact?: boolean;
}

export const AdminImageUploader: React.FC<AdminImageUploaderProps> = ({
  resourceType,
  resourceId,
  value,
  label = 'Image',
  helperText,
  onChange,
  onRemove,
  compact = false
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [failedFile, setFailedFile] = useState<File | null>(null);
  const [uploadedOk, setUploadedOk] = useState(false);

  const displayUrl = previewUrl || (value && value !== '/dummy-product.jpg' ? value : '');

  const runUpload = async (file: File) => {
    setError(null);
    setUploadedOk(false);
    setFailedFile(null);

    try {
      validateImageFile(file, resourceType);
    } catch (err: any) {
      setError(err.message || 'Invalid image file');
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setPreviewUrl(localPreview);
    setUploading(true);
    setProgress(5);

    try {
      const result = await uploadOptimizedImageToR2({
        file,
        resourceType,
        resourceId,
        isPrimary: true,
        isDraft: /^(draft_|new_|cat_draft|banner_draft|combo_|brand_)/.test(resourceId),
        sortOrder: 0,
        onProgress: (pct) => setProgress(pct)
      });

      setUploadedOk(true);
      onChange(result.publicUrl, { objectKey: result.objectKey, assetIds: result.assetIds });
      setPreviewUrl(null);
    } catch (err: any) {
      setFailedFile(file);
      setError(err.message || 'Failed to upload image to Cloudflare R2');
    } finally {
      URL.revokeObjectURL(localPreview);
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await runUpload(file);
  };

  const handleRemove = () => {
    if (!window.confirm('Remove this image?')) return;
    setPreviewUrl(null);
    setFailedFile(null);
    setError(null);
    setUploadedOk(false);
    if (onRemove) {
      onRemove();
    } else {
      onChange('');
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-bold text-gray-800">{label}</label>
          <span className="text-[10px] text-gray-500">
            WebP/JPEG/PNG/AVIF · Max {RESOURCE_LIMITS_MB[resourceType]} MB
          </span>
        </div>
      )}

      <div className={`flex ${compact ? 'items-center gap-3' : 'flex-col sm:flex-row sm:items-center gap-3'} bg-gray-50/80 border border-gray-200 rounded-xl p-3`}>
        <div className={`${compact ? 'w-14 h-14' : 'w-20 h-20'} rounded-lg bg-white border border-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0`}>
          {displayUrl ? (
            <img
              src={displayUrl}
              alt={label}
              className="w-full h-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/dummy-product.jpg';
              }}
            />
          ) : (
            <ImageIcon className="w-6 h-6 text-gray-300" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-60 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{displayUrl ? 'Replace Image' : 'Upload to R2'}</span>
            </button>

            {failedFile && !uploading && (
              <button
                type="button"
                onClick={() => runUpload(failedFile)}
                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            )}

            {displayUrl && !uploading && (
              <button
                type="button"
                onClick={handleRemove}
                className="px-2.5 py-1.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          {uploading && (
            <div className="space-y-1">
              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#174E37] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-[#174E37]">
                Optimizing WebP & uploading to R2... {progress}%
              </p>
            </div>
          )}

          {uploadedOk && !uploading && !error && (
            <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Uploaded & verified in Cloudflare R2</span>
            </p>
          )}

          {error && (
            <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{error}</span>
            </p>
          )}

          {helperText && !error && !uploading && (
            <p className="text-[10px] text-gray-500">{helperText}</p>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
};
