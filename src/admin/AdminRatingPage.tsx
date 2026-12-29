import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Star, ShieldAlert, History, ArrowLeft, CheckCircle2, X } from 'lucide-react';
import { api } from '../lib/api';
import { ReviewImageUploader } from '../components/ReviewImageUploader';

export const AdminRatingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [products, setProducts] = useState<any[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [product, setProduct] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Rating Form matching Wireframe A5 & MA5
  const [newRating, setNewRating] = useState<number>(5);
  const [reviewMessage, setReviewMessage] = useState('');
  const [dummyUserName, setDummyUserName] = useState('Dr. S. K. Gupta');
  const [labelShown, setLabelShown] = useState('MedStore team review');
  const [internalReason, setInternalReason] = useState('Periodic expert medical evaluation and formulation re-validation');
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [isUploadingReviewImages, setIsUploadingReviewImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  useEffect(() => {
    loadCatalog();
  }, []);

  const loadCatalog = async () => {
    try {
      const res = await api.getAdminProducts({ limit: '50' });
      if (res.success && res.data.length > 0) {
        setProducts(res.data);
        const queryId = searchParams.get('productId');
        const target = res.data.find((p: any) => p.id === queryId) || res.data[0];
        setSelectedProductId(target.id);
        fetchProductDetail(target.id);
      }
      const logsRes = await api.getAuditLogs();
      if (logsRes.success) {
        setAuditLogs(logsRes.data.filter((l: any) => l.action === 'RATING_OVERRIDE'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProductDetail = async (id: string) => {
    try {
      const res = await api.getProduct(id);
      if (res.success) {
        setProduct(res.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleProductSelect = (id: string) => {
    setSelectedProductId(id);
    setReviewImages([]);
    fetchProductDetail(id);
  };

  // Preview calculation matching Wireframe A5 & MA5
  const currentRating = product?.rating ?? 0;
  const currentCount = product?.reviewCount ?? 0;
  const newCount = currentCount + 1;
  const calculatedRating = Number(((currentRating * currentCount + newRating) / newCount).toFixed(1));

  const handleSaveRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingReviewImages) return;
    if (!internalReason.trim()) {
      alert('Internal reason is required for compliance audit log.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        newRating,
        reviewMessage,
        dummyUserName,
        labelShown,
        internalReason,
        images: reviewImages.length > 0 ? reviewImages : undefined
      };
      await api.overrideProductRating(selectedProductId, payload);
      setReviewImages([]);
      setReviewMessage('');
      setNotification('Rating updated and saved to audit log.');
      setTimeout(() => setNotification(null), 3000);
      fetchProductDetail(selectedProductId);
      const logsRes = await api.getAuditLogs();
      if (logsRes.success) {
        setAuditLogs(logsRes.data.filter((l: any) => l.action === 'RATING_OVERRIDE'));
      }
    } catch (err: any) {
      alert(err.message || 'Error updating rating');
    } finally {
      setSaving(false);
    }
  };

  if (!product) {
    return <div className="p-8 text-center text-gray-500">Loading rating manager...</div>;
  }

  return (
    <div className="space-y-5 pb-16 md:pb-6">
      {/* Mobile Top Navigation Row (matching Wireframe MA5: Menu | Edit rating | Back) */}
      <div className="md:hidden space-y-2.5 pb-2 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold text-gray-900">Edit rating</h1>
          <button
            type="button"
            onClick={() => navigate('/admin/products')}
            className="text-xs font-bold text-[#174E37] flex items-center gap-1 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        </div>
        <select
          value={selectedProductId}
          onChange={(e) => handleProductSelect(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs bg-white font-semibold"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku})
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Header Row */}
      <div className="hidden md:flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Edit rating: {product.name}
        </h1>
        <select
          value={selectedProductId}
          onChange={(e) => handleProductSelect(e.target.value)}
          className="border border-gray-300 rounded px-3 py-1.5 text-xs bg-white font-medium"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku})
            </option>
          ))}
        </select>
      </div>

      {notification && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Product Summary Card matching Wireframe A5 & MA5 */}
      <div className="bg-white rounded-xl p-4 md:p-5 border border-gray-200/90 shadow-2xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={product.primaryImage || '/dummy-product.jpg'}
            alt=""
            className="w-12 h-12 md:w-14 md:h-14 object-contain rounded-lg bg-gray-50 border border-gray-200"
            onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
          />
          <div>
            <h2 className="text-sm md:text-base font-bold text-gray-900">{product.name}</h2>
            <p className="text-xs text-gray-500">{product.sku} · {product.category}</p>
          </div>
        </div>

        <div className="text-right">
          <div className="hidden md:block text-xs text-gray-500 font-medium">Current rating</div>
          <div className="text-lg md:text-2xl font-extrabold text-gray-900 flex items-center justify-end gap-1">
            <span className="text-amber-500">★</span>
            <span>{product.rating}</span>
          </div>
          <div className="text-xs text-gray-500">{product.reviewCount} reviews</div>
        </div>
      </div>

      {/* Main Form & Side Column Grid matching Wireframe A5 & MA5 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Column: Modify Rating Form (Matching A5 & MA5) */}
        <div className="lg:col-span-7 bg-white rounded-xl p-5 md:p-6 border border-gray-200/90 shadow-2xs space-y-4">
          <h2 className="text-sm md:text-base font-bold text-gray-900">Modify rating</h2>

          <form onSubmit={handleSaveRating} className="space-y-4 text-xs">
            {/* New rating selector (5 boxes matching Wireframe A5 & MA5) */}
            <div>
              <label className="block font-bold text-gray-800 mb-2">New rating</label>
              <div className="grid grid-cols-5 gap-2 max-w-sm">
                {[1, 2, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setNewRating(r)}
                    className={`py-2 rounded-lg border flex flex-col items-center justify-center gap-1 font-bold transition-all ${
                      newRating === r
                        ? 'border-[#174E37] bg-emerald-50 text-[#174E37] ring-1 ring-[#174E37]'
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        newRating === r ? 'border-[#174E37]' : 'border-gray-400'
                      }`}
                    >
                      {newRating === r && <div className="w-2 h-2 rounded-full bg-[#174E37]" />}
                    </div>
                    <span>{r} ★</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Review message optional */}
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Review message (optional)
              </label>
              <textarea
                rows={3}
                placeholder="Review message to show with this rating"
                value={reviewMessage}
                onChange={(e) => setReviewMessage(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37]"
              />
            </div>

            {selectedProductId && (
              <ReviewImageUploader
                productId={selectedProductId}
                uploadScope="admin"
                value={reviewImages}
                onChange={setReviewImages}
                onUploadingChange={setIsUploadingReviewImages}
              />
            )}

            {/* Post as dummy username */}
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Post as (dummy user name)
              </label>
              <input
                type="text"
                placeholder="e.g. Customer name"
                value={dummyUserName}
                onChange={(e) => setDummyUserName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37]"
              />
            </div>

            {/* Label shown in store */}
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Label shown in store
              </label>
              <select
                value={labelShown}
                onChange={(e) => setLabelShown(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs text-gray-900 bg-white"
              >
                <option>MedStore team review</option>
                <option>Verified buyer</option>
                <option>Pharmacist review</option>
                <option>Clinical panel</option>
              </select>
            </div>

            {/* Internal reason (required, audit log) */}
            <div>
              <label className="block font-bold text-gray-800 mb-1">
                Internal reason (required)
              </label>
              <input
                type="text"
                required
                placeholder="Why is this change needed?"
                value={internalReason}
                onChange={(e) => setInternalReason(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37]"
              />
            </div>

            {/* Preview Box matching Wireframe A5 & MA5 */}
            <div className="bg-[#E6ECE4] border border-gray-300/80 p-3 rounded-lg text-gray-800 text-xs font-medium">
              Preview: average <strong>{currentRating}</strong> to <strong>{calculatedRating}</strong> · reviews <strong>{currentCount}</strong> to <strong>{newCount}</strong>
            </div>

            {/* Compliance Note matching Wireframe A5 & MA5 */}
            <div className="border-l-4 border-[#174E37] bg-white p-3 rounded-r-lg space-y-1 text-xs">
              <div className="font-bold text-gray-900">Compliance note</div>
              <p className="text-gray-600 leading-relaxed text-[11px]">
                Reviews posted as a dummy user can count as fake reviews under Indian consumer-protection rules. Keep the store label on.
              </p>
            </div>

            {/* Action Buttons matching Wireframe A5 & MA5 */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/admin/products')}
                className="w-full py-2.5 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-50 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || isUploadingReviewImages}
                className="w-full py-2.5 bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-50 text-white rounded-lg font-bold text-xs shadow-2xs transition-colors"
              >
                {isUploadingReviewImages
                  ? 'Uploading photos...'
                  : saving
                    ? 'Saving...'
                    : 'Save rating'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Existing Reviews & Audit Log (Matching A5 & MA5) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Existing reviews card */}
          <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-gray-900">
              Existing reviews ({product.reviews?.length ?? (product.reviewCount ?? 0)})
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {(product.reviews || []).slice(0, 5).map((rev: any) => (
                <div key={rev.id} className="text-xs border-b border-gray-100 pb-3 last:border-b-0 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">{rev.userName}</span>
                    <span className="text-amber-500 font-semibold">★ {rev.rating}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                      {rev.label || (rev.isVerified ? 'Verified buyer' : 'User')}
                    </span>
                    <button
                      onClick={() => alert('Review visibility toggled.')}
                      className="text-gray-400 hover:text-red-600 font-semibold text-[11px]"
                    >
                      Hide
                    </button>
                  </div>
                  <p className="text-gray-600 text-[11px] leading-relaxed">{rev.text}</p>
                  {Array.isArray(rev.images) && rev.images.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {rev.images.map((imgUrl: string, idx: number) => (
                        <button
                          key={`${rev.id}_img_${idx}`}
                          type="button"
                          onClick={() => setLightboxImageUrl(imgUrl)}
                          className="w-12 h-12 rounded-md overflow-hidden border border-gray-200 bg-gray-50 hover:opacity-90 cursor-pointer"
                          title="Preview review photo"
                        >
                          <img
                            src={imgUrl}
                            alt={`Review photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="text-[11px] text-gray-400 pt-2 border-t border-gray-100">
              Real customer reviews cannot be edited. Admin can hide or restore them.
            </div>
          </div>

          {/* Audit Log Card matching Wireframe A5 & MA5 */}
          <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#174E37]" />
              <span>Audit log</span>
            </h2>
            <div className="space-y-2 text-xs">
              {auditLogs.length === 0 ? (
                <p className="text-gray-400 text-xs">No rating overrides logged yet.</p>
              ) : (
                auditLogs.slice(0, 3).map((log: any) => (
                  <div key={log.id} className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 space-y-0.5">
                    <div className="flex justify-between font-bold text-gray-800">
                      <span>{log.adminName}</span>
                      <span className="text-[10px] text-gray-400 font-normal">
                        {new Date(log.timestamp).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <p className="text-gray-600 text-[11px]">{log.details}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {lightboxImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxImageUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImageUrl(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close photo preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImageUrl}
            alt="Full size review photo"
            className="max-w-full max-h-[85vh] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
