
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faLeaf,
  faSeedling,
  faCartShopping,
  faMagnifyingGlass,
  faXmark,
  faArrowLeft,
  faPlantWilt,
  faPalette,
  faTruckFast,
  faGem
} from '@fortawesome/free-solid-svg-icons';

import api from '../services/api';
import { showSuccess, showError } from '../utils/toast';

// توحيد النص العربي لتسهيل البحث
const normalizeText = (value) => {
  return String(value || '')
    .toLocaleLowerCase()
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ـ/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ');
};

// استخراج الأقسام الرئيسية والفرعية
const flattenCategories = (categories = []) => {
  const result = [];

  const visit = (items, parent = null) => {
    items.forEach((category) => {
      result.push({
        ...category,
        parentName: parent?.nameAr || null,
        isChild: Boolean(parent)
      });

      if (Array.isArray(category.children) && category.children.length) {
        visit(category.children, category);
      }
    });
  };

  visit(categories);
  return result;
};

// تحديد أسماء القسم والأقسام التابعة له
const getCategoryNames = (category, allCategories) => {
  const names = [
    normalizeText(category.nameAr),
    normalizeText(category.nameEn)
  ];

  const addChildren = (parent) => {
    (parent.children || []).forEach((child) => {
      names.push(normalizeText(child.nameAr));
      names.push(normalizeText(child.nameEn));
      addChildren(child);
    });
  };

  const original = allCategories.find(
    (item) => item.id === category.id
  );

  if (original) addChildren(original);

  return names.filter(Boolean);
};

export default function StoreHome() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const rawSearchTerm = searchParams.get('search') || '';
  const searchTerm = normalizeText(rawSearchTerm);

  const flatCategories = useMemo(
    () => flattenCategories(categories),
    [categories]
  );

  // القسم المختار ومنتجات الأقسام التابعة له
  const selectedCategoryNames = useMemo(() => {
    if (!selectedCategory) return [];

    const category = flatCategories.find(
      (item) => item.id === selectedCategory
    );

    if (!category) return [];

    return getCategoryNames(category, categories);
  }, [selectedCategory, flatCategories, categories]);

  // فلترة المنتجات
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const productCategoryNames = [
        normalizeText(p.categoryNameAr),
        normalizeText(p.categoryNameEn),
        normalizeText(p.category?.nameAr),
        normalizeText(p.category?.nameEn),
        normalizeText(p.category?.name),
        normalizeText(p.categoryName)
      ].filter(Boolean);

      const matchesCategory =
        !selectedCategory ||
        productCategoryNames.some((name) =>
          selectedCategoryNames.includes(name)
        );

      const searchableFields = [
        p.nameAr,
        p.name,
        p.nameEn,
        p.sku,
        p.description,
        p.descriptionAr,
        p.descriptionEn,
        p.shortDescAr,
        p.shortDescEn,
        p.categoryNameAr,
        p.categoryNameEn,
        p.category?.nameAr,
        p.category?.nameEn,
        p.category?.name
      ];

      const matchesSearch =
        !searchTerm ||
        searchableFields.some((field) =>
          normalizeText(field).includes(searchTerm)
        );

      return matchesCategory && matchesSearch;
    });
  }, [products, searchTerm, selectedCategory, selectedCategoryNames]);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  };

  // اختيار قسم
  const handleCategoryClick = (categoryId) => {
    setSelectedCategory(categoryId);

    navigate({
      pathname: '/',
      search: searchParams.toString()
        ? `?${searchParams.toString()}`
        : '',
      hash: '#products'
    });

    setTimeout(() => scrollToSection('products'), 100);
  };

  // إلغاء فلترة القسم
  const clearCategory = () => {
    setSelectedCategory(null);
    setTimeout(() => scrollToSection('products'), 100);
  };

  // تحميل المنتجات والأقسام
  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);

      try {
        const [categoriesResponse, firstProductsResponse] =
          await Promise.all([
            api.get('/Categories'),
            api.get('/Products', {
              params: {
                pageNumber: 1,
                pageSize: 100
              }
            })
          ]);

        const categoriesData =
          categoriesResponse.data?.data || [];

        const firstData =
          firstProductsResponse.data?.data;

        let allProducts = firstData?.items || [];

        const totalPages = Number(firstData?.totalPages || 1);

        if (totalPages > 1) {
          const pageRequests = [];

          for (let page = 2; page <= totalPages; page++) {
            pageRequests.push(
              api.get('/Products', {
                params: {
                  pageNumber: page,
                  pageSize: 100
                }
              })
            );
          }

          const pageResponses = await Promise.all(pageRequests);

          pageResponses.forEach((response) => {
            const items = response.data?.data?.items || [];
            allProducts = [...allProducts, ...items];
          });
        }

        if (!cancelled) {
          setCategories(
            Array.isArray(categoriesData) ? categoriesData : []
          );
          setProducts(allProducts);
        }
      } catch (err) {
        console.error('Store Data Error:', err);

        if (!cancelled) {
          showError('تعذر تحميل المنتجات أو الأقسام');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, []);

  // إضافة للسلة
  const handleAddToCart = async (productId) => {
    if (addingId !== null) return;

    setAddingId(productId);

    try {
      const res = await api.post('/Cart/items', {
        productId,
        quantity: 1
      });

      if (res.data.success) {
        showSuccess('تمت الإضافة للسلة بنجاح');
        window.dispatchEvent(new Event('cart-updated'));
      } else {
        showError(res.data.message || 'فشل الإضافة للسلة');
      }
    } catch (err) {
      showError(
        err.response?.data?.message ||
        'فشل الإضافة للسلة، تأكد من تسجيل الدخول'
      );
    } finally {
      setAddingId(null);
    }
  };

  const selectedCategoryName = flatCategories.find(
    (item) => item.id === selectedCategory
  )?.nameAr;

  // رابط صورة المنتج
  const getProductImage = (product) => {
    const image = product.mainImageUrl;

    if (!image) {
      return 'https://placehold.co/600x600/f1f5ed/52734d?text=VERDA';
    }

    if (image.startsWith('/')) {
      return `${api.defaults.baseURL?.replace(/\/api\/?$/, '') || ''}${image}`;
    }

    return image;
  };

  return (
    <div dir="rtl" className="bg-[#fafbf8] overflow-hidden">

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-7">

        <div className="relative min-h-[390px] sm:min-h-[510px] rounded-[25px] sm:rounded-[35px] overflow-hidden bg-[#173d2b] shadow-sm">

          <img
            src="https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=2000&q=85"
            alt="VERDA Landscape and Gardens"
            className="absolute inset-0 w-full h-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-l from-[#102e20]/95 via-[#173d2b]/65 to-[#173d2b]/10" />

          <div className="relative z-10 flex items-center min-h-[390px] sm:min-h-[510px] px-4 sm:px-12 lg:px-20 py-8">

            <div className="max-w-xl text-white">

              <div className="flex items-center gap-2 mb-4 sm:mb-5">
                <span className="w-8 h-[1px] bg-[#c4d4a4]" />
                <span className="text-[#d6e4bd] text-[10px] sm:text-sm font-bold tracking-wider">
                  VERDA LANDSCAPE & GARDENS
                </span>
              </div>

              <h1 className="text-3xl sm:text-6xl lg:text-7xl font-black leading-tight mb-4 sm:mb-5">
                الطبيعة أجمل
                <br />
                <span className="text-[#c7d9a7]">
                  في تفاصيل حياتك
                </span>
              </h1>

              <p className="text-xs sm:text-lg text-white/85 leading-7 sm:leading-8 mb-5 sm:mb-8 max-w-md">
                اكتشف عالم النباتات وتنسيق الحدائق،
                واختر لمكانك لمسة طبيعية تعيش معاك كل يوم.
              </p>

              {/* أزرار صغيرة بجانب بعضها على الموبايل */}
              <div className="flex flex-row flex-nowrap items-center gap-2 sm:gap-3">

                <button
                  onClick={() => scrollToSection('products')}
                  className="flex-1 sm:flex-none whitespace-nowrap flex items-center justify-center gap-1.5 sm:gap-3 bg-[#c4d49e] hover:bg-[#d4e1b7] text-[#173d2b] px-3 sm:px-7 py-2.5 sm:py-3.5 rounded-full font-black text-[10px] sm:text-sm transition shadow-lg"
                >
                  اكتشف المنتجات
                  <FontAwesomeIcon icon={faArrowLeft} className="text-[9px] sm:text-sm" />
                </button>

                <button
                  onClick={() => scrollToSection('design')}
                  className="flex-1 sm:flex-none whitespace-nowrap flex items-center justify-center gap-1.5 sm:gap-2 border border-white/60 hover:bg-white/10 text-white px-3 sm:px-7 py-2.5 sm:py-3.5 rounded-full font-bold text-[10px] sm:text-sm transition"
                >
                  <FontAwesomeIcon icon={faPalette} className="text-[10px] sm:text-sm" />
                  خدمات التصميم
                </button>

              </div>
            </div>
          </div>

          <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-10 text-white/70 text-[8px] sm:text-[10px] tracking-[2px] sm:tracking-[3px]">
            LIVE GREEN · LIVE BETTER
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section
        id="products"
        className="max-w-7xl mx-auto px-3 sm:px-6 pt-12 sm:pt-16 pb-8 scroll-mt-32"
      >

        <div className="flex items-end justify-between gap-3 mb-6">

          <div>
            <span className="text-[#78966c] text-[10px] sm:text-xs font-black tracking-widest">
              OUR COLLECTION
            </span>

            <h2 className="text-2xl sm:text-4xl font-black text-[#193b2b] mt-2">
              {searchTerm
                ? 'نتائج البحث'
                : selectedCategory
                  ? selectedCategoryName
                  : 'اكتشف مجموعتنا'}
            </h2>

            <p className="text-gray-500 text-xs sm:text-sm mt-2">
              {loading
                ? 'جاري تحميل المنتجات...'
                : `${filteredProducts.length} منتج متاح`}
            </p>
          </div>

          {selectedCategory && (
            <button
              type="button"
              onClick={clearCategory}
              className="flex items-center gap-2 text-xs font-bold text-red-600 bg-red-50 px-3 py-2 rounded-full"
            >
              إلغاء الفلتر
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}

          {searchTerm && (
            <button
              type="button"
              onClick={() => navigate('/#products')}
              className="flex items-center gap-2 text-xs font-bold text-red-600 bg-red-50 px-3 py-2 rounded-full"
            >
              مسح البحث
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}

        </div>

        {/* Categories */}
        {!searchTerm && categories.length > 0 && (
          <div className="mb-7">
            <div className="flex items-center gap-2 overflow-x-auto pb-3 scrollbar-hide">

              <button
                type="button"
                onClick={clearCategory}
                className={`shrink-0 px-5 py-2.5 rounded-full text-xs font-bold transition ${
                  !selectedCategory
                    ? 'bg-[#173d2b] text-white'
                    : 'bg-white text-[#526456] border border-[#e8eee5]'
                }`}
              >
                كل المنتجات
              </button>

              {flatCategories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleCategoryClick(item.id)}
                  className={`shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition ${
                    selectedCategory === item.id
                      ? 'bg-[#173d2b] text-white'
                      : 'bg-white text-[#526456] border border-[#e8eee5] hover:border-[#78966c]'
                  }`}
                >
                  <FontAwesomeIcon
                    icon={item.isChild ? faPlantWilt : faLeaf}
                    className="text-[11px]"
                  />
                  {item.nameAr}
                </button>
              ))}

            </div>
          </div>
        )}

        {/* Products Grid */}
        {loading ? (

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {[1, 2, 3, 4, 5, 6, 8, 9].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl p-2 animate-pulse"
              >
                <div className="aspect-square bg-gray-100 rounded-xl" />
                <div className="h-4 bg-gray-100 rounded mt-4" />
                <div className="h-4 w-1/2 bg-gray-100 rounded mt-3" />
                <div className="h-9 bg-gray-100 rounded-lg mt-4" />
              </div>
            ))}
          </div>

        ) : filteredProducts.length === 0 ? (

          <div className="bg-white rounded-3xl border border-[#edf0e9] text-center py-16 px-5">
            <div className="w-16 h-16 bg-[#f2f5ef] text-[#78966c] rounded-full flex items-center justify-center mx-auto mb-5">
              <FontAwesomeIcon icon={faMagnifyingGlass} className="text-2xl" />
            </div>

            <h3 className="text-xl font-black text-[#193b2b]">
              لا توجد منتجات حالياً
            </h3>

            <p className="text-gray-500 text-sm mt-2">
              جرب البحث بكلمة أخرى أو اختر قسماً مختلفاً.
            </p>

            {(searchTerm || selectedCategory) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(null);
                  navigate('/');
                }}
                className="mt-6 bg-[#173d2b] text-white px-6 py-3 rounded-full text-sm font-bold"
              >
                عرض كل المنتجات
              </button>
            )}
          </div>

        ) : (

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">

            {filteredProducts.map((p) => (

              <article
                key={p.id}
                className="bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-[#edf0e9] hover:shadow-xl transition duration-300 group"
              >

                <Link
                  to={`/product/${p.id}`}
                  className="block relative aspect-square bg-[#f1f5ed] overflow-hidden"
                >
                  <img
                    src={getProductImage(p)}
                    alt={p.nameAr || p.name || 'منتج VERDA'}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    onError={(e) => {
                      e.currentTarget.src =
                        'https://placehold.co/600x600/f1f5ed/52734d?text=VERDA';
                    }}
                  />

                  {p.hasActiveDiscount && (
                    <span className="absolute top-2 right-2 bg-[#a94d3d] text-white text-[10px] px-3 py-1 rounded-full font-bold">
                      عرض خاص
                    </span>
                  )}

                  <span className="absolute bottom-2 left-2 bg-white/90 backdrop-blur-sm text-[#55734e] w-8 h-8 rounded-full flex items-center justify-center">
                    <FontAwesomeIcon icon={faLeaf} />
                  </span>
                </Link>

                <div className="p-3 sm:p-4">

                  <p className="text-[#91a087] text-[9px] sm:text-[10px] font-bold mb-2 truncate">
                    {p.categoryNameAr || 'VERDA COLLECTION'}
                  </p>

                  <Link to={`/product/${p.id}`}>
                    <h3 className="font-black text-[#193b2b] text-xs sm:text-base truncate mb-3 hover:text-[#78966c] transition">
                      {p.nameAr || p.name}
                    </h3>
                  </Link>

                  <div className="flex flex-wrap items-center gap-1 mb-3">
                    <span className="text-[#315c3b] font-black text-sm sm:text-lg">
                      {Number(p.effectivePrice || 0).toLocaleString('ar-EG')}
                    </span>

                    <span className="text-[#315c3b] text-[10px] sm:text-xs font-bold">
                      ج.م
                    </span>

                    {p.hasActiveDiscount && (
                      <span className="text-gray-400 text-[10px] line-through mr-1">
                        {Number(p.basePrice || 0).toLocaleString('ar-EG')}
                      </span>
                    )}
                  </div>

                  <button
                    disabled={addingId !== null}
                    onClick={() => handleAddToCart(p.id)}
                    className="w-full flex items-center justify-center gap-2 bg-[#173d2b] hover:bg-[#315c3b] disabled:opacity-50 text-white py-2.5 sm:py-3 rounded-xl sm:rounded-full font-bold text-[11px] sm:text-sm transition"
                  >
                    {addingId === p.id ? (
                      'جاري الإضافة...'
                    ) : (
                      <>
                        <FontAwesomeIcon icon={faCartShopping} />
                        أضف للسلة
                      </>
                    )}
                  </button>

                </div>
              </article>

            ))}

          </div>
        )}

      </section>

      {/* Design Section */}
      <section
        id="design"
        className="max-w-7xl mx-auto px-3 sm:px-6 py-10 sm:py-16 scroll-mt-32"
      >

        <div className="relative rounded-[25px] sm:rounded-[35px] overflow-hidden bg-[#173d2b]">

          <div className="grid md:grid-cols-2">

            <div className="p-7 sm:p-12 lg:p-16 flex flex-col justify-center">

              <span className="text-[#c4d49e] text-xs font-bold tracking-widest">
                LANDSCAPE DESIGN
              </span>

              <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight mt-4">
                مساحتك تستحق
                <br />
                <span className="text-[#c4d49e]">
                  لمسة من الطبيعة
                </span>
              </h2>

              <p className="text-white/75 text-sm sm:text-base leading-8 mt-5 max-w-lg">
                من البلكونة الصغيرة إلى الحديقة الكبيرة،
                نساعدك في تحويل مساحتك إلى مكان مليء بالحياة والجمال.
              </p>

              <button
                onClick={() => navigate('/design')}
                className="mt-7 flex items-center justify-center gap-3 bg-[#c4d49e] hover:bg-[#d4e1b7] text-[#173d2b] px-7 py-3.5 rounded-full font-black text-sm w-fit transition"
              >
                اطلب تصميمك الآن
                <FontAwesomeIcon icon={faArrowLeft} />
              </button>

            </div>

            <div className="relative min-h-[240px] sm:min-h-[380px]">

              <img
                src="https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=1000&q=85"
                alt="VERDA Garden Design"
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover"
              />

              <div className="absolute inset-0 bg-gradient-to-l from-[#173d2b]/40 to-transparent" />

            </div>

          </div>

        </div>

      </section>

      {/* Trust Features */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 pb-12">

        <div className="grid grid-cols-3 gap-3 sm:gap-6">

          <div className="text-center py-5 px-2">
            <div className="text-[#78966c] text-2xl sm:text-3xl mb-3">
              <FontAwesomeIcon icon={faSeedling} />
            </div>
            <h3 className="font-black text-[#193b2b] text-[11px] sm:text-sm">
              نباتات مختارة
            </h3>
            <p className="hidden sm:block text-gray-500 text-xs mt-2">
              جودة نهتم بها
            </p>
          </div>

          <div className="text-center py-5 px-2 border-x border-[#e8eee5]">
            <div className="text-[#78966c] text-2xl sm:text-3xl mb-3">
              <FontAwesomeIcon icon={faTruckFast} />
            </div>
            <h3 className="font-black text-[#193b2b] text-[11px] sm:text-sm">
              توصيل آمن
            </h3>
            <p className="hidden sm:block text-gray-500 text-xs mt-2">
              حتى باب منزلك
            </p>
          </div>

          <div className="text-center py-5 px-2">
            <div className="text-[#78966c] text-2xl sm:text-3xl mb-3">
              <FontAwesomeIcon icon={faGem} />
            </div>
            <h3 className="font-black text-[#193b2b] text-[11px] sm:text-sm">
              جودة مميزة
            </h3>
            <p className="hidden sm:block text-gray-500 text-xs mt-2">
              تجربة VERDA
            </p>
          </div>

        </div>

      </section>

    </div>
  );
}
