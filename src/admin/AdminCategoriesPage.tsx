import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderTree,
  Plus,
  Search,
  Edit,
  Trash2,
  Package,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Upload,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  ArrowUpDown,
  Layers,
  X
} from 'lucide-react';
import { api } from '../lib/api';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  count?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const AdminCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'hidden'>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    sortOrder: 0,
    isActive: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete Dialog State
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState(false);

  // View Products Dialog State
  const [viewingCategory, setViewingCategory] = useState<any | null>(null);
  const [loadingCategoryDetails, setLoadingCategoryDetails] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminCategories();
      if (res.success && Array.isArray(res.data)) {
        setCategories(res.data);
      }
    } catch (err: any) {
      console.error('Error loading categories:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      imageUrl: '',
      sortOrder: categories.length + 1,
      isActive: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      imageUrl: cat.imageUrl || '',
      sortOrder: cat.sortOrder ?? 0,
      isActive: cat.isActive ?? true
    });
    setIsModalOpen(true);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    if (!editingCategory) {
      // Auto-generate slug for new categories
      const autoSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      setFormData(prev => ({ ...prev, name, slug: autoSlug }));
    } else {
      setFormData(prev => ({ ...prev, name }));
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await api.uploadImage(file, `category-${formData.slug || 'cat'}`, 'categories');
      if (res.success && res.url) {
        setFormData(prev => ({ ...prev, imageUrl: res.url }));
        e.target.value = '';
        return;
      }
    } catch (err) {
      console.warn('Direct category upload failed, falling back to data URL:', err);
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData(prev => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        slug: formData.slug.trim() || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: formData.description.trim() || null,
        imageUrl: formData.imageUrl || null,
        sortOrder: Number(formData.sortOrder) || 0,
        isActive: formData.isActive
      };

      if (editingCategory) {
        await api.updateCategory(editingCategory.id, payload);
      } else {
        await api.createCategory(payload);
      }

      setIsModalOpen(false);
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Error saving category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (cat: CategoryItem) => {
    try {
      await api.updateCategory(cat.id, { isActive: !cat.isActive });
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Error updating status');
    }
  };

  const handleOpenDelete = (cat: CategoryItem) => {
    setDeleteTarget(cat);
    // Default reassign target to first other category if available
    const other = categories.find(c => c.id !== cat.id);
    setReassignTargetId(other ? other.id : '');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.deleteCategory(deleteTarget.id, reassignTargetId || undefined);
      setDeleteTarget(null);
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Error deleting category');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleViewMappedProducts = async (cat: CategoryItem) => {
    setLoadingCategoryDetails(true);
    setViewingCategory(cat);
    try {
      const res = await api.getCategoryById(cat.id);
      if (res.success && res.data) {
        setViewingCategory(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingCategoryDetails(false);
    }
  };

  // Filter categories
  const filteredCategories = categories.filter(c => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === 'active') return c.isActive !== false;
    if (statusFilter === 'hidden') return c.isActive === false;
    return true;
  });

  const totalMappedProducts = categories.reduce((sum, c) => sum + (c.count || 0), 0);
  const totalActiveCategories = categories.filter(c => c.isActive !== false).length;

  return (
    <div className="space-y-6">
      {/* 1. Header & Quick Actions */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <FolderTree className="w-6 h-6 text-[#174E37]" />
            <span>Category Management</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Create, edit, and organize product categories. Products are dynamically mapped with categories across the storefront.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="bg-[#174E37] hover:bg-[#123E2C] text-white px-4 py-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-2xs self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {/* 2. Stats Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#174E37] flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-gray-900">{categories.length}</div>
            <div className="text-xs text-gray-500 font-semibold">Total Categories</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-emerald-800">{totalActiveCategories}</div>
            <div className="text-xs text-gray-500 font-semibold">Active on Storefront</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center font-bold">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-gray-900">{totalMappedProducts}</div>
            <div className="text-xs text-gray-500 font-semibold">Total Products Mapped</div>
          </div>
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories by name, slug..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">Status:</span>
          <select
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg p-2 bg-white focus:ring-1 focus:ring-[#174E37] outline-none"
          >
            <option value="all">All Categories ({categories.length})</option>
            <option value="active">Active Only</option>
            <option value="hidden">Hidden Only</option>
          </select>
          <button
            type="button"
            onClick={fetchCategories}
            className="p-2 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg transition-colors"
            title="Refresh categories"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 4. Categories Table */}
      <div className="bg-white rounded-xl border border-gray-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#174E37] mb-2" />
            <p className="text-xs">Loading categories...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="p-12 text-center text-gray-500 space-y-3">
            <FolderTree className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="text-sm font-bold text-gray-800">No Categories Found</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {searchQuery
                ? `No categories matched "${searchQuery}". Try a different search.`
                : 'Create your first product category to organize your catalog.'}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="bg-[#174E37] text-white px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs hover:bg-[#123E2C]"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Category</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F6] border-b border-gray-200 text-gray-600 uppercase tracking-wider text-[11px] font-bold">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Slug</th>
                  <th className="py-3 px-4">Mapped Products</th>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-gray-50/80 transition-colors">
                    {/* Category Image & Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                          {cat.imageUrl ? (
                            <img
                              src={cat.imageUrl}
                              alt={cat.name}
                              className="w-full h-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                            />
                          ) : (
                            <FolderTree className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900 block text-xs md:text-sm">{cat.name}</span>
                          {cat.description && (
                            <span className="text-[11px] text-gray-500 line-clamp-1 max-w-xs block mt-0.5">
                              {cat.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Slug */}
                    <td className="py-3.5 px-4 font-mono text-[11px] text-gray-600">
                      <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700">/{cat.slug}</span>
                    </td>

                    {/* Mapped Products Count */}
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleViewMappedProducts(cat)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all ${
                          (cat.count || 0) > 0
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}
                        title="Click to view mapped products"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>{cat.count || 0} Products</span>
                      </button>
                    </td>

                    {/* Sort Order */}
                    <td className="py-3.5 px-4 font-mono text-gray-600 font-semibold">
                      #{cat.sortOrder ?? 0}
                    </td>

                    {/* Status Toggle */}
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(cat)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-2xs transition-all ${
                          cat.isActive !== false
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        {cat.isActive !== false ? (
                          <>
                            <Eye className="w-3 h-3" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3" />
                            <span>Hidden</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/products?category=${encodeURIComponent(cat.name)}`}
                          className="p-1.5 hover:bg-gray-100 text-gray-600 hover:text-gray-900 rounded transition-colors"
                          title="Manage Products in this Category"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(cat)}
                          className="p-1.5 hover:bg-emerald-50 text-gray-600 hover:text-[#174E37] rounded transition-colors"
                          title="Edit Category"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(cat)}
                          className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded transition-colors"
                          title="Delete Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. ADD / EDIT CATEGORY MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-[#174E37]" />
                <span>{editingCategory ? 'Edit Category' : 'Add New Category'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs md:text-sm">
              {/* Category Name */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Syrups and juices, Tablets, Powders"
                  value={formData.name}
                  onChange={handleNameChange}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] outline-none"
                />
              </div>

              {/* URL Slug */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">URL Identifier (Slug) *</label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-gray-50 focus-within:border-[#174E37] focus-within:ring-1 focus-within:ring-[#174E37]">
                  <span className="px-3 text-gray-500 font-mono text-xs">/category/</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. syrups-and-juices"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full bg-transparent p-2.5 font-mono text-xs outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Description (Optional)</label>
                <textarea
                  rows={3}
                  placeholder="Brief description for customer storefront navigation and search results..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] outline-none text-xs"
                />
              </div>

              {/* Category Image */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Category Image / Thumbnail</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageFileChange}
                />

                <div className="space-y-2">
                  {formData.imageUrl && (
                    <div className="relative w-24 h-24 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                      <img
                        src={formData.imageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, imageUrl: '' })}
                        className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors text-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{formData.imageUrl ? 'Change Image' : 'Upload from Device'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Or paste image URL"
                    value={formData.imageUrl.startsWith('data:image/') ? '' : formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg p-2 text-xs placeholder-gray-400"
                  />
                </div>
              </div>

              {/* Display Order & Active Status */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Display Sort Order</label>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: Number(e.target.value) || 0 })}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] outline-none"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2 cursor-pointer pb-2">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 text-[#174E37] rounded border-gray-300 focus:ring-[#174E37]"
                    />
                    <span className="font-bold text-gray-700 text-xs">Visible on Storefront</span>
                  </label>
                </div>
              </div>

              {editingCategory && (editingCategory.count || 0) > 0 && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-xs text-emerald-800">
                  <Package className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>
                    <strong>{editingCategory.count} products</strong> are currently mapped to this category.
                  </span>
                </div>
              )}

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !formData.name.trim()}
                  className="bg-[#174E37] hover:bg-[#123E2C] text-white px-5 py-2 rounded-lg font-bold text-xs shadow-2xs disabled:opacity-50 transition-colors flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingCategory ? 'Update Category' : 'Create Category'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. DELETE CATEGORY CONFIRMATION DIALOG */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-gray-900">Delete Category</h3>
              <p className="text-xs text-gray-500">
                Are you sure you want to delete <span className="font-bold text-gray-800">"{deleteTarget.name}"</span>?
              </p>
            </div>

            {/* If products are mapped to this category, offer reassign dropdown */}
            {(deleteTarget.count || 0) > 0 ? (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2.5 text-xs text-amber-900">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
                  <p>
                    <strong>{deleteTarget.count} products</strong> are currently mapped to this category. Select a target category to reassign them to:
                  </p>
                </div>
                <select
                  value={reassignTargetId}
                  onChange={(e) => setReassignTargetId(e.target.value)}
                  className="w-full p-2 border border-amber-300 rounded-lg bg-white text-xs font-semibold focus:ring-1 focus:ring-amber-500 outline-none"
                >
                  {categories
                    .filter(c => c.id !== deleteTarget.id)
                    .map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.count || 0} products)
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <p className="text-xs text-gray-500 text-center">
                This category has no mapped products and can be safely removed.
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting || ((deleteTarget.count || 0) > 0 && !reassignTargetId)}
                className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-bold text-xs shadow-2xs disabled:opacity-50 transition-colors"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. VIEW MAPPED PRODUCTS MODAL */}
      {viewingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-gray-200 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-[#174E37]" />
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Products Mapped to "{viewingCategory.name}"
                  </h3>
                  <span className="text-[11px] text-gray-500">
                    {viewingCategory.count || viewingCategory.products?.length || 0} total products in this category
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingCategory(null)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {loadingCategoryDetails ? (
                <div className="py-12 text-center text-gray-500">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#174E37] mb-2" />
                  <p className="text-xs">Loading mapped products...</p>
                </div>
              ) : !viewingCategory.products || viewingCategory.products.length === 0 ? (
                <div className="py-12 text-center text-gray-500">
                  <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold">No products currently mapped to this category.</p>
                  <Link
                    to="/admin/products"
                    className="inline-block mt-3 text-xs text-[#174E37] font-bold hover:underline"
                  >
                    Go to Products to Assign Categories →
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {viewingCategory.products.map((p: any) => (
                    <div
                      key={p.id}
                      className="p-3 bg-[#FAF9F6] border border-gray-200/80 rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.primaryImage || '/dummy-product.jpg'}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-contain bg-white border border-gray-200 p-0.5 flex-shrink-0"
                          onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-xs text-gray-900 block truncate">{p.name}</span>
                          <span className="text-[10px] text-gray-500 font-mono">SKU: {p.sku} · Stock: {p.stock}</span>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="font-extrabold text-xs text-gray-900 block">₹{p.price}</span>
                        <Link
                          to={`/product/${p.slug}`}
                          target="_blank"
                          className="text-[10px] text-[#174E37] font-semibold hover:underline inline-flex items-center gap-0.5"
                        >
                          <span>Storefront</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between flex-shrink-0">
              <Link
                to={`/admin/products?category=${encodeURIComponent(viewingCategory.name)}`}
                className="text-xs font-bold text-[#174E37] hover:underline flex items-center gap-1"
              >
                <span>Manage all in Products Table</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setViewingCategory(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
