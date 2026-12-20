import React, { useEffect, useState } from 'react';
import { Award, Plus, Edit, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';
import { AdminImageUploader } from '../components/AdminImageUploader';

interface BrandItem {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
}

export const AdminBrandsPage: React.FC = () => {
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<BrandItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    slug: '',
    imageUrl: ''
  });

  const fetchBrands = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminBrands();
      if (res?.success && Array.isArray(res.data)) {
        setBrands(res.data);
      }
    } catch (err) {
      console.error('Failed to load brands', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  const [draftSlugSeed] = useState(() => String(Date.now()));
  const openAdd = () => {
    setEditingBrand(null);
    setFormData({
      id: `brand_${Date.now()}`,
      name: '',
      slug: '',
      imageUrl: ''
    });
    setIsModalOpen(true);
  };

  const openEdit = (brand: BrandItem) => {
    setEditingBrand(brand);
    setFormData({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      imageUrl: brand.imageUrl || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Brand name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        id: editingBrand ? undefined : formData.id,
        name: formData.name.trim(),
        slug: formData.slug.trim() || undefined,
        imageUrl: formData.imageUrl || null
      };
      if (editingBrand) {
        await api.updateBrand(editingBrand.id, payload);
      } else {
        await api.createBrand(payload);
      }
      setIsModalOpen(false);
      fetchBrands();
    } catch (err: any) {
      alert(err.message || 'Error saving brand');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (brand: BrandItem) => {
    if (!window.confirm(`Delete brand "${brand.name}"?`)) return;
    try {
      await api.deleteBrand(brand.id);
      fetchBrands();
    } catch (err: any) {
      alert(err.message || 'Error deleting brand');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-gray-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#174E37]">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">Brands & Manufacturers</h1>
            <p className="text-xs text-gray-500">Manage partner brands and R2-hosted logos</p>
          </div>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Brand</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white p-8 rounded-xl text-center text-xs text-gray-500">Loading brands...</div>
      ) : brands.length === 0 ? (
        <div className="bg-white p-8 rounded-xl text-center text-xs text-gray-500 border border-dashed border-gray-300">
          No brands created yet. Click "Add Brand" to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {brands.map((brand) => (
            <div key={brand.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={brand.imageUrl || '/dummy-product.jpg'}
                  alt={brand.name}
                  className="w-12 h-12 rounded-lg object-contain bg-gray-50 border border-gray-200 p-1 flex-shrink-0"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-gray-900 truncate">{brand.name}</div>
                  <div className="text-xs text-gray-500 truncate">/{brand.slug}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(brand)}
                  className="p-2 text-gray-500 hover:text-[#174E37] hover:bg-emerald-50 rounded-lg"
                  title="Edit brand"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(brand)}
                  className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  title="Delete brand"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-base font-extrabold text-gray-900">
                {editingBrand ? 'Edit Brand' : 'Add Brand'}
              </h2>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-800 mb-1">Brand Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      name,
                      slug: editingBrand
                        ? prev.slug
                        : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                    }));
                  }}
                  className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-[#174E37]"
                  placeholder="e.g. SidHerb's Naturals"
                />
              </div>
              <div>
                <label className="block font-bold text-gray-800 mb-1">Slug</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
                  className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-[#174E37]"
                />
              </div>
              <AdminImageUploader
                resourceType="BRAND"
                resourceId={formData.id || `brand_${draftSlugSeed}`}
                value={formData.imageUrl}
                label="Brand Logo"
                helperText="Stored directly in Cloudflare R2 under brands/"
                onChange={(url) => setFormData((prev) => ({ ...prev, imageUrl: url }))}
                onRemove={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg font-bold text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-[#174E37] text-white rounded-lg font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
