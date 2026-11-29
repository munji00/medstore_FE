import React, { useState, useEffect, useRef } from 'react';
import {
  Megaphone,
  Image as ImageIcon,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Upload,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { api } from '../lib/api';

export const AdminBannersPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'banners' | 'notices'>('banners');

  // Banners state
  const [banners, setBanners] = useState<any[]>([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<any | null>(null);
  const [bannerFormData, setBannerFormData] = useState({
    title: '',
    imageUrl: '',
    linkUrl: '',
    sortOrder: 0,
    isActive: true
  });
  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  // Notices state
  const [notices, setNotices] = useState<any[]>([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<any | null>(null);
  const [noticeFormData, setNoticeFormData] = useState({
    text: '',
    linkUrl: '',
    sortOrder: 0,
    isActive: true
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchBanners();
    fetchNotices();
  }, []);

  const fetchBanners = async () => {
    setBannersLoading(true);
    try {
      const res = await api.getAdminBanners();
      if (res.success && Array.isArray(res.data)) {
        setBanners(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBannersLoading(false);
    }
  };

  const fetchNotices = async () => {
    setNoticesLoading(true);
    try {
      const res = await api.getAdminNotices();
      if (res.success && Array.isArray(res.data)) {
        setNotices(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setNoticesLoading(false);
    }
  };

  // BANNER HANDLERS
  const handleOpenAddBanner = () => {
    setEditingBanner(null);
    setBannerFormData({
      title: '',
      imageUrl: '',
      linkUrl: '',
      sortOrder: banners.length,
      isActive: true
    });
    setIsBannerModalOpen(true);
  };

  const handleOpenEditBanner = (banner: any) => {
    setEditingBanner(banner);
    setBannerFormData({
      title: banner.title || '',
      imageUrl: banner.imageUrl || '',
      linkUrl: banner.linkUrl || '',
      sortOrder: banner.sortOrder ?? 0,
      isActive: banner.isActive !== undefined ? banner.isActive : true
    });
    setIsBannerModalOpen(true);
  };

  const handleBannerImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await api.uploadImage(file, 'banner', 'banners');
      if (res.success && res.url) {
        setBannerFormData(prev => ({ ...prev, imageUrl: res.url }));
        e.target.value = '';
        return;
      }
    } catch (err) {
      console.warn('Direct banner upload failed, falling back to data URL:', err);
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBannerFormData(prev => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerFormData.title.trim()) {
      alert('Please enter a banner title.');
      return;
    }
    if (!bannerFormData.imageUrl) {
      alert('Please select or enter an image for the banner.');
      return;
    }

    setSaving(true);
    try {
      if (editingBanner) {
        await api.updateBanner(editingBanner.id, bannerFormData);
      } else {
        await api.createBanner(bannerFormData);
      }
      setIsBannerModalOpen(false);
      fetchBanners();
    } catch (err: any) {
      alert(err.message || 'Error saving banner');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBanner = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete banner "${title}"?`)) return;
    try {
      await api.deleteBanner(id);
      fetchBanners();
    } catch (err: any) {
      alert(err.message || 'Error deleting banner');
    }
  };

  const handleToggleBannerActive = async (banner: any) => {
    try {
      await api.updateBanner(banner.id, { isActive: !banner.isActive });
      fetchBanners();
    } catch (err: any) {
      alert(err.message || 'Error toggling banner');
    }
  };

  // NOTICE HANDLERS
  const handleOpenAddNotice = () => {
    setEditingNotice(null);
    setNoticeFormData({
      text: '',
      linkUrl: '',
      sortOrder: notices.length,
      isActive: true
    });
    setIsNoticeModalOpen(true);
  };

  const handleOpenEditNotice = (notice: any) => {
    setEditingNotice(notice);
    setNoticeFormData({
      text: notice.text || '',
      linkUrl: notice.linkUrl || '',
      sortOrder: notice.sortOrder ?? 0,
      isActive: notice.isActive !== undefined ? notice.isActive : true
    });
    setIsNoticeModalOpen(true);
  };

  const handleSaveNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeFormData.text.trim()) {
      alert('Please enter the notice text.');
      return;
    }

    setSaving(true);
    try {
      if (editingNotice) {
        await api.updateNotice(editingNotice.id, noticeFormData);
      } else {
        await api.createNotice(noticeFormData);
      }
      setIsNoticeModalOpen(false);
      fetchNotices();
    } catch (err: any) {
      alert(err.message || 'Error saving notice');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNotice = async (id: string, text: string) => {
    if (!window.confirm(`Are you sure you want to delete notice "${text.substring(0, 30)}..."?`)) return;
    try {
      await api.deleteNotice(id);
      fetchNotices();
    } catch (err: any) {
      alert(err.message || 'Error deleting notice');
    }
  };

  const handleToggleNoticeActive = async (notice: any) => {
    try {
      await api.updateNotice(notice.id, { isActive: !notice.isActive });
      fetchNotices();
    } catch (err: any) {
      alert(err.message || 'Error toggling notice');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header / Switcher */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-[#174E37]" />
            <span>Banners & Running Notices</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Manage promotional hero banners for the storefront and running ticker announcements above the header.
          </p>
        </div>

        {/* Tab Switcher & Add Button */}
        <div className="flex items-center gap-2">
          <div className="bg-[#FAF9F6] p-1 rounded-lg border border-gray-200 flex">
            <button
              type="button"
              onClick={() => setActiveTab('banners')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'banners'
                  ? 'bg-[#174E37] text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Banners ({banners.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notices')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'notices'
                  ? 'bg-[#174E37] text-white shadow-2xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Running Notices ({notices.length})</span>
            </button>
          </div>

          {activeTab === 'banners' ? (
            <button
              type="button"
              onClick={handleOpenAddBanner}
              className="bg-[#174E37] hover:bg-[#123E2C] text-white px-3.5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Banner</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenAddNotice}
              className="bg-[#174E37] hover:bg-[#123E2C] text-white px-3.5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Notice</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: BANNERS LIST */}
      {activeTab === 'banners' && (
        <div className="space-y-4">
          {bannersLoading ? (
            <div className="bg-white rounded-xl p-12 text-center text-gray-500 border border-gray-200">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#174E37] mb-2" />
              <p className="text-xs">Loading banners...</p>
            </div>
          ) : banners.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center border border-dashed border-gray-300">
              <ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-gray-800">No Banners Yet</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                Add promotional image banners to showcase seasonal deals, discounts, or special collections on the product listing page.
              </p>
              <button
                type="button"
                onClick={handleOpenAddBanner}
                className="bg-[#174E37] text-white px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs hover:bg-[#123E2C]"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Banner</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="bg-white rounded-xl overflow-hidden border border-gray-200/90 shadow-2xs flex flex-col justify-between group hover:shadow-md transition-shadow"
                >
                  <div>
                    {/* Banner Image Preview */}
                    <div className="relative aspect-[7/2] bg-white overflow-hidden border-b border-gray-100 flex items-center justify-center">
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="w-full h-full object-contain"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                      />
                      <span
                        className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold shadow-xs ${
                          b.isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-gray-700 text-gray-200'
                        }`}
                      >
                        {b.isActive ? 'Active' : 'Hidden'}
                      </span>
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">
                        Sort #{b.sortOrder}
                      </span>
                    </div>

                    {/* Banner Info */}
                    <div className="p-4 space-y-2">
                      <h3 className="font-bold text-sm text-gray-900 line-clamp-1">{b.title}</h3>
                      {b.linkUrl ? (
                        <div className="text-[11px] text-gray-500 flex items-center gap-1 truncate font-mono">
                          <ExternalLink className="w-3 h-3 flex-shrink-0 text-[#174E37]" />
                          <span className="truncate">{b.linkUrl}</span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-gray-400 italic">No click link configured</div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleBannerActive(b)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                        b.isActive
                          ? 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                          : 'text-emerald-700 hover:text-emerald-900 hover:bg-emerald-100'
                      }`}
                    >
                      {b.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{b.isActive ? 'Hide' : 'Show'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditBanner(b)}
                        className="p-1.5 rounded text-gray-600 hover:text-[#174E37] hover:bg-emerald-50 transition-colors"
                        title="Edit Banner"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBanner(b.id, b.title)}
                        className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete Banner"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: NOTICES LIST */}
      {activeTab === 'notices' && (
        <div className="space-y-4">
          {noticesLoading ? (
            <div className="bg-white rounded-xl p-12 text-center text-gray-500 border border-gray-200">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#174E37] mb-2" />
              <p className="text-xs">Loading notices...</p>
            </div>
          ) : notices.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center border border-dashed border-gray-300">
              <Megaphone className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-gray-800">No Running Notices Yet</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                Add announcements to run continuously above the header (e.g. Free delivery promos, coupons, or festive notices).
              </p>
              <button
                type="button"
                onClick={handleOpenAddNotice}
                className="bg-[#174E37] text-white px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs hover:bg-[#123E2C]"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Notice</span>
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs overflow-hidden divide-y divide-gray-100">
              {notices.map((n) => (
                <div
                  key={n.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#174E37] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            n.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {n.isActive ? 'Running' : 'Paused'}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          Order #{n.sortOrder}
                        </span>
                      </div>
                      <p className="text-xs md:text-sm font-medium text-gray-900 leading-snug">
                        {n.text}
                      </p>
                      {n.linkUrl && (
                        <div className="text-[11px] text-[#174E37] flex items-center gap-1 truncate font-mono">
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{n.linkUrl}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleToggleNoticeActive(n)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded transition-colors flex items-center gap-1 ${
                        n.isActive
                          ? 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                          : 'text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100'
                      }`}
                    >
                      {n.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{n.isActive ? 'Pause' : 'Activate'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditNotice(n)}
                      className="p-1.5 rounded text-gray-600 hover:text-[#174E37] hover:bg-emerald-50 transition-colors"
                      title="Edit Notice"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNotice(n.id, n.text)}
                      className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete Notice"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: ADD / EDIT BANNER */}
      {isBannerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#174E37]" />
                <span>{editingBanner ? 'Edit Promotional Banner' : 'Add New Promotional Banner'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsBannerModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="space-y-4 text-xs md:text-sm">
              {/* Title */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Banner Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pure Ayurvedic Juices & Immunity Boosters"
                  value={bannerFormData.title}
                  onChange={(e) => setBannerFormData({ ...bannerFormData, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37]"
                />
              </div>

              {/* Image Input & Preview */}
              <div>
                <label className="block font-bold text-gray-700 mb-0.5">Banner Image *</label>
                <p className="text-[11px] text-gray-500 mb-1.5">
                  Recommended size: <span className="font-semibold text-gray-700">1400 × 400 px</span> (7:2 aspect ratio). Images render completely edge-to-edge without cropping.
                </p>
                <input
                  ref={bannerFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBannerImageSelect}
                />

                <div className="space-y-2">
                  {bannerFormData.imageUrl && (
                    <div className="relative aspect-[7/2] bg-white rounded-lg overflow-hidden border border-gray-200 flex items-center justify-center">
                      <img
                        src={bannerFormData.imageUrl}
                        alt="Preview"
                        className="w-full h-full object-contain"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => bannerFileInputRef.current?.click()}
                      className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors text-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{bannerFormData.imageUrl ? 'Change Device Image' : 'Select Image from Device'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Or paste image URL"
                    value={bannerFormData.imageUrl.startsWith('data:image/') ? '' : bannerFormData.imageUrl}
                    onChange={(e) => setBannerFormData({ ...bannerFormData, imageUrl: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg p-2 text-xs placeholder-gray-400"
                  />
                </div>
              </div>

              {/* Target Link */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Target Click Link (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. /?category=Tablets or /product/amla-tulsi-juice"
                  value={bannerFormData.linkUrl}
                  onChange={(e) => setBannerFormData({ ...bannerFormData, linkUrl: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] font-mono text-xs"
                />
              </div>

              {/* Sort Order & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={bannerFormData.sortOrder}
                    onChange={(e) => setBannerFormData({ ...bannerFormData, sortOrder: Number(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37]"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">Lower numbers appear first</span>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-700">
                    <input
                      type="checkbox"
                      checked={bannerFormData.isActive}
                      onChange={(e) => setBannerFormData({ ...bannerFormData, isActive: e.target.checked })}
                      className="w-4 h-4 rounded text-[#174E37] focus:ring-[#174E37]"
                    />
                    <span>Active on site</span>
                  </label>
                </div>
              </div>

              {/* Submit / Cancel */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsBannerModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-50 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-lg font-bold text-xs shadow-sm disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : editingBanner ? 'Update Banner' : 'Create Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD / EDIT NOTICE */}
      {isNoticeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#174E37]" />
                <span>{editingNotice ? 'Edit Running Notice' : 'Add New Running Notice'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsNoticeModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNotice} className="space-y-4 text-xs md:text-sm">
              {/* Notice Text */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Notice Announcement Text *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Free Express Delivery across India on orders above Rs. 499! Use code FREEDEL"
                  value={noticeFormData.text}
                  onChange={(e) => setNoticeFormData({ ...noticeFormData, text: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37]"
                />
              </div>

              {/* Optional Link */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Clickable Link (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. /?category=Combos or /#offers"
                  value={noticeFormData.linkUrl}
                  onChange={(e) => setNoticeFormData({ ...noticeFormData, linkUrl: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] font-mono text-xs"
                />
              </div>

              {/* Sort Order & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={noticeFormData.sortOrder}
                    onChange={(e) => setNoticeFormData({ ...noticeFormData, sortOrder: Number(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37]"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">Lower numbers run first</span>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-gray-700">
                    <input
                      type="checkbox"
                      checked={noticeFormData.isActive}
                      onChange={(e) => setNoticeFormData({ ...noticeFormData, isActive: e.target.checked })}
                      className="w-4 h-4 rounded text-[#174E37] focus:ring-[#174E37]"
                    />
                    <span>Active in ticker</span>
                  </label>
                </div>
              </div>

              {/* Submit / Cancel */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsNoticeModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-50 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-lg font-bold text-xs shadow-sm disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : editingNotice ? 'Update Notice' : 'Create Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
