import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Upload, Star, Edit, EyeOff, Eye, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';

export const AdminProductsPage: React.FC = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState<any[]>([]);
  const [total, setTotal] = useState(305);
  const [loading, setLoading] = useState(true);

  // Filters matching MA2 and A2
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [status, setStatus] = useState('All');
  const [stock, setStock] = useState('All stock');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add/Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: 'Diabetes care',
    dosageForm: 'Tablets',
    price: 499,
    mrp: 599,
    stock: 50,
    status: 'Published',
    shortBenefit: '',
    description: '',
    directions: '',
    composition: '',
    sideEffects: '',
    warnings: '',
    storage: '',
    primaryImage: '/dummy-product.jpg',
    secondaryImage: '/dummy-product.jpg',
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7
  });

  const statusTabs = ['All (305)', 'Published', 'Draft', 'Hidden'];

  useEffect(() => {
    fetchProducts();
  }, [search, category, status, stock, page]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: page.toString(),
        limit: '10'
      };
      if (search) params.search = search;
      if (category !== 'All categories') params.category = category;
      if (status !== 'All' && !status.startsWith('All')) params.status = status;
      if (stock !== 'All stock') params.stock = stock;

      const res = await api.getAdminProducts(params);
      if (res.success) {
        setProducts(res.data);
        if (res.total) setTotal(res.total);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      sku: `MED-${Math.floor(100 + Math.random() * 900)}`,
      category: 'Diabetes care',
      dosageForm: 'Tablets',
      price: 499,
      mrp: 599,
      stock: 50,
      status: 'Published',
      shortBenefit: '',
      description: '',
      directions: '',
      composition: '',
      sideEffects: '',
      warnings: '',
      storage: '',
      primaryImage: '/dummy-product.jpg',
      secondaryImage: '/dummy-product.jpg',
      isRxRequired: false,
      isReturnable: true,
      returnDays: 7
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (prod: any) => {
    setEditingProduct(prod);
    setFormData({ ...prod });
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, formData);
      } else {
        await api.createProduct(formData);
      }
      setIsModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      alert(err.message || 'Error saving product');
    }
  };

  const handleToggleHide = async (prod: any) => {
    const newStatus = prod.status === 'Hidden' ? 'Published' : 'Hidden';
    await api.updateProduct(prod.id, { status: newStatus });
    fetchProducts();
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(products.map(p => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleExportCSV = async () => {
    try {
      const csv = await api.exportProductsCSV();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'medstore-products.csv';
      a.click();
    } catch (e) {
      alert('Error exporting CSV');
    }
  };

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Top Search & +Add Button matching MA2 & A2 */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search name or SKU"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-[#174E37] outline-none"
          />
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-lg font-bold text-sm shadow-xs transition-colors flex-shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        {/* Horizontally scrollable status pills matching MA2 */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {statusTabs.map(tab => {
            const rawStatus = tab.startsWith('All') ? 'All' : tab;
            const isSelected = status === rawStatus || (status === 'All' && tab.startsWith('All'));

            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatus(rawStatus)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-[#174E37] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Secondary filters for desktop */}
        <div className="hidden md:grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="p-2 border rounded-lg text-xs font-semibold bg-white"
          >
            <option>All categories</option>
            <option>Diabetes care</option>
            <option>Heart health</option>
            <option>Digestive</option>
            <option>Pain relief</option>
          </select>
          <select
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className="p-2 border rounded-lg text-xs font-semibold bg-white"
          >
            <option>All stock</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock (≤10)</option>
            <option value="out_of_stock">Out of stock (0)</option>
          </select>
          <button
            type="button"
            onClick={handleExportCSV}
            className="py-2 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* MOBILE PRODUCT CARDS (Matching MA2. Product list.png) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-gray-500 bg-white rounded-xl">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500 bg-white rounded-xl">No products found</div>
        ) : (
          products.map((prod) => {
            const isLow = prod.stock > 0 && prod.stock <= 10;
            const isOut = prod.stock === 0;

            return (
              <div
                key={prod.id}
                className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex gap-3">
                  <img
                    src={prod.primaryImage || '/dummy-product.jpg'}
                    alt={prod.name}
                    className="w-16 h-16 object-contain rounded-lg bg-gray-50 border border-gray-200 flex-shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-sm text-gray-900 truncate">
                      {prod.name}
                    </h3>
                    <div className="text-xs text-gray-500 truncate">
                      {prod.sku} · {prod.category}
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="font-extrabold text-sm text-gray-900">
                        Rs. {prod.price}
                      </span>
                      {prod.mrp > prod.price && (
                        <span className="text-xs text-gray-400 line-through">
                          Rs. {prod.mrp}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status Badges Row matching MA2 */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  {isOut ? (
                    <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded">
                      Stock [0] out
                    </span>
                  ) : isLow ? (
                    <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded">
                      Stock [{prod.stock}] low
                    </span>
                  ) : (
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded">
                      Stock [{prod.stock}]
                    </span>
                  )}

                  <span className={`px-2 py-0.5 rounded border ${
                    prod.status === 'Published'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : prod.status === 'Draft'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-gray-100 text-gray-700 border-gray-200'
                  }`}>
                    {prod.status}
                  </span>

                  <span className="bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded flex items-center gap-1">
                    ★ {prod.rating} ({prod.reviewCount || 120})
                  </span>
                </div>

                {/* 3 Action Buttons matching MA2 */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(prod)}
                    className="py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 text-center"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/admin/ratings')}
                    className="py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 text-center"
                  >
                    Rating
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleHide(prod)}
                    className="py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 text-center"
                  >
                    {prod.status === 'Hidden' ? 'Show' : 'Hide'}
                  </button>
                </div>
              </div>
            );
          })
        )}

        {/* Load more button */}
        <button
          type="button"
          onClick={() => setPage(p => p + 1)}
          className="w-full py-3 bg-[#E6ECE4] border border-emerald-800/40 rounded-xl font-bold text-xs text-[#174E37] hover:bg-emerald-100 transition-colors"
        >
          Load more
        </button>
      </div>

      {/* DESKTOP PRODUCTS TABLE (Matching Wireframe A2) */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[#FAF9F6] border-b border-gray-200 text-gray-700 font-bold uppercase tracking-wider">
              <th className="p-3 w-8">
                <input
                  type="checkbox"
                  checked={selectedIds.length === products.length && products.length > 0}
                  onChange={handleSelectAll}
                  className="w-3.5 h-3.5 text-[#174E37]"
                />
              </th>
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Rating</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-medium">
            {products.map((prod) => (
              <tr key={prod.id} className="hover:bg-gray-50/70">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(prod.id)}
                    onChange={() => handleSelectOne(prod.id)}
                    className="w-3.5 h-3.5 text-[#174E37]"
                  />
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={prod.primaryImage || '/dummy-product.jpg'}
                      alt=""
                      className="w-8 h-8 object-contain rounded bg-gray-50 flex-shrink-0"
                      onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                    />
                    <div>
                      <div className="font-bold text-gray-900">{prod.name}</div>
                      <div className="text-[10px] text-gray-400">{prod.sku}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-gray-600">{prod.category}</td>
                <td className="p-3 font-bold text-gray-900">Rs. {prod.price}</td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    prod.stock === 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'
                  }`}>
                    {prod.stock}
                  </span>
                </td>
                <td className="p-3 text-gray-700">★ {prod.rating}</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-800">
                    {prod.status}
                  </span>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button
                    onClick={() => handleOpenEditModal(prod)}
                    className="text-xs text-[#174E37] hover:underline font-bold"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleHide(prod)}
                    className="text-xs text-gray-500 hover:underline"
                  >
                    {prod.status === 'Hidden' ? 'Show' : 'Hide'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="font-extrabold text-lg text-gray-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs md:text-sm">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Product Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">SKU</label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2 border rounded-lg bg-white"
                  >
                    <option value="Diabetes care">Diabetes care</option>
                    <option value="Heart health">Heart health</option>
                    <option value="Digestive">Digestive</option>
                    <option value="Pain relief">Pain relief</option>
                    <option value="Immunity">Immunity</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Price (Rs.)</label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full p-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">MRP (Rs.)</label>
                  <input
                    type="number"
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: Number(e.target.value) })}
                    className="w-full p-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Stock</label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full p-2 border rounded-lg"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Primary Image URL</label>
                <input
                  type="url"
                  value={formData.primaryImage}
                  onChange={(e) => setFormData({ ...formData, primaryImage: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#174E37] text-white rounded-lg text-xs font-bold hover:bg-[#123E2C]"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
