import React, { useState, useEffect, useRef } from 'react';
import {
  Layers,
  Plus,
  Search,
  Edit,
  Trash2,
  CheckCircle2,
  EyeOff,
  Eye,
  X,
  Package,
  Upload,
  Image as ImageIcon,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { api } from '../lib/api';

interface ComboItem {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  price: number;
  mrp?: number | null;
  image?: string | null;
  badge?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  product?: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    price: number;
    mrp: number;
    primaryImage: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export const AdminCombosPage: React.FC = () => {
  const [combos, setCombos] = useState<ComboItem[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'hidden'>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState<ComboItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ComboItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // File Picker Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultFormData = {
    productId: '',
    name: '',
    quantity: 2,
    price: 0,
    mrp: 0,
    image: '',
    badge: 'Popular',
    sortOrder: 0,
    isActive: true
  };

  const [formData, setFormData] = useState(defaultFormData);

  useEffect(() => {
    fetchCombos();
    fetchProducts();
  }, []);

  const fetchCombos = async () => {
    setLoading(true);
    try {
      const res = await api.getCombos();
      if (res && res.success && Array.isArray(res.data)) {
        setCombos(res.data);
      }
    } catch (e) {
      console.error('Failed to load combos', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await api.getAdminProducts({ limit: '100' });
      if (res && res.success && Array.isArray(res.data)) {
        setProducts(res.data);
      }
    } catch (e) {
      console.error('Failed to load products', e);
    }
  };

  const handleOpenAddModal = () => {
    setEditingCombo(null);
    const firstProd = products[0];
    const initialQty = 2;
    const initialPrice = firstProd ? Math.round(firstProd.price * initialQty * 0.9) : 0;
    const initialMrp = firstProd ? Math.round((firstProd.mrp || firstProd.price) * initialQty) : 0;

    setFormData({
      productId: firstProd?.id || '',
      name: `Pack of ${initialQty}`,
      quantity: initialQty,
      price: initialPrice,
      mrp: initialMrp,
      image: '',
      badge: 'Popular',
      sortOrder: combos.length + 1,
      isActive: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (combo: ComboItem) => {
    setEditingCombo(combo);
    setFormData({
      productId: combo.productId,
      name: combo.name,
      quantity: combo.quantity,
      price: combo.price,
      mrp: combo.mrp || 0,
      image: combo.image || '',
      badge: combo.badge || '',
      sortOrder: combo.sortOrder ?? 0,
      isActive: combo.isActive !== false
    });
    setIsModalOpen(true);
  };

  const handleProductChange = (productId: string) => {
    const selected = products.find(p => p.id === productId);
    if (!selected) return;

    setFormData(prev => ({
      ...prev,
      productId,
      price: Math.round(selected.price * prev.quantity * 0.9),
      mrp: Math.round((selected.mrp || selected.price) * prev.quantity)
    }));
  };

  const handleQuantityChange = (qty: number) => {
    const validQty = Math.max(1, qty);
    const selected = products.find(p => p.id === formData.productId);
    const autoPrice = selected ? Math.round(selected.price * validQty * 0.9) : formData.price;
    const autoMrp = selected ? Math.round((selected.mrp || selected.price) * validQty) : formData.mrp;

    setFormData(prev => ({
      ...prev,
      quantity: validQty,
      name: prev.name.startsWith('Pack of') ? `Pack of ${validQty}` : prev.name,
      price: autoPrice,
      mrp: autoMrp
    }));
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await api.uploadImage(file, `combo-${formData.productId || 'item'}`, 'combos');
      if (res.success && res.url) {
        setFormData(prev => ({ ...prev, image: res.url }));
        e.target.value = '';
        return;
      }
    } catch (err) {
      console.warn('Direct combo image upload failed, falling back to data URL:', err);
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData(prev => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.productId) {
      alert('Please select a product for this combo');
      return;
    }
    if (!formData.name.trim()) {
      alert('Please enter a combo name');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        quantity: Number(formData.quantity) || 2,
        price: Number(formData.price) || 0,
        mrp: formData.mrp ? Number(formData.mrp) : undefined,
        sortOrder: Number(formData.sortOrder) || 0
      };

      if (editingCombo) {
        await api.updateCombo(editingCombo.id, payload);
      } else {
        await api.createCombo(payload);
      }

      setIsModalOpen(false);
      fetchCombos();
    } catch (err: any) {
      alert(err.message || 'Error saving combo');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (combo: ComboItem) => {
    try {
      await api.updateCombo(combo.id, { isActive: !combo.isActive });
      fetchCombos();
    } catch (err: any) {
      alert(err.message || 'Error updating status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.deleteCombo(deleteTarget.id);
      setDeleteTarget(null);
      fetchCombos();
    } catch (err: any) {
      alert(err.message || 'Error deleting combo');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredCombos = combos.filter(c => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.badge && c.badge.toLowerCase().includes(q)) ||
      (c.product?.name && c.product.name.toLowerCase().includes(q)) ||
      (c.product?.sku && c.product.sku.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (statusFilter === 'active') return c.isActive !== false;
    if (statusFilter === 'hidden') return c.isActive === false;
    return true;
  });

  const totalActiveCombos = combos.filter(c => c.isActive !== false).length;
  const linkedProductIds = new Set(combos.map(c => c.productId));

  return (
    <div className="space-y-6">
      {/* 1. Header & Actions */}
      <div className="bg-white rounded-xl p-5 border border-gray-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-[#174E37]" />
            <span>Combo Management</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Create and manage product bundles and multi-pack combos with custom pricing, images, and discounts.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="bg-[#174E37] hover:bg-[#123E2C] text-white px-4 py-2.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-2xs self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Combo</span>
        </button>
      </div>

      {/* 2. Stats Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#174E37] flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-gray-900">{combos.length}</div>
            <div className="text-xs text-gray-500 font-semibold">Total Combos</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-emerald-800">{totalActiveCombos}</div>
            <div className="text-xs text-gray-500 font-semibold">Active on Storefront</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-[#174E37] flex items-center justify-center font-bold">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-black text-[#174E37]">{linkedProductIds.size}</div>
            <div className="text-xs text-gray-500 font-semibold">Products with Combos</div>
          </div>
        </div>
      </div>

      {/* 3. Filters & Search */}
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by combo name, product, or SKU..."
            className="w-full pl-9 pr-4 py-2 text-xs md:text-sm border border-gray-300 rounded-lg outline-none focus:ring-1 focus:ring-[#174E37] bg-white"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'active', 'hidden'] as const).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                statusFilter === tab
                  ? 'bg-[#174E37] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab === 'all' ? `All (${combos.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Combos List / Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500 font-semibold">
            Loading combos...
          </div>
        ) : filteredCombos.length === 0 ? (
          <div className="p-12 text-center text-gray-500 space-y-2">
            <Layers className="w-8 h-8 mx-auto text-gray-400" />
            <p className="font-bold text-sm text-gray-700">No combos found</p>
            <p className="text-xs text-gray-400">
              {searchQuery ? 'Try clearing your search query.' : 'Click "Add Combo" to create your first product bundle.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm border-collapse">
              <thead className="bg-gray-50/75 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Combo</th>
                  <th className="py-3 px-4">Linked Product</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Combo Price</th>
                  <th className="py-3 px-4">Savings</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCombos.map((combo) => {
                  const linked = combo.product;
                  const regularPrice = combo.mrp || (linked ? linked.price * combo.quantity : combo.price);
                  const savings = regularPrice - combo.price;
                  const savingsPercent = regularPrice > combo.price ? Math.round((savings / regularPrice) * 100) : 0;

                  return (
                    <tr key={combo.id} className="hover:bg-gray-50/50 transition-colors">
                      {/* Combo Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={combo.image || linked?.primaryImage || '/dummy-product.jpg'}
                            alt={combo.name}
                            className="w-12 h-12 rounded-lg object-contain bg-gray-50 border border-gray-200 flex-shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                          />
                          <div>
                            <div className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                              <span>{combo.name}</span>
                              {combo.badge && (
                                <span className="bg-amber-300 text-gray-950 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">
                                  {combo.badge}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-500 font-mono">
                              ID: {combo.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Linked Product */}
                      <td className="py-3.5 px-4">
                        {linked ? (
                          <div className="flex items-center gap-2">
                            <img
                              src={linked.primaryImage || '/dummy-product.jpg'}
                              alt={linked.name}
                              className="w-7 h-7 rounded object-contain bg-gray-50 border border-gray-100 flex-shrink-0"
                              onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-gray-900 truncate max-w-[180px]">
                                {linked.name}
                              </div>
                              <div className="text-[10px] text-gray-500">
                                {linked.sku} · ₹{linked.price}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">No product linked</span>
                        )}
                      </td>

                      {/* Quantity */}
                      <td className="py-3.5 px-4 font-bold text-gray-800">
                        {combo.quantity} units / pack
                      </td>

                      {/* Price */}
                      <td className="py-3.5 px-4">
                        <div className="font-black text-gray-900 text-sm">
                          ₹{combo.price}
                        </div>
                        {regularPrice > combo.price && (
                          <div className="text-[10px] text-gray-400 line-through">
                            MRP ₹{regularPrice}
                          </div>
                        )}
                      </td>

                      {/* Savings */}
                      <td className="py-3.5 px-4">
                        {savings > 0 ? (
                          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded text-[11px] font-extrabold whitespace-nowrap">
                            Save ₹{savings} ({savingsPercent}% off)
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(combo)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                            combo.isActive !== false
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                          }`}
                        >
                          {combo.isActive !== false ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(combo)}
                            className="p-1.5 text-gray-600 hover:text-[#174E37] hover:bg-gray-100 rounded-lg transition-colors"
                            title="Edit combo"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(combo)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete combo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Hidden File Input for Image Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* 5. ADD / EDIT COMBO MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#174E37] flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base md:text-lg text-gray-900">
                    {editingCombo ? 'Edit Combo' : 'Create New Combo'}
                  </h3>
                  <p className="text-xs text-gray-500">
                    Set up bundle quantity, special pricing, and imagery for this combo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveCombo} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs md:text-sm">
              {/* Linked Product Selection */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Linked Product *
                </label>
                <select
                  value={formData.productId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full p-2.5 border border-gray-300 rounded-lg bg-white focus:ring-1 focus:ring-[#174E37] outline-none font-medium"
                  required
                >
                  <option value="">Select a product to bundle</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) · Base Price ₹{p.price}
                    </option>
                  ))}
                </select>
              </div>

              {/* Combo Name & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Combo Title *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Pack of 2 (2 Bottles)"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Badge / Tag (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="e.g. Popular, Best Value, 10% Off"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                  />
                </div>
              </div>

              {/* Quantity, Combo Price & MRP */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Total Quantity *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => handleQuantityChange(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none font-bold"
                    required
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">Total items in pack</span>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Combo Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) || 0 })}
                    placeholder="e.g. 899"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none font-bold text-[#174E37]"
                    required
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">Customer price</span>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Regular MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: Number(e.target.value) || 0 })}
                    placeholder="e.g. 1198"
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">For strike-through savings</span>
                </div>
              </div>

              {/* Combo Image Upload & URL */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Combo Image (Image of the bundle / pack)
                </label>
                <div className="flex gap-3 items-center">
                  <div className="w-16 h-16 rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center flex-shrink-0 overflow-hidden relative">
                    {formData.image ? (
                      <img
                        src={formData.image}
                        alt="Preview"
                        className="w-full h-full object-contain"
                        onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Image</span>
                      </button>
                      {formData.image && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, image: '' })}
                          className="px-2.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="Or enter direct image URL (https://...)"
                      className="w-full p-2 border border-gray-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-[#174E37]"
                    />
                  </div>
                </div>
              </div>

              {/* Sort Order & Active Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Display Sort Order
                  </label>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value, 10) || 0 })}
                    className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#174E37]"></div>
                  </label>
                  <span className="font-bold text-gray-700 text-xs">
                    {formData.isActive ? 'Active on Storefront' : 'Hidden from Storefront'}
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#174E37] hover:bg-[#123E2C] text-white px-5 py-2 rounded-lg text-xs font-bold transition-colors disabled:opacity-50 shadow-2xs"
                >
                  {isSubmitting ? 'Saving...' : editingCombo ? 'Update Combo' : 'Create Combo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4">
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center font-bold">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-gray-900">
                Delete "{deleteTarget.name}"?
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Are you sure you want to delete this combo? Customers will no longer be able to select this bundle on the product details page.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-xs font-bold disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Combo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
