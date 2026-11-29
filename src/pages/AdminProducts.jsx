
import { useEffect, useState } from 'react';
import api from '../services/api';
import { showSuccess, showError } from '../utils/toast';

const INITIAL_FORM = {
  categoryId: 1,
  sku: '',
  nameAr: '',
  nameEn: '',
  shortDescAr: '',
  shortDescEn: '',
  descriptionAr: '',
  descriptionEn: '',
  basePrice: 0,
  discountPrice: '',
  costPrice: 0,
  isNatural: true,
  isIndoor: true,
  isFragrant: false,
  isFeatured: false,
  isNew: false,
  isSeasonal: false,
  isBestSeller: false,
  isActive: true,
  imageUrls: [],
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 10;

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);

  // =========================================================
  // تحميل المنتجات والأقسام
  // =========================================================
  const loadData = async () => {
    setLoading(true);

    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/products', { params: { pageSize: 100 } }),
        api.get('/categories'),
      ]);

      setProducts(prodRes.data?.data?.items || []);
      setCategories(catRes.data?.data || []);
    } catch (err) {
      console.error('Load data error:', err);

      showError(
        err.response?.data?.message ||
        'فشل تحميل المنتجات والأقسام'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // =========================================================
  // فتح نافذة إضافة منتج
  // =========================================================
  const openAddModal = () => {
    setEditingProduct(null);

    setForm({
      ...INITIAL_FORM,
      categoryId: categories[0]?.id || 1,
      imageUrls: [],
    });

    setImageUrlInput('');
    setError('');
    setShowModal(true);
  };

  // =========================================================
  // فتح نافذة تعديل منتج
  // =========================================================
  const openEditModal = (product) => {
    setEditingProduct(product);

    setForm({
      categoryId: product.categoryId || categories[0]?.id || 1,
      sku: product.sku || '',
      nameAr: product.nameAr || '',
      nameEn: product.nameEn || '',
      shortDescAr: product.shortDescAr || '',
      shortDescEn: product.shortDescEn || '',
      descriptionAr: product.descriptionAr || '',
      descriptionEn: product.descriptionEn || '',
      basePrice: product.basePrice ?? 0,
      discountPrice: product.discountPrice ?? '',
      costPrice: product.costPrice ?? 0,
      isNatural: product.isNatural ?? true,
      isIndoor: product.isIndoor ?? true,
      isFragrant: product.isFragrant ?? false,
      isFeatured: product.isFeatured ?? false,
      isNew: product.isNew ?? false,
      isSeasonal: product.isSeasonal ?? false,
      isBestSeller: product.isBestSeller ?? false,
      isActive: product.isActive ?? true,
      imageUrls: Array.isArray(product.imageUrls)
        ? product.imageUrls
        : [],
    });

    setImageUrlInput('');
    setError('');
    setShowModal(true);
  };

  // =========================================================
  // رفع الصور إلى ImageKit عن طريق Backend
  // =========================================================
  const handleImageUpload = async (e) => {
    const input = e.target;
    const files = Array.from(input.files || []);

    if (!files.length) return;

    setUploading(true);
    setError('');

    try {
      const currentImages = form.imageUrls.length;

      if (currentImages + files.length > MAX_IMAGES) {
        throw new Error(
          `الحد الأقصى للصور هو ${MAX_IMAGES} صور للمنتج`
        );
      }

      const uploadedUrls = [];

      for (const file of files) {
        if (!file.type.startsWith('image/')) {
          throw new Error(`الملف ${file.name} ليس صورة`);
        }

        if (file.size > MAX_FILE_SIZE) {
          throw new Error(
            `حجم الصورة ${file.name} أكبر من 5 ميجابايت`
          );
        }

        const formData = new FormData();
        formData.append('file', file);

        const res = await api.post('/upload/image', formData);

        console.log('Image upload response:', res.data);

        if (!res.data?.success || !res.data?.data?.url) {
          throw new Error(
            res.data?.message ||
            res.data?.errors?.join(', ') ||
            `فشل رفع الصورة: ${file.name}`
          );
        }

        const imageUrl = res.data.data.url;

        if (
          typeof imageUrl !== 'string' ||
          !imageUrl.startsWith('https://ik.imagekit.io/')
        ) {
          throw new Error(
            `رابط ImageKit غير صحيح: ${file.name}`
          );
        }

        uploadedUrls.push(imageUrl);
      }

      setForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, ...uploadedUrls],
      }));

      showSuccess(
        `تم رفع ${uploadedUrls.length} صورة بنجاح`
      );
    } catch (err) {
      console.error('ImageKit upload error:', err);

      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.join(', ') ||
        err.message ||
        'فشل رفع الصورة';

      setError(msg);
      showError(msg);
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  // =========================================================
  // إضافة رابط صورة خارجي
  // =========================================================
  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();

    if (!url) return;

    if (form.imageUrls.length >= MAX_IMAGES) {
      setError(`الحد الأقصى للصور هو ${MAX_IMAGES}`);
      return;
    }

    try {
      const parsedUrl = new URL(url);

      if (
        parsedUrl.protocol !== 'https:' &&
        parsedUrl.protocol !== 'http:'
      ) {
        throw new Error('رابط الصورة غير صالح');
      }

      setForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, url],
      }));

      setImageUrlInput('');
      setError('');
    } catch {
      setError('من فضلك أدخل رابط صورة صحيح');
    }
  };

  // =========================================================
  // حذف صورة من المنتج
  // =========================================================
  const removeImage = (index) => {
    setForm((prev) => ({
      ...prev,
      imageUrls: prev.imageUrls.filter(
        (_, i) => i !== index
      ),
    }));
  };

  // =========================================================
  // تحديث بيانات الحقول
  // =========================================================
  const updateField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // =========================================================
  // إغلاق النافذة بأمان
  // =========================================================
  const closeModal = () => {
    if (uploading || saving) return;

    setShowModal(false);
    setEditingProduct(null);
    setError('');
  };

  // =========================================================
  // حفظ المنتج
  // =========================================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (uploading) {
      showError('انتظر حتى ينتهي رفع الصور');
      return;
    }

    if (saving) return;

    if (!form.nameAr.trim() || !form.nameEn.trim()) {
      showError('من فضلك أدخل اسم المنتج بالعربية والإنجليزية');
      return;
    }

    if (!form.sku.trim()) {
      showError('من فضلك أدخل كود المنتج SKU');
      return;
    }

    if (!form.categoryId) {
      showError('من فضلك اختر القسم');
      return;
    }

    if (
      form.basePrice === '' ||
      Number.isNaN(Number(form.basePrice)) ||
      Number(form.basePrice) < 0
    ) {
      showError('من فضلك أدخل سعرًا صحيحًا');
      return;
    }

    setError('');
    setSaving(true);

    try {
      const payload = {
        categoryId: Number(form.categoryId),
        sku: form.sku.trim(),
        nameAr: form.nameAr.trim(),
        nameEn: form.nameEn.trim(),

        shortDescAr: form.shortDescAr || null,
        shortDescEn: form.shortDescEn || null,
        descriptionAr: form.descriptionAr || null,
        descriptionEn: form.descriptionEn || null,

        basePrice: Number(form.basePrice),

        discountPrice:
          form.discountPrice !== '' &&
          form.discountPrice !== null
            ? Number(form.discountPrice)
            : null,

        costPrice:
          form.costPrice !== '' &&
          form.costPrice !== null
            ? Number(form.costPrice)
            : null,

        isNatural: form.isNatural,
        isIndoor: form.isIndoor,
        isFragrant: form.isFragrant,
        isFeatured: form.isFeatured,
        isNew: form.isNew,
        isSeasonal: form.isSeasonal,
        isBestSeller: form.isBestSeller,
        isActive: form.isActive,

        // روابط الصور تحفظ كما رجعت من ImageKit
        imageUrls: form.imageUrls || [],
      };

      console.log('Product payload:', payload);

      if (editingProduct) {
        await api.put(
          `/admin/products/${editingProduct.id}`,
          payload
        );

        showSuccess('تم تحديث المنتج بنجاح');
      } else {
        await api.post('/admin/products', payload);

        showSuccess('تم إضافة المنتج بنجاح');
      }

      setShowModal(false);
      setEditingProduct(null);

      await loadData();
    } catch (err) {
      console.error(
        'Save product error:',
        err.response?.data || err
      );

      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.join(', ') ||
        'فشل حفظ المنتج';

      setError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // حذف المنتج
  // =========================================================
  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
      return;
    }

    try {
      await api.delete(`/admin/products/${id}`);

      showSuccess('تم حذف المنتج');
      await loadData();
    } catch (err) {
      showError(
        'فشل الحذف: ' +
        (err.response?.data?.message || err.message)
      );
    }
  };

  // =========================================================
  // Loading
  // =========================================================
  if (loading) {
    return (
      <div className="text-center py-20">
        جاري تحميل المنتجات...
      </div>
    );
  }

  // =========================================================
  // واجهة إدارة المنتجات
  // =========================================================
  return (
    <div dir="rtl">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-brand-dark">
          📦 إدارة المنتجات
        </h1>

        <button
          type="button"
          onClick={openAddModal}
          className="btn-primary w-full sm:w-auto"
        >
          + إضافة منتج جديد
        </button>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">

            <thead className="bg-gray-50">
              <tr>
                <th className="p-4 text-right text-xs font-bold text-gray-500">
                  الصورة
                </th>
                <th className="p-4 text-right text-xs font-bold text-gray-500">
                  الاسم
                </th>
                <th className="p-4 text-right text-xs font-bold text-gray-500">
                  الكود
                </th>
                <th className="p-4 text-right text-xs font-bold text-gray-500">
                  السعر
                </th>
                <th className="p-4 text-right text-xs font-bold text-gray-500">
                  القسم
                </th>
                <th className="p-4 text-right text-xs font-bold text-gray-500">
                  الحالة
                </th>
                <th className="p-4 text-right text-xs font-bold text-gray-500">
                  إجراءات
                </th>
              </tr>
            </thead>

            <tbody>
              {products.map((p) => (
                <tr
                  key={p.id}
                  className="border-t border-gray-100 hover:bg-gray-50"
                >
                  <td className="p-4">
                    <img
                      src={
                        p.mainImageUrl ||
                        p.imageUrls?.[0] ||
                        'https://placehold.co/40'
                      }
                      alt={p.nameAr || 'Product'}
                      className="w-12 h-12 rounded-lg object-cover"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://placehold.co/40';
                      }}
                    />
                  </td>

                  <td className="p-4 text-sm font-bold">
                    {p.nameAr}
                  </td>

                  <td className="p-4 text-sm text-gray-600">
                    {p.sku}
                  </td>

                  <td className="p-4 text-sm font-bold text-brand-main">
                    {p.effectivePrice?.toLocaleString()} ج.م
                  </td>

                  <td className="p-4 text-sm">
                    {p.categoryNameAr}
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-bold ${
                        p.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {p.isActive ? 'نشط' : 'موقوف'}
                    </span>
                  </td>

                  <td className="p-4">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-200 whitespace-nowrap"
                      >
                        تعديل
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="bg-red-100 text-red-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-200 whitespace-nowrap"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {products.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="p-8 text-center text-gray-500"
                  >
                    لا يوجد منتجات
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4 overflow-y-auto">

          <div className="bg-white rounded-2xl w-full max-w-3xl my-8 max-h-[90vh] flex flex-col shadow-xl">

            {/* Modal Header */}
            <div className="flex justify-between items-center p-5 border-b shrink-0">

              <h2 className="text-xl sm:text-2xl font-bold text-brand-dark">
                {editingProduct
                  ? '✏️ تعديل المنتج'
                  : '➕ منتج جديد'}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                disabled={uploading || saving}
                className="text-2xl text-gray-500 hover:text-gray-700 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 disabled:opacity-40"
              >
                ✕
              </button>

            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto flex-1">

              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">
                  {error}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="space-y-4"
              >

                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <div>
                    <label className="text-sm font-bold block mb-1">
                      الاسم بالعربية *
                    </label>

                    <input
                      type="text"
                      className="input-field w-full p-3"
                      value={form.nameAr}
                      onChange={(e) =>
                        updateField('nameAr', e.target.value)
                      }
                      required
                      disabled={saving || uploading}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold block mb-1">
                      الاسم بالإنجليزية *
                    </label>

                    <input
                      type="text"
                      className="input-field w-full p-3"
                      value={form.nameEn}
                      onChange={(e) =>
                        updateField('nameEn', e.target.value)
                      }
                      required
                      disabled={saving || uploading}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold block mb-1">
                      الكود SKU *
                    </label>

                    <input
                      type="text"
                      className="input-field w-full p-3"
                      value={form.sku}
                      onChange={(e) =>
                        updateField('sku', e.target.value)
                      }
                      required
                      disabled={saving || uploading}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold block mb-1">
                      القسم *
                    </label>

                    <select
                      className="input-field w-full p-3"
                      value={form.categoryId}
                      onChange={(e) =>
                        updateField(
                          'categoryId',
                          Number(e.target.value)
                        )
                      }
                      required
                      disabled={saving || uploading}
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-bold block mb-1">
                      السعر *
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input-field w-full p-3"
                      value={form.basePrice}
                      onChange={(e) =>
                        updateField('basePrice', e.target.value)
                      }
                      required
                      disabled={saving || uploading}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold block mb-1">
                      السعر بعد الخصم
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input-field w-full p-3"
                      value={form.discountPrice}
                      onChange={(e) =>
                        updateField('discountPrice', e.target.value)
                      }
                      disabled={saving || uploading}
                    />
                  </div>

                  <div>
                    <label className="text-sm font-bold block mb-1">
                      سعر التكلفة
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input-field w-full p-3"
                      value={form.costPrice}
                      onChange={(e) =>
                        updateField('costPrice', e.target.value)
                      }
                      disabled={saving || uploading}
                    />
                  </div>

                </div>

                {/* Descriptions */}
                <div>
                  <label className="text-sm font-bold block mb-1">
                    الوصف المختصر عربي
                  </label>

                  <input
                    type="text"
                    className="input-field w-full p-3"
                    value={form.shortDescAr}
                    onChange={(e) =>
                      updateField('shortDescAr', e.target.value)
                    }
                    disabled={saving || uploading}
                  />
                </div>

                <div>
                  <label className="text-sm font-bold block mb-1">
                    الوصف المختصر إنجليزي
                  </label>

                  <input
                    type="text"
                    className="input-field w-full p-3"
                    value={form.shortDescEn}
                    onChange={(e) =>
                      updateField('shortDescEn', e.target.value)
                    }
                    disabled={saving || uploading}
                  />
                </div>

                <div>
                  <label className="text-sm font-bold block mb-1">
                    الوصف الكامل عربي
                  </label>

                  <textarea
                    className="input-field w-full p-3"
                    rows="3"
                    value={form.descriptionAr}
                    onChange={(e) =>
                      updateField('descriptionAr', e.target.value)
                    }
                    disabled={saving || uploading}
                  />
                </div>

                <div>
                  <label className="text-sm font-bold block mb-1">
                    الوصف الكامل إنجليزي
                  </label>

                  <textarea
                    className="input-field w-full p-3"
                    rows="3"
                    value={form.descriptionEn}
                    onChange={(e) =>
                      updateField('descriptionEn', e.target.value)
                    }
                    disabled={saving || uploading}
                  />
                </div>

                {/* Product Images */}
                <div className="bg-gray-50 p-4 rounded-xl">

                  <label className="text-sm font-bold block mb-2">
                    صور المنتج ({form.imageUrls.length}/{MAX_IMAGES})
                  </label>

                  {form.imageUrls.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">

                      {form.imageUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative"
                        >

                          <img
                            src={url}
                            alt={`Product ${idx + 1}`}
                            className="w-full h-20 object-cover rounded-lg"
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://placehold.co/80?text=Error';
                            }}
                          />

                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            disabled={uploading || saving}
                            className="absolute top-1 right-1 bg-red-600 text-white w-6 h-6 rounded-full text-xs font-bold disabled:opacity-40"
                          >
                            ✕
                          </button>

                        </div>
                      ))}

                    </div>
                  )}

                  {/* Upload */}
                  <label
                    className={`block border-2 border-dashed border-gray-300 rounded-xl p-4 text-center transition mb-2 ${
                      uploading || saving ||
                      form.imageUrls.length >= MAX_IMAGES
                        ? 'opacity-50 cursor-not-allowed'
                        : 'cursor-pointer hover:border-brand-main'
                    }`}
                  >

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={
                        uploading ||
                        saving ||
                        form.imageUrls.length >= MAX_IMAGES
                      }
                    />

                    {uploading ? (
                      <>
                        <p className="text-2xl mb-1">⏳</p>
                        <p className="text-sm font-bold text-gray-600">
                          جاري رفع الصور إلى ImageKit...
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-2xl mb-1">📷</p>
                        <p className="text-sm font-bold text-gray-600">
                          اضغط لاختيار صور من جهازك
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          JPG / PNG / WEBP / GIF - حتى 5MB للصورة
                        </p>
                      </>
                    )}

                  </label>

                  {/* External Image URL */}
                  <div className="mt-3">

                    <label className="text-sm font-bold block mb-1">
                      أو أضف رابط صورة من الإنترنت
                    </label>

                    <div className="flex flex-col sm:flex-row gap-2">

                      <input
                        type="url"
                        placeholder="https://example.com/image.jpg"
                        className="input-field flex-1 p-3"
                        value={imageUrlInput}
                        onChange={(e) =>
                          setImageUrlInput(e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddImageUrl();
                          }
                        }}
                        disabled={
                          uploading ||
                          saving ||
                          form.imageUrls.length >= MAX_IMAGES
                        }
                      />

                      <button
                        type="button"
                        onClick={handleAddImageUrl}
                        disabled={
                          uploading ||
                          saving ||
                          form.imageUrls.length >= MAX_IMAGES
                        }
                        className="btn-primary px-4 py-3 sm:py-0 disabled:opacity-50"
                      >
                        إضافة
                      </button>

                    </div>
                  </div>

                </div>

                {/* Product Options */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

                  {[
                    { key: 'isNatural', label: '🌿 طبيعي' },
                    { key: 'isIndoor', label: '🏠 داخلي' },
                    { key: 'isFragrant', label: '🌸 عطري' },
                    { key: 'isFeatured', label: '⭐ مميز' },
                    { key: 'isNew', label: '✨ جديد' },
                    { key: 'isSeasonal', label: '🍂 موسمي' },
                    { key: 'isBestSeller', label: '🔥 الأكثر مبيعاً' },
                    { key: 'isActive', label: '✅ نشط' },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={form[opt.key]}
                        onChange={(e) =>
                          updateField(opt.key, e.target.checked)
                        }
                        className="w-4 h-4"
                        disabled={uploading || saving}
                      />

                      <span className="text-sm font-bold">
                        {opt.label}
                      </span>
                    </label>
                  ))}

                </div>

                {/* Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t mt-2">

                  <button
                    type="submit"
                    disabled={uploading || saving}
                    className="btn-primary flex-1 py-3 order-1 sm:order-none disabled:opacity-50"
                  >
                    {saving
                      ? 'جاري الحفظ...'
                      : editingProduct
                        ? '💾 حفظ التعديلات'
                        : '✅ إضافة المنتج'}
                  </button>

                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={uploading || saving}
                    className="bg-gray-200 text-gray-700 px-6 py-3 rounded-xl font-bold hover:bg-gray-300 transition order-2 sm:order-none w-full sm:w-auto disabled:opacity-50"
                  >
                    إلغاء
                  </button>

                </div>

              </form>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
