import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Download,
  Upload,
  Star,
  Edit,
  EyeOff,
  Eye,
  Trash2,
  X,
  Image as ImageIcon,
  Tag,
  Check,
  ChevronDown,
  Info,
  FileText,
  Layers,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Star as StarIcon
} from 'lucide-react';
import { api } from '../lib/api';
import { uploadOptimizedImageToR2 } from '../lib/r2-upload';
import { validateImageFile } from '../lib/image-optimizer';

export const AdminProductsPage: React.FC = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters matching MA2 and A2
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [status, setStatus] = useState('All');
  const [stock, setStock] = useState('All stock');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add/Edit Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [modalTab, setModalTab] = useState<'basic' | 'images' | 'details' | 'coupons' | 'combos'>('basic');
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [availableCategories, setAvailableCategories] = useState<any[]>([]);
  const [showQuickCategoryForm, setShowQuickCategoryForm] = useState(false);
  const [quickCategoryName, setQuickCategoryName] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  // Combos state for currently selected product
  const [productCombos, setProductCombos] = useState<any[]>([]);
  const [isCreatingCombo, setIsCreatingCombo] = useState(false);
  const [newComboData, setNewComboData] = useState({
    name: 'Pack of 2',
    quantity: 2,
    price: 0,
    mrp: 0,
    image: '',
    badge: 'Popular',
    isActive: true
  });
  const comboImageInputRef = useRef<HTMLInputElement>(null);

  // Refs for mobile/desktop file pickers
  const primaryFileInputRef = useRef<HTMLInputElement>(null);
  const secondaryFileInputRef = useRef<HTMLInputElement>(null);

  // R2 direct upload progress & retry state
  const [primaryUpload, setPrimaryUpload] = useState<{ uploading: boolean; progress: number; error: string | null; failedFile: File | null }>({
    uploading: false,
    progress: 0,
    error: null,
    failedFile: null
  });
  const [secondaryUpload, setSecondaryUpload] = useState<{ uploading: boolean; progress: number; error: string | null; failedFiles: File[] }>({
    uploading: false,
    progress: 0,
    error: null,
    failedFiles: []
  });
  const [comboUpload, setComboUpload] = useState<{ uploading: boolean; progress: number; error: string | null; failedFile: File | null }>({
    uploading: false,
    progress: 0,
    error: null,
    failedFile: null
  });

  const defaultFormData = {
    id: '',
    name: '',
    sku: '',
    categoryId: '',
    category: '',
    dosageForm: 'Tablets',
    brand: 'AyuLife Labs',
    manufacturer: 'AyuLife Pharmaceuticals Ltd.',
    packSize: '60 tablets',
    price: 499,
    mrp: 599,
    stock: 50,
    status: 'Published',
    shortBenefit: '',
    keyBenefitsText: '',
    description: '',
    uses: [''],
    directions: '',
    composition: '',
    sideEffects: '',
    warnings: '',
    storage: '',
    primaryImage: '/dummy-product.jpg',
    secondaryImages: [] as string[],
    attachedCouponIds: [] as string[],
    isRxRequired: false,
    isReturnable: true,
    returnDays: 7
  };

  const [formData, setFormData] = useState(defaultFormData);

  const statusTabs = [`All (${total})`, 'Published', 'Draft', 'Hidden'];

  useEffect(() => {
    fetchProducts();
    // Load available coupons
    api.getCoupons().then(res => {
      if (res && res.data) setAvailableCoupons(res.data);
    }).catch(() => {});
    // Load available categories
    api.getCategories(true).then(res => {
      if (res && res.data && Array.isArray(res.data)) {
        setAvailableCategories(res.data);
      }
    }).catch(() => {});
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
        setTotal(res.total ?? res.data.length ?? 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    const newId = `prod_${Date.now()}`;
    const defaultCat = availableCategories[0];
    setEditingProduct(null);
    setProductCombos([]);
    setFormData({
      ...defaultFormData,
      id: newId,
      sku: `MED-${Math.floor(100 + Math.random() * 900)}`,
      categoryId: defaultCat?.id || '',
      category: defaultCat?.name || ''
    });
    setNewComboData({
      name: 'Pack of 2',
      quantity: 2,
      price: Math.round(defaultFormData.price * 2 * 0.9),
      mrp: defaultFormData.mrp * 2,
      image: '',
      badge: 'Popular',
      isActive: true
    });
    setModalTab('basic');
    setPrimaryUpload({ uploading: false, progress: 0, error: null, failedFile: null });
    setSecondaryUpload({ uploading: false, progress: 0, error: null, failedFiles: [] });
    setComboUpload({ uploading: false, progress: 0, error: null, failedFile: null });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (prod: any) => {
    setPrimaryUpload({ uploading: false, progress: 0, error: null, failedFile: null });
    setSecondaryUpload({ uploading: false, progress: 0, error: null, failedFiles: [] });
    setComboUpload({ uploading: false, progress: 0, error: null, failedFile: null });
    setEditingProduct(prod);
    fetchProductCombos(prod.id);
    setNewComboData({
      name: 'Pack of 2',
      quantity: 2,
      price: Math.round((Number(prod.price) || 499) * 2 * 0.9),
      mrp: Math.round((Number(prod.mrp || prod.price) || 599) * 2),
      image: '',
      badge: 'Popular',
      isActive: true
    });

    // Prepare uses list
    let usesArr: string[] = [];
    if (Array.isArray(prod.uses)) {
      usesArr = prod.uses.filter(Boolean);
    } else if (typeof prod.uses === 'string') {
      usesArr = prod.uses.split('\n').filter(Boolean);
    }
    if (usesArr.length === 0) usesArr = [''];

    // Prepare secondary images (up to 4, deduplicated and excluding primary/dummy)
    const rawSecondary: string[] = [];
    if (prod.secondaryImage && prod.secondaryImage !== prod.primaryImage) {
      rawSecondary.push(prod.secondaryImage);
    }
    if (Array.isArray(prod.galleryImages)) {
      rawSecondary.push(...prod.galleryImages);
    }
    const secondary = Array.from(new Set(rawSecondary))
      .filter((img: string) => img && img !== prod.primaryImage && !(prod.primaryImage && prod.primaryImage !== '/dummy-product.jpg' && img === '/dummy-product.jpg'))
      .slice(0, 4);

    const catId = prod.categoryId || (typeof prod.category === 'object' ? prod.category?.id : '') || '';
    const catName = (typeof prod.category === 'object' ? prod.category?.name : prod.category) || '';

    setFormData({
      id: prod.id,
      name: prod.name || '',
      sku: prod.sku || '',
      categoryId: catId,
      category: catName,
      dosageForm: prod.dosageForm || 'Tablets',
      brand: prod.brand || 'MedStore Labs',
      manufacturer: prod.manufacturer || 'MedStore Health Technologies Pvt. Ltd.',
      packSize: prod.packSize || '60 tablets',
      price: Number(prod.price) || 0,
      mrp: Number(prod.mrp) || 0,
      stock: Number(prod.stock) || 0,
      status: prod.status || 'Published',
      shortBenefit: prod.shortBenefit || '',
      keyBenefitsText: Array.isArray(prod.keyBenefits)
        ? prod.keyBenefits.filter(Boolean).slice(0, 3).join(', ')
        : typeof prod.keyBenefits === 'string'
          ? prod.keyBenefits
          : '',
      description: prod.description || '',
      uses: usesArr,
      directions: prod.directions || '',
      composition: prod.composition || '',
      sideEffects: prod.sideEffects || '',
      warnings: prod.warnings || '',
      storage: prod.storage || '',
      primaryImage: prod.primaryImage || '/dummy-product.jpg',
      secondaryImages: secondary,
      attachedCouponIds: Array.isArray(prod.attachedCouponIds) ? prod.attachedCouponIds : [],
      isRxRequired: !!prod.isRxRequired,
      isReturnable: prod.isReturnable !== undefined ? !!prod.isReturnable : true,
      returnDays: Number(prod.returnDays) || 7
    });
    setModalTab('basic');
    setIsModalOpen(true);
  };

  const uploadPrimaryFile = async (file: File) => {
    setPrimaryUpload({ uploading: true, progress: 5, error: null, failedFile: null });
    try {
      validateImageFile(file, 'PRODUCT');
      const productId = formData.id || `prod_${Date.now()}`;
      const uploaded = await uploadOptimizedImageToR2({
        file,
        resourceType: 'PRODUCT',
        resourceId: productId,
        isPrimary: true,
        isDraft: !editingProduct,
        sortOrder: 0,
        onProgress: (pct) => setPrimaryUpload((prev) => ({ ...prev, progress: pct }))
      });
      setFormData((prev) => ({ ...prev, id: prev.id || productId, primaryImage: uploaded.publicUrl }));
      setPrimaryUpload({ uploading: false, progress: 100, error: null, failedFile: null });
    } catch (err: any) {
      setPrimaryUpload({
        uploading: false,
        progress: 0,
        error: err.message || 'Primary image upload failed',
        failedFile: file
      });
    }
  };

  const handlePrimaryFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await uploadPrimaryFile(file);
  };

  const uploadSecondaryBatch = async (filesToUpload: File[]) => {
    if (!filesToUpload.length) return;
    setSecondaryUpload({ uploading: true, progress: 5, error: null, failedFiles: [] });
    const productId = formData.id || `prod_${Date.now()}`;
    const progressByFile = new Array(filesToUpload.length).fill(0);
    const failed: File[] = [];
    let lastErr: string | null = null;

    const results = await Promise.all(
      filesToUpload.map(async (file, i) => {
        try {
          validateImageFile(file, 'PRODUCT');
          const res = await uploadOptimizedImageToR2({
            file,
            resourceType: 'PRODUCT',
            resourceId: productId,
            isPrimary: false,
            isDraft: !editingProduct,
            sortOrder: formData.secondaryImages.length + i + 1,
            onProgress: (pct) => {
              progressByFile[i] = pct;
              const avg = Math.round(progressByFile.reduce((a, b) => a + b, 0) / filesToUpload.length);
              setSecondaryUpload((prev) => ({ ...prev, progress: avg }));
            }
          });
          return res.publicUrl;
        } catch (err: any) {
          failed.push(file);
          lastErr = err.message || 'Gallery upload failed';
          return null;
        }
      })
    );

    const uploadedUrls = results.filter((u): u is string => Boolean(u));

    if (uploadedUrls.length > 0) {
      setFormData((prev) => ({
        ...prev,
        id: prev.id || productId,
        secondaryImages: [...prev.secondaryImages, ...uploadedUrls].slice(0, 4)
      }));
    }

    setSecondaryUpload({
      uploading: false,
      progress: failed.length === 0 ? 100 : 0,
      error: lastErr,
      failedFiles: failed
    });
  };

  const handleSecondaryFilesSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    const remaining = 4 - formData.secondaryImages.length;
    if (remaining <= 0) {
      alert('Maximum 4 secondary images allowed.');
      return;
    }

    const toProcess = selectedFiles.slice(0, remaining);
    await uploadSecondaryBatch(toProcess);
  };

  const handleRemoveSecondaryImage = (idx: number) => {
    if (!window.confirm('Remove this gallery image?')) return;
    setFormData(prev => ({
      ...prev,
      secondaryImages: prev.secondaryImages.filter((_, i) => i !== idx)
    }));
  };

  const handleMoveSecondaryImage = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= formData.secondaryImages.length) return;
    setFormData((prev) => {
      const next = [...prev.secondaryImages];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, secondaryImages: next };
    });
  };

  const handlePromoteSecondaryToPrimary = (idx: number) => {
    const chosen = formData.secondaryImages[idx];
    if (!chosen) return;
    setFormData((prev) => {
      const remaining = prev.secondaryImages.filter((_, i) => i !== idx);
      if (prev.primaryImage && prev.primaryImage !== '/dummy-product.jpg') {
        remaining.splice(idx, 0, prev.primaryImage);
      }
      return {
        ...prev,
        primaryImage: chosen,
        secondaryImages: remaining.slice(0, 4)
      };
    });
  };

  const fetchProductCombos = async (prodId: string) => {
    if (!prodId) return;
    try {
      const res = await api.getCombos({ productId: prodId });
      if (res && res.success && Array.isArray(res.data)) {
        setProductCombos(res.data);
      }
    } catch (e) {
      console.warn('Could not load combos for product:', e);
    }
  };

  const uploadComboFile = async (file: File) => {
    setComboUpload({ uploading: true, progress: 5, error: null, failedFile: null });
    try {
      validateImageFile(file, 'COMBO');
      const uploaded = await uploadOptimizedImageToR2({
        file,
        resourceType: 'COMBO',
        resourceId: `combo_${formData.id || 'prod'}`,
        isPrimary: true,
        isDraft: true,
        onProgress: (pct) => setComboUpload((prev) => ({ ...prev, progress: pct }))
      });
      setNewComboData((prev) => ({ ...prev, image: uploaded.publicUrl }));
      setComboUpload({ uploading: false, progress: 100, error: null, failedFile: null });
    } catch (err: any) {
      setComboUpload({
        uploading: false,
        progress: 0,
        error: err.message || 'Combo image upload failed',
        failedFile: file
      });
    }
  };

  const handleComboImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await uploadComboFile(file);
  };

  const handleSaveNewCombo = async () => {
    if (!formData.id) {
      alert('Please save the product basic info first.');
      return;
    }
    if (!newComboData.name.trim()) {
      alert('Please enter a combo name (e.g. Pack of 2).');
      return;
    }

    setIsCreatingCombo(true);
    try {
      const qty = Number(newComboData.quantity) || 2;
      const calculatedPrice = Number(newComboData.price) || Math.round(Number(formData.price) * qty * 0.9);
      const calculatedMrp = Number(newComboData.mrp) || Math.round(Number(formData.mrp || formData.price) * qty);

      await api.createCombo({
        ...newComboData,
        productId: formData.id,
        quantity: qty,
        price: calculatedPrice,
        mrp: calculatedMrp,
        sortOrder: productCombos.length + 1
      });

      await fetchProductCombos(formData.id);

      setNewComboData({
        name: `Pack of ${qty + 1}`,
        quantity: qty + 1,
        price: Math.round(Number(formData.price) * (qty + 1) * 0.85),
        mrp: Math.round(Number(formData.mrp || formData.price) * (qty + 1)),
        image: '',
        badge: 'Best Value',
        isActive: true
      });
      alert('Combo pack created successfully and linked to product!');
    } catch (err: any) {
      alert(err.message || 'Error creating combo');
    } finally {
      setIsCreatingCombo(false);
    }
  };

  const handleDeleteCombo = async (comboId: string) => {
    if (!confirm('Are you sure you want to remove this combo pack?')) return;
    try {
      await api.deleteCombo(comboId);
      await fetchProductCombos(formData.id);
    } catch (err: any) {
      alert(err.message || 'Error deleting combo');
    }
  };

  const handleToggleCoupon = (couponCodeOrId: string) => {
    setFormData(prev => {
      const exists = prev.attachedCouponIds.includes(couponCodeOrId);
      return {
        ...prev,
        attachedCouponIds: exists
          ? prev.attachedCouponIds.filter(id => id !== couponCodeOrId)
          : [...prev.attachedCouponIds, couponCodeOrId]
      };
    });
  };

  const handleAddUseItem = () => {
    setFormData(prev => ({ ...prev, uses: [...prev.uses, ''] }));
  };

  const handleUpdateUseItem = (idx: number, val: string) => {
    setFormData(prev => {
      const next = [...prev.uses];
      next[idx] = val;
      return { ...prev, uses: next };
    });
  };

  const handleRemoveUseItem = (idx: number) => {
    setFormData(prev => ({
      ...prev,
      uses: prev.uses.filter((_, i) => i !== idx)
    }));
  };

  const handleQuickCreateCategory = async () => {
    const trimmed = quickCategoryName.trim();
    if (!trimmed) {
      alert('Please enter a category name.');
      return;
    }
    setIsCreatingCategory(true);
    try {
      const res = await api.createCategory({ name: trimmed, isActive: true });
      if (res?.success && res.data) {
        const createdCat = res.data;
        setAvailableCategories(prev => [...prev, createdCat]);
        setFormData(prev => ({
          ...prev,
          categoryId: createdCat.id,
          category: createdCat.name
        }));
        setQuickCategoryName('');
        setShowQuickCategoryForm(false);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create category');
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCategoryId = formData.categoryId || availableCategories.find(c => c.name === formData.category)?.id || '';
    if (!resolvedCategoryId && !formData.category) {
      alert('Please select or create a category first.');
      return;
    }
    try {
      const cleanUses = formData.uses.filter(u => u.trim().length > 0);
      const cleanKeyBenefits = formData.keyBenefitsText
        .split(',')
        .map((b) => b.trim())
        .filter((b) => b.length > 0)
        .slice(0, 3);
      const payload = {
        ...formData,
        categoryId: resolvedCategoryId,
        keyBenefits: cleanKeyBenefits,
        uses: cleanUses.length > 0 ? cleanUses : [formData.shortBenefit || 'Supports general health and wellness'],
        secondaryImage: formData.secondaryImages[0] || '',
        galleryImages: formData.secondaryImages
      };

      if (editingProduct) {
        await api.updateProduct(editingProduct.id, payload);
      } else {
        await api.createProduct(payload);
      }
      setIsModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      alert(err.message || 'Error saving product');
    }
  };

  const handleToggleHide = async (prod: any) => {
    const newStatus = prod.status === 'Hidden' ? 'Published' : 'Hidden';
    try {
      await api.updateProduct(prod.id, { status: newStatus });
      fetchProducts();
    } catch (err: any) {
      alert(err.message || 'Failed to update product visibility');
    }
  };

  const handleDeleteProduct = async (prod: any) => {
    if (!window.confirm(`Permanently delete "${prod.name}"? This will remove the product and its combos/reviews from the database.`)) {
      return;
    }
    try {
      await api.deleteProduct(prod.id);
      setSelectedIds(prev => prev.filter(id => id !== prod.id));
      fetchProducts();
    } catch (err: any) {
      alert(err.message || 'Failed to delete product');
    }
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
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-[#174E37] outline-none"
          />
          <button
            type="button"
            onClick={() => navigate('/admin/categories')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-lg font-bold text-xs shadow-xs transition-colors flex-shrink-0"
          >
            <span>Categories</span>
          </button>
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
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setCategory(e.target.value)}
            className="p-2 border rounded-lg text-xs font-semibold bg-white"
          >
            <option>All categories</option>
            {availableCategories.map(cat => (
              <option key={cat.id} value={cat.name}>{cat.name}</option>
            ))}
          </select>
          <select
            value={stock}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStock(e.target.value)}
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
                    ★ {prod.rating} ({prod.reviewCount ?? 0})
                  </span>
                </div>

                {/* 4 Action Buttons (Edit, Rating, Hide/Show, Delete) */}
                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(prod)}
                    className="py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 text-center"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/ratings?productId=${prod.id}`)}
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
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(prod)}
                    className="py-1.5 border border-red-200 bg-red-50/70 rounded-lg text-xs font-bold text-red-700 hover:bg-red-100 text-center"
                  >
                    Delete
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
                <td className="p-3 text-gray-700">★ {prod.rating ?? 0} ({prod.reviewCount ?? 0})</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-800">
                    {prod.status}
                  </span>
                </td>
                <td className="p-3 text-right space-x-2 whitespace-nowrap">
                  <button
                    onClick={() => handleOpenEditModal(prod)}
                    className="text-xs text-[#174E37] hover:underline font-bold"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => navigate(`/admin/ratings?productId=${prod.id}`)}
                    className="text-xs text-amber-700 hover:underline font-bold"
                  >
                    Rating
                  </button>
                  <button
                    onClick={() => handleToggleHide(prod)}
                    className="text-xs text-gray-500 hover:underline font-semibold"
                  >
                    {prod.status === 'Hidden' ? 'Show' : 'Hide'}
                  </button>
                  <button
                    onClick={() => handleDeleteProduct(prod)}
                    className="text-xs text-red-600 hover:underline font-bold"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 sm:px-6 pt-4 pb-3 border-b border-gray-200 flex-shrink-0">
              <div className="min-w-0 pr-2">
                <h3 className="font-extrabold text-base md:text-lg text-gray-900 truncate">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h3>
                <p className="text-[11px] md:text-xs text-gray-500 truncate">
                  {editingProduct ? `SKU: ${formData.sku}` : 'Fill in product details and media'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs Navigation */}
            <div className="flex items-center gap-1.5 overflow-x-auto px-4 sm:px-6 py-2.5 scrollbar-none border-b border-gray-100 bg-gray-50/40 text-xs font-bold flex-shrink-0">
              <button
                type="button"
                onClick={() => setModalTab('basic')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  modalTab === 'basic' ? 'bg-[#174E37] text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Basic & Pricing</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('images')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  modalTab === 'images' ? 'bg-[#174E37] text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Images ({formData.secondaryImages.length + 1})</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('details')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  modalTab === 'details' ? 'bg-[#174E37] text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>Details & Medical</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('coupons')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  modalTab === 'coupons' ? 'bg-[#174E37] text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Coupons ({formData.attachedCouponIds.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('combos')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                  modalTab === 'combos' ? 'bg-[#174E37] text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Combos / Packs ({productCombos.length})</span>
              </button>
            </div>

            {/* Hidden File Pickers for Mobile & Desktop */}
            <input
              ref={primaryFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePrimaryFileSelect}
            />
            <input
              ref={secondaryFileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleSecondaryFilesSelect}
            />
            <input
              ref={comboImageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleComboImageUpload}
            />

            {/* Modal Body / Form */}
            <form onSubmit={handleSaveProduct} className="flex-1 flex flex-col min-h-0 overflow-hidden text-xs md:text-sm">
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
              {/* TAB 1: BASIC INFORMATION & PRICING */}
              {modalTab === 'basic' && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Product Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Glucocare Forte"
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">SKU *</label>
                      <input
                        type="text"
                        value={formData.sku}
                        onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                        placeholder="e.g. MED-GLU-001"
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Brand Name</label>
                      <input
                        type="text"
                        value={formData.brand}
                        onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                        placeholder="e.g. AyuLife Labs"
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-bold text-gray-700">Category *</label>
                        <button
                          type="button"
                          onClick={() => setShowQuickCategoryForm(prev => !prev)}
                          className="text-[11px] font-bold text-[#174E37] hover:underline flex items-center gap-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{showQuickCategoryForm ? 'Cancel' : 'Create Category'}</span>
                        </button>
                      </div>
                      {showQuickCategoryForm && (
                        <div className="mb-2 flex items-center gap-1.5 p-2 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                          <input
                            type="text"
                            value={quickCategoryName}
                            onChange={(e) => setQuickCategoryName(e.target.value)}
                            placeholder="New category name"
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-[#174E37] outline-none"
                          />
                          <button
                            type="button"
                            disabled={isCreatingCategory}
                            onClick={handleQuickCreateCategory}
                            className="px-2.5 py-1.5 bg-[#174E37] hover:bg-[#123E2C] text-white text-xs font-bold rounded-md disabled:opacity-60 whitespace-nowrap"
                          >
                            {isCreatingCategory ? 'Saving...' : 'Create'}
                          </button>
                        </div>
                      )}
                      <select
                        value={formData.categoryId || availableCategories.find(c => c.name === formData.category)?.id || ''}
                        onChange={(e) => {
                          const selected = availableCategories.find(c => c.id === e.target.value);
                          setFormData({
                            ...formData,
                            categoryId: selected?.id || e.target.value,
                            category: selected?.name || e.target.value
                          });
                        }}
                        className="w-full p-2.5 border border-gray-300 rounded-lg bg-white focus:ring-1 focus:ring-[#174E37] outline-none"
                      >
                        {availableCategories.length === 0 ? (
                          <option value="">No categories yet — click "+ Create Category" above</option>
                        ) : (
                          availableCategories.map(cat => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name} {!cat.isActive ? '(Inactive)' : ''}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Dosage Form *</label>
                      <select
                        value={formData.dosageForm}
                        onChange={(e) => setFormData({ ...formData, dosageForm: e.target.value })}
                        className="w-full p-2.5 border border-gray-300 rounded-lg bg-white focus:ring-1 focus:ring-[#174E37] outline-none"
                      >
                        <option value="Tablets">Tablets</option>
                        <option value="Syrups and juices">Syrups and juices</option>
                        <option value="Powders">Powders</option>
                        <option value="Combos">Combos</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Pack Size</label>
                      <input
                        type="text"
                        value={formData.packSize}
                        onChange={(e) => setFormData({ ...formData, packSize: e.target.value })}
                        placeholder="e.g. 60 tablets / 200 ml"
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Manufacturer</label>
                      <input
                        type="text"
                        value={formData.manufacturer}
                        onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                        placeholder="e.g. AyuLife Pharmaceuticals Ltd."
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Price (Rs.) *</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">MRP (Rs.) *</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.mrp}
                        onChange={(e) => setFormData({ ...formData, mrp: Number(e.target.value) })}
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Stock *</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.stock}
                        onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Catalog Status</label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className="w-full p-2.5 border border-gray-300 rounded-lg bg-white focus:ring-1 focus:ring-[#174E37] outline-none"
                      >
                        <option value="Published">Published (Active)</option>
                        <option value="Draft">Draft</option>
                        <option value="Hidden">Hidden</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Return Window (Days)</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.returnDays}
                        onChange={(e) => setFormData({ ...formData, returnDays: Number(e.target.value) })}
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-5 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                      <input
                        type="checkbox"
                        checked={formData.isRxRequired}
                        onChange={(e) => setFormData({ ...formData, isRxRequired: e.target.checked })}
                        className="w-4 h-4 text-[#174E37] rounded border-gray-300 focus:ring-[#174E37]"
                      />
                      <span>Requires Prescription (Rx)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-800">
                      <input
                        type="checkbox"
                        checked={formData.isReturnable}
                        onChange={(e) => setFormData({ ...formData, isReturnable: e.target.checked })}
                        className="w-4 h-4 text-[#174E37] rounded border-gray-300 focus:ring-[#174E37]"
                      />
                      <span>Product is Returnable</span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 2: IMAGES (MOBILE UPLOAD & GALLERY) */}
              {modalTab === 'images' && (
                <div className="space-y-5">
                  {/* Primary Image Upload (Clean grid matching Secondary layout) */}
                  <div className="bg-gray-50/80 p-3.5 sm:p-4 rounded-xl border border-gray-200">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="font-bold text-gray-900 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-[#174E37] flex-shrink-0" />
                        <span>Primary Display Image *</span>
                      </label>
                      <span className="text-[11px] font-bold text-[#174E37] bg-emerald-100 px-2.5 py-0.5 rounded-full flex-shrink-0">
                        {formData.primaryImage && formData.primaryImage !== '/dummy-product.jpg' ? 'Selected' : 'Required'}
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-500 mb-3">
                      Main cover image shown on listing cards and product detail hero.
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {formData.primaryImage && formData.primaryImage !== '/dummy-product.jpg' && (
                        <div className="relative aspect-square rounded-lg bg-white border border-gray-300 p-1 flex items-center justify-center overflow-hidden group shadow-xs">
                          <img
                            src={formData.primaryImage}
                            alt="Primary preview"
                            className="w-full h-full object-contain mix-blend-multiply"
                            onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Remove primary image?')) {
                                setFormData({ ...formData, primaryImage: '/dummy-product.jpg' });
                              }
                            }}
                            className="absolute top-1 right-1 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition-transform group-hover:scale-105"
                            title="Remove primary image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded">
                            Primary
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={primaryUpload.uploading}
                        onClick={() => primaryFileInputRef.current?.click()}
                        className="aspect-square rounded-lg border-2 border-dashed border-[#174E37]/50 hover:border-[#174E37] disabled:opacity-60 bg-white hover:bg-emerald-50/50 flex flex-col items-center justify-center gap-1.5 transition-colors p-2 text-center"
                      >
                        <Plus className="w-5 h-5 text-[#174E37]" />
                        <span className="text-xs font-bold text-[#174E37]">
                          {primaryUpload.uploading
                            ? `${primaryUpload.progress}%`
                            : formData.primaryImage && formData.primaryImage !== '/dummy-product.jpg'
                              ? 'Change Image'
                              : 'Upload to R2'}
                        </span>
                        <span className="text-[10px] text-gray-400">WebP optimized · max 5MB</span>
                      </button>
                    </div>
                    {primaryUpload.uploading && (
                      <div className="mt-2 space-y-1">
                        <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-[#174E37] transition-all" style={{ width: `${primaryUpload.progress}%` }} />
                        </div>
                        <p className="text-[11px] font-semibold text-[#174E37]">Optimizing & uploading primary image... {primaryUpload.progress}%</p>
                      </div>
                    )}
                    {primaryUpload.error && (
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-red-600 font-semibold">
                        <span className="flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {primaryUpload.error}</span>
                        {primaryUpload.failedFile && (
                          <button type="button" onClick={() => uploadPrimaryFile(primaryUpload.failedFile!)} className="px-2 py-1 bg-amber-50 border border-amber-300 text-amber-800 rounded flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" /> Retry
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Secondary Images (Max 4) */}
                  <div className="bg-gray-50/80 p-3.5 rounded-xl border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-bold text-gray-900 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-[#174E37]" />
                        <span>Secondary / Gallery Images (Max 4)</span>
                      </label>
                      <span className="text-[11px] font-bold text-[#174E37] bg-emerald-100 px-2 py-0.5 rounded-full">
                        {formData.secondaryImages.length} / 4 added
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-500 mb-3">
                      Add up to 4 alternate angle or package images for the product detail image slider.
                    </p>

                    {/* Thumbnails Grid (Up to 4 + Add Box) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {formData.secondaryImages.map((imgUrl, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg bg-white border border-gray-300 p-1 flex items-center justify-center overflow-hidden group shadow-xs">
                          <img
                            src={imgUrl}
                            alt={`Secondary ${idx + 1}`}
                            className="w-full h-full object-contain mix-blend-multiply"
                            onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSecondaryImage(idx)}
                            className="absolute top-1 right-1 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition-transform group-hover:scale-105"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between gap-1">
                            <span className="bg-black/60 text-white text-[9px] px-1 rounded">#{idx + 1}</span>
                            <div className="flex items-center gap-0.5 bg-white/95 rounded border border-gray-200 px-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveSecondaryImage(idx, -1)}
                                className="p-0.5 text-gray-700 hover:text-[#174E37] disabled:opacity-30"
                                title="Move left"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePromoteSecondaryToPrimary(idx)}
                                className="p-0.5 text-amber-600 hover:text-amber-700"
                                title="Set as primary image"
                              >
                                <StarIcon className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === formData.secondaryImages.length - 1}
                                onClick={() => handleMoveSecondaryImage(idx, 1)}
                                className="p-0.5 text-gray-700 hover:text-[#174E37] disabled:opacity-30"
                                title="Move right"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Add Secondary Image Box */}
                      {formData.secondaryImages.length < 4 && (
                        <button
                          type="button"
                          disabled={secondaryUpload.uploading}
                          onClick={() => secondaryFileInputRef.current?.click()}
                          className="aspect-square rounded-lg border-2 border-dashed border-[#174E37]/50 hover:border-[#174E37] disabled:opacity-60 bg-white hover:bg-emerald-50/50 flex flex-col items-center justify-center gap-1.5 transition-colors p-2 text-center"
                        >
                          <Plus className="w-5 h-5 text-[#174E37]" />
                          <span className="text-xs font-bold text-[#174E37]">
                            {secondaryUpload.uploading ? `${secondaryUpload.progress}%` : 'Upload to R2'}
                          </span>
                          <span className="text-[10px] text-gray-400">WebP · max 5MB</span>
                        </button>
                      )}
                    </div>
                    {secondaryUpload.uploading && (
                      <div className="mt-2 space-y-1">
                        <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-[#174E37] transition-all" style={{ width: `${secondaryUpload.progress}%` }} />
                        </div>
                        <p className="text-[11px] font-semibold text-[#174E37]">Optimizing & uploading gallery images... {secondaryUpload.progress}%</p>
                      </div>
                    )}
                    {secondaryUpload.error && (
                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-red-600 font-semibold">
                        <span className="flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {secondaryUpload.error}</span>
                        {secondaryUpload.failedFiles.length > 0 && (
                          <button type="button" onClick={() => uploadSecondaryBatch(secondaryUpload.failedFiles)} className="px-2 py-1 bg-amber-50 border border-amber-300 text-amber-800 rounded flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" /> Retry Failed
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: DETAILS & MEDICAL (Displayed on Product Page) */}
              {modalTab === 'details' && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Short Benefit / Subtitle</label>
                    <input
                      type="text"
                      value={formData.shortBenefit}
                      onChange={(e) => setFormData({ ...formData, shortBenefit: e.target.value })}
                      placeholder="e.g. Supports healthy blood sugar & glucose metabolism"
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                    />
                    <span className="text-[11px] text-gray-400 mt-0.5 block">
                      Displayed right under the product title on the product detail hero section.
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">
                      Key Benefits (Comma Separated, Max 3 Points)
                    </label>
                    <input
                      type="text"
                      value={formData.keyBenefitsText}
                      onChange={(e) => setFormData({ ...formData, keyBenefitsText: e.target.value })}
                      placeholder="e.g. Boosts Immunity, Improves Digestion, 100% Natural Formula"
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                    />
                    <span className="text-[11px] text-gray-400 mt-0.5 block">
                      Add up to 3 comma-separated highlights shown just above &ldquo;100% Herbal / GMP Certified&rdquo; on the product page (
                      {formData.keyBenefitsText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3).length} / 3 points).
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Full Description</label>
                    <textarea
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Comprehensive clinical or herbal description of the formulation..."
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                    />
                  </div>

                  {/* Uses & Benefits (Dynamic Bullet points) */}
                  <div className="bg-gray-50/80 p-3 rounded-xl border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-bold text-gray-900">Uses & Benefits (Bullet Points)</label>
                      <button
                        type="button"
                        onClick={handleAddUseItem}
                        className="text-xs text-[#174E37] hover:underline font-bold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Benefit</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {formData.uses.map((useText, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={useText}
                            onChange={(e) => handleUpdateUseItem(idx, e.target.value)}
                            placeholder={`Benefit #${idx + 1} (e.g. Helps maintain healthy glycemic balance)`}
                            className="flex-1 p-2 bg-white border border-gray-300 rounded-lg text-xs focus:ring-1 focus:ring-[#174E37] outline-none"
                          />
                          {formData.uses.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveUseItem(idx)}
                              className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                              title="Delete point"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Directions and Dosage</label>
                    <textarea
                      rows={2}
                      value={formData.directions}
                      onChange={(e) => setFormData({ ...formData, directions: e.target.value })}
                      placeholder="e.g. Take 1 tablet twice daily 30 minutes before meals with warm water, or as advised by physician."
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Composition & Active Ingredients</label>
                    <textarea
                      rows={2}
                      value={formData.composition}
                      onChange={(e) => setFormData({ ...formData, composition: e.target.value })}
                      placeholder="e.g. Gymnema Sylvestre Extract 250mg, Karela Extract 150mg, Jamun Seed 100mg..."
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Side Effects</label>
                      <textarea
                        rows={2}
                        value={formData.sideEffects}
                        onChange={(e) => setFormData({ ...formData, sideEffects: e.target.value })}
                        placeholder="e.g. Generally well tolerated under recommended intake."
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-gray-700 mb-1">Warnings & Precautions</label>
                      <textarea
                        rows={2}
                        value={formData.warnings}
                        onChange={(e) => setFormData({ ...formData, warnings: e.target.value })}
                        placeholder="e.g. Consult physician if pregnant, lactating or taking prescription medication."
                        className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Storage Conditions</label>
                    <input
                      type="text"
                      value={formData.storage}
                      onChange={(e) => setFormData({ ...formData, storage: e.target.value })}
                      placeholder="e.g. Store in a cool, dry place away from direct sunlight and moisture."
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-1 focus:ring-[#174E37] outline-none"
                    />
                  </div>
                </div>
              )}

              {/* TAB 4: ATTACH COUPONS */}
              {modalTab === 'coupons' && (
                <div className="space-y-3.5">
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Attach Available Coupons</h4>
                    <p className="text-xs text-gray-500">
                      Select coupons eligible for discount when purchasing this product.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(availableCoupons.length > 0 ? availableCoupons : [
                      { id: 'cpn_1', code: 'NEW50', type: 'flat', value: 50, minOrder: 500, description: 'Flat Rs. 50 OFF on orders above Rs. 500' },
                      { id: 'cpn_2', code: 'AYU15', type: 'percentage', value: 15, maxDiscount: 150, minOrder: 800, description: '15% OFF up to Rs. 150' },
                      { id: 'cpn_3', code: 'HEALTH20', type: 'percentage', value: 20, maxDiscount: 200, minOrder: 1000, description: '20% OFF on wellness orders' },
                      { id: 'cpn_4', code: 'FREEDEL', type: 'free_delivery', value: 0, minOrder: 400, description: 'Free Shipping on orders above Rs. 400' }
                    ]).map((cpn) => {
                      const isSelected = formData.attachedCouponIds.includes(cpn.id) || formData.attachedCouponIds.includes(cpn.code);

                      return (
                        <div
                          key={cpn.id || cpn.code}
                          onClick={() => handleToggleCoupon(cpn.id || cpn.code)}
                          className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                            isSelected
                              ? 'bg-emerald-50/70 border-[#174E37] ring-1 ring-[#174E37]'
                              : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                            isSelected ? 'bg-[#174E37] text-white' : 'border border-gray-300'
                          }`}>
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-gray-900 tracking-wider text-xs">
                                {cpn.code}
                              </span>
                              <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded">
                                {cpn.type === 'percentage' ? `${cpn.value}% OFF` : cpn.type === 'free_delivery' ? 'FREE DELIVERY' : `Rs. ${cpn.value} OFF`}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-600 mt-0.5 truncate">
                              {cpn.description || `Min order Rs. ${cpn.minOrder || 0}`}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {formData.attachedCouponIds.length > 0 && (
                    <div className="p-2.5 bg-emerald-50 rounded-lg text-xs text-[#174E37] font-semibold flex items-center gap-2">
                      <Tag className="w-4 h-4 flex-shrink-0" />
                      <span>{formData.attachedCouponIds.length} coupon(s) currently attached to this product.</span>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: COMBOS & PACK BUNDLES */}
              {modalTab === 'combos' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Product Combos & Pack Bundles</h4>
                      <p className="text-xs text-gray-500">
                        Combos attached to this product appear as quantity bundle options on the product details page.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/admin/combos')}
                      className="text-xs font-bold text-[#174E37] hover:underline whitespace-nowrap self-start sm:self-auto"
                    >
                      Open Combos Manager →
                    </button>
                  </div>

                  {/* Existing Combos for this product */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                      Active Combos for this Product ({productCombos.length})
                    </label>
                    {productCombos.length === 0 ? (
                      <div className="text-center py-6 px-4 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-gray-500 text-xs">
                        No custom combos created for this product yet. Add one below to offer bundle savings (e.g. Pack of 2, Pack of 3).
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {productCombos.map((combo) => (
                          <div
                            key={combo.id}
                            className="p-3 bg-white border border-gray-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={combo.image || formData.primaryImage || '/dummy-product.jpg'}
                                alt={combo.name}
                                className="w-12 h-12 object-contain rounded-lg border border-gray-100 bg-gray-50 p-1 flex-shrink-0"
                                onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-gray-900 truncate">
                                  {combo.name}
                                </div>
                                <div className="text-xs font-black text-[#174E37] mt-0.5">
                                  ₹{combo.price}
                                  {combo.mrp && <span className="text-gray-400 font-normal line-through ml-1 text-[10px]">₹{combo.mrp}</span>}
                                </div>
                                <span className="text-[10px] text-gray-500">
                                  {combo.quantity} units {combo.badge ? `· ${combo.badge}` : ''}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCombo(combo.id)}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                              title="Delete Combo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add New Combo Card */}
                  <div className="p-3.5 bg-gray-50/80 rounded-xl border border-gray-200 space-y-3">
                    <h5 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-[#174E37]" />
                      <span>Create New Combo for this Product</span>
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Combo Title</label>
                        <input
                          type="text"
                          value={newComboData.name}
                          onChange={(e) => setNewComboData({ ...newComboData, name: e.target.value })}
                          placeholder="e.g. Pack of 2"
                          className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-[#174E37]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Total Quantity (Units)</label>
                        <input
                          type="number"
                          min="2"
                          value={newComboData.quantity}
                          onChange={(e) => {
                            const q = Math.max(1, Number(e.target.value) || 2);
                            setNewComboData({
                              ...newComboData,
                              quantity: q,
                              name: newComboData.name.startsWith('Pack of') ? `Pack of ${q}` : newComboData.name,
                              price: Math.round(Number(formData.price || 499) * q * 0.9),
                              mrp: Math.round(Number(formData.mrp || formData.price || 599) * q)
                            });
                          }}
                          className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-[#174E37]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Badge Tag</label>
                        <input
                          type="text"
                          value={newComboData.badge}
                          onChange={(e) => setNewComboData({ ...newComboData, badge: e.target.value })}
                          placeholder="e.g. Popular, Best Value"
                          className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-[#174E37]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Combo Price (₹)</label>
                        <input
                          type="number"
                          min="0"
                          value={newComboData.price}
                          onChange={(e) => setNewComboData({ ...newComboData, price: Number(e.target.value) || 0 })}
                          className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-[#174E37]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">Regular MRP (₹)</label>
                        <input
                          type="number"
                          min="0"
                          value={newComboData.mrp}
                          onChange={(e) => setNewComboData({ ...newComboData, mrp: Number(e.target.value) || 0 })}
                          className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs outline-none focus:border-[#174E37]"
                        />
                      </div>
                    </div>

                    {/* Combo Image Selection (stored in /uploads/combos/) */}
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1.5">Combo Image (stored in /uploads/combos/)</label>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-14 h-14 bg-white border border-gray-200 rounded-lg p-1 flex items-center justify-center flex-shrink-0 overflow-hidden">
                            <img
                              src={newComboData.image || formData.primaryImage || '/dummy-product.jpg'}
                              alt="Combo preview"
                              className="w-full h-full object-contain"
                              onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              disabled={comboUpload.uploading}
                              onClick={() => comboImageInputRef.current?.click()}
                              className="px-3 py-1.5 bg-white border border-gray-300 hover:border-[#174E37] disabled:opacity-60 text-gray-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>{comboUpload.uploading ? `Uploading ${comboUpload.progress}%` : 'Upload Combo Image to R2'}</span>
                            </button>
                            {comboUpload.error && (
                              <div className="mt-1 flex items-center gap-2 text-[10px] text-red-600 font-semibold">
                                <span>{comboUpload.error}</span>
                                {comboUpload.failedFile && (
                                  <button type="button" onClick={() => uploadComboFile(comboUpload.failedFile!)} className="underline text-amber-700">
                                    Retry
                                  </button>
                                )}
                              </div>
                            )}
                            <p className="text-[10px] text-gray-400 mt-1 truncate">
                              {newComboData.image ? (newComboData.image.startsWith('/uploads/') ? newComboData.image : 'Image selected') : 'Defaults to product primary image if left empty'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isCreatingCombo}
                          onClick={handleSaveNewCombo}
                          className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex-shrink-0 cursor-pointer"
                        >
                          {isCreatingCombo ? 'Saving...' : '+ Add Combo'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              </div>

              {/* Modal Sticky Footer */}
              <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-t border-gray-200 bg-gray-50/70 flex-shrink-0">
                <div className="text-xs text-gray-500 hidden sm:block">
                  {modalTab === 'basic' && 'Step 1: Basic catalog info & pricing'}
                  {modalTab === 'images' && 'Step 2: Primary & up to 4 secondary images'}
                  {modalTab === 'details' && 'Step 3: Description & medical details'}
                  {modalTab === 'coupons' && 'Step 4: Attach applicable coupons'}
                  {modalTab === 'combos' && 'Step 5: Pack bundles & combo pricing'}
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#174E37] hover:bg-[#123E2C] text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
                  >
                    Save Product
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
