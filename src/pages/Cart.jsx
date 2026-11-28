
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCartShopping,
  faCheck,
  faClipboardList,
  faBagShopping,
  faLeaf,
  faPlus,
  faMinus,
  faTrash,
  faXmark,
  faTruckFast,
  faReceipt,
  faArrowLeft,
  faCheckCircle,
  faLocationDot,
  faPhone,
  faUser,
  faSeedling
} from '@fortawesome/free-solid-svg-icons';

import { cartService } from '../services/cartService';
import api from '../services/api';
import { showSuccess, showError, showInfo } from '../utils/toast';

export default function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [showCheckoutForm, setShowCheckoutForm] = useState(false);

  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const [shippingForm, setShippingForm] = useState({
    shippingRecipient: user?.fullName || '',
    shippingPhone: user?.phone || '',
    shippingCity: 'القاهرة',
    shippingStreet: '',
    shippingBuilding: '',
    paymentMethod: 'COD',
    customerNotes: '',
  });

  const getSessionId = () => {
    let sessionId = localStorage.getItem('sessionId');

    if (!sessionId) {
      sessionId = 'guest-' + Math.random().toString(36).substring(7);
      localStorage.setItem('sessionId', sessionId);
    }

    return sessionId;
  };

  const loadCart = () => {
    setLoading(true);

    cartService.getCart(getSessionId())
      .then(res => setCart(res.data.data))
      .catch(err => {
        console.error(err);
        showError('تعذر تحميل السلة');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCart();
  }, []);

  const handleUpdate = async (itemId, qty) => {
    if (qty < 1) {
      await handleRemove(itemId);
      return;
    }

    try {
      await cartService.updateItem(itemId, qty, getSessionId());
      loadCart();
    } catch (err) {
      showError('فشل تحديث الكمية');
    }
  };

  const handleRemove = async (itemId) => {
    try {
      await cartService.removeItem(itemId, getSessionId());
      showSuccess('تم حذف المنتج من السلة');
      loadCart();
    } catch (err) {
      showError('فشل حذف المنتج');
    }
  };

  const handleOpenCheckout = () => {
    if (!user) {
      showInfo('يجب تسجيل الدخول لإتمام الطلب');

      setTimeout(() => {
        navigate('/login');
      }, 1000);

      return;
    }

    setShowCheckoutForm(true);
  };

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    setCheckoutLoading(true);

    try {
      const res = await api.post('/orders', shippingForm);
      const order = res.data.data;

      setCompletedOrder(order);
      setShowCheckoutForm(false);
      showSuccess('تم إنشاء طلبك بنجاح!');
    } catch (err) {
      showError(
        'فشل إنشاء الطلب: ' +
        (err.response?.data?.message || err.message)
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  const updateShippingField = (field, value) => {
    setShippingForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString('en-EG', {
      maximumFractionDigits: 2
    });

  const shippingCost = cart?.subTotal >= 500 ? 0 : 50;
  const taxAmount = (cart?.subTotal || 0) * 0.14;
  const estimatedTotal = (cart?.subTotal || 0) + shippingCost + taxAmount;

  const isEmpty = !cart || !cart.items || cart.items.length === 0;

  if (loading) {
    return (
      <div dir="rtl" className="min-h-[60vh] flex flex-col items-center justify-center px-4">
        <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mb-4">
          <FontAwesomeIcon
            icon={faCartShopping}
            className="text-2xl text-green-800 animate-pulse"
          />
        </div>
        <p className="text-gray-500 font-medium">
          جاري تحميل سلة مشترياتك...
        </p>
      </div>
    );
  }

  // نجاح الطلب
  if (completedOrder) {
    return (
      <div dir="rtl" className="min-h-[70vh] bg-[#fafbf8] px-4 py-10 md:py-16">
        <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-gray-100 text-center">

          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <FontAwesomeIcon
              icon={faCheckCircle}
              className="text-5xl sm:text-6xl text-green-700"
            />
          </div>

          <p className="text-green-700 font-bold text-sm mb-3">
            VERDA · THANK YOU
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#173d2b] mb-4">
            تم إنشاء طلبك بنجاح!
          </h1>

          <p className="text-gray-500 text-sm sm:text-base leading-7 mb-8">
            شكراً لثقتك في Verda. طلبك وصلنا وهنقوم بالتواصل معاك لتأكيد تفاصيل التوصيل.
            <FontAwesomeIcon icon={faLeaf} className="text-green-700 mr-2" />
          </p>

          <div className="bg-[#f7f9f5] rounded-2xl p-4 sm:p-6 mb-7 text-right">

            <div className="flex justify-between items-center gap-3 py-3 border-b border-gray-200">
              <span className="text-sm text-gray-500">رقم الطلب</span>
              <span className="font-bold text-[#173d2b] break-all">
                {completedOrder.orderNumber}
              </span>
            </div>

            <div className="flex justify-between items-center gap-3 py-3 border-b border-gray-200">
              <span className="text-sm text-gray-500">الحالة</span>
              <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                {completedOrder.status}
              </span>
            </div>

            <div className="flex justify-between items-center gap-3 pt-4">
              <span className="text-sm text-gray-500">الإجمالي</span>
              <span className="font-bold text-[#244f35] text-xl">
                {formatPrice(completedOrder.grandTotal)} ج.م
              </span>
            </div>

          </div>

          <div className="space-y-3">
            <button
              onClick={() => navigate('/orders')}
              className="w-full btn-primary py-4 flex items-center justify-center gap-2"
            >
              <FontAwesomeIcon icon={faClipboardList} />
              تتبع طلباتك
            </button>

            <button
              onClick={() => navigate('/')}
              className="w-full bg-gray-100 text-[#173d2b] py-3.5 rounded-xl font-bold hover:bg-gray-200 transition flex items-center justify-center gap-2"
            >
              <FontAwesomeIcon icon={faBagShopping} />
              متابعة التسوق
            </button>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#fafbf8]">

      <div className="max-w-6xl mx-auto px-4 py-7 sm:py-10 md:py-12">

        {/* عنوان الصفحة */}
        <div className="mb-7 sm:mb-9">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-11 h-11 rounded-2xl bg-[#eaf0e5] flex items-center justify-center">
              <FontAwesomeIcon
                icon={faCartShopping}
                className="text-xl text-[#244f35]"
              />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#173d2b]">
                سلة المشتريات
              </h1>
              <p className="text-gray-500 text-xs sm:text-sm mt-1">
                كل نباتاتك المفضلة في مكان واحد
              </p>
            </div>
          </div>
        </div>

        {isEmpty ? (

          /* السلة الفارغة */
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm text-center px-5 py-14 sm:py-20">

            <div className="w-24 h-24 bg-[#f2f5ef] rounded-full flex items-center justify-center mx-auto mb-6">
              <FontAwesomeIcon
                icon={faSeedling}
                className="text-4xl text-[#78916d]"
              />
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-[#173d2b] mb-3">
              سلتك لسه فاضية!
            </h2>

            <p className="text-gray-500 text-sm sm:text-base mb-7 max-w-sm mx-auto leading-7">
              اختار نباتاتك المفضلة وابدأ في تحويل مساحتك لمكان مليان حياة وجمال.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center items-stretch sm:items-center">

              <Link
                to="/"
                className="btn-primary inline-flex items-center justify-center gap-2 px-7 py-3.5"
              >
                <FontAwesomeIcon icon={faLeaf} />
                ابدأ التسوق
              </Link>

              {user && (
                <Link
                  to="/orders"
                  className="btn-outline inline-flex items-center justify-center gap-2 px-7 py-3.5"
                >
                  <FontAwesomeIcon icon={faClipboardList} />
                  طلباتي
                </Link>
              )}

            </div>
          </div>

        ) : (

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-7">

            {/* المنتجات */}
            <div className="lg:col-span-2 space-y-4">

              <div className="flex items-center justify-between px-1 mb-2">
                <h2 className="font-bold text-[#173d2b]">
                  المنتجات
                  <span className="text-gray-400 font-normal text-sm mr-2">
                    ({cart.totalItems || cart.items.length})
                  </span>
                </h2>

                <span className="text-xs text-gray-400">
                  الأسعار بالجنيه المصري
                </span>
              </div>

              {cart.items.map(item => (

                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-gray-100 p-3 sm:p-4 shadow-sm flex gap-3 sm:gap-5 items-center"
                >

                  {/* صورة المنتج */}
                  <div className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 rounded-xl overflow-hidden bg-[#f4f6f1]">
                    <img
                      src={item.imageUrl || 'https://placehold.co/300x300/f2f5ef/244f35?text=VERDA'}
                      alt={item.productNameAr}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = 'https://placehold.co/300x300/f2f5ef/244f35?text=VERDA';
                      }}
                    />
                  </div>

                  {/* تفاصيل المنتج */}
                  <div className="flex-1 min-w-0 self-stretch flex flex-col justify-between py-1">

                    <div>
                      <h3 className="font-bold text-[#173d2b] text-sm sm:text-base leading-6 line-clamp-2">
                        {item.productNameAr}
                      </h3>

                      <p className="text-[#527b50] font-bold text-sm mt-1">
                        {formatPrice(item.unitPrice)} ج.م
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-3">

                      {/* التحكم في الكمية */}
                      <div className="flex items-center gap-1 bg-[#f5f7f3] rounded-xl p-1">

                        <button
                          onClick={() => handleUpdate(item.id, item.quantity - 1)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#244f35] hover:bg-white transition"
                          aria-label="تقليل الكمية"
                        >
                          <FontAwesomeIcon icon={faMinus} className="text-xs" />
                        </button>

                        <span className="font-bold text-sm w-7 text-center text-[#173d2b]">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() => handleUpdate(item.id, item.quantity + 1)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#244f35] hover:bg-white transition"
                          aria-label="زيادة الكمية"
                        >
                          <FontAwesomeIcon icon={faPlus} className="text-xs" />
                        </button>

                      </div>

                      {/* حذف للموبايل */}
                      <button
                        onClick={() => handleRemove(item.id)}
                        className="sm:hidden w-8 h-8 rounded-lg text-red-500 bg-red-50 flex items-center justify-center"
                        aria-label="حذف المنتج"
                      >
                        <FontAwesomeIcon icon={faTrash} className="text-xs" />
                      </button>

                    </div>

                  </div>

                  {/* إجمالي المنتج للديسكتوب */}
                  <div className="hidden sm:flex flex-col items-end justify-between self-stretch py-1 min-w-[100px]">

                    <p className="font-bold text-[#173d2b]">
                      {formatPrice(item.lineTotal)} ج.م
                    </p>

                    <button
                      onClick={() => handleRemove(item.id)}
                      className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-2 transition"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                      حذف المنتج
                    </button>

                  </div>

                  {/* إجمالي المنتج للموبايل */}
                  <div className="sm:hidden absolute opacity-0 pointer-events-none">
                    {formatPrice(item.lineTotal)}
                  </div>

                </div>

              ))}

              <Link
                to="/"
                className="inline-flex items-center gap-2 text-[#527b50] hover:text-[#173d2b] font-bold text-sm py-3 transition"
              >
                <FontAwesomeIcon icon={faArrowLeft} />
                متابعة التسوق
              </Link>

            </div>

            {/* ملخص الطلب */}
            <div className="lg:col-span-1">

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6 lg:sticky lg:top-24">

                <h2 className="text-lg font-bold text-[#173d2b] flex items-center gap-2 mb-6">
                  <FontAwesomeIcon icon={faReceipt} className="text-[#527b50]" />
                  ملخص الطلب
                </h2>

                <div className="flex justify-between items-center mb-4 text-sm">
                  <span className="text-gray-500">عدد المنتجات</span>
                  <span className="font-bold text-[#173d2b]">
                    {cart.totalItems}
                  </span>
                </div>

                <div className="flex justify-between items-center mb-4 text-sm">
                  <span className="text-gray-500">الإجمالي الفرعي</span>
                  <span className="font-bold text-[#173d2b]">
                    {formatPrice(cart.subTotal)} ج.م
                  </span>
                </div>

                <div className="flex justify-between items-center mb-4 text-sm">
                  <span className="text-gray-500 flex items-center gap-2">
                    <FontAwesomeIcon icon={faTruckFast} />
                    الشحن
                  </span>

                  <span className={`font-bold ${shippingCost === 0 ? 'text-green-700' : 'text-[#173d2b]'}`}>
                    {shippingCost === 0 ? 'مجاني' : `${formatPrice(shippingCost)} ج.م`}
                  </span>
                </div>

                <div className="flex justify-between items-center mb-5 text-sm">
                  <span className="text-gray-500">الضريبة (14%)</span>
                  <span className="font-bold text-[#173d2b]">
                    {formatPrice(taxAmount)} ج.م
                  </span>
                </div>

                <div className="border-t border-dashed border-gray-200 pt-5 mb-5">

                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#173d2b]">
                      الإجمالي التقديري
                    </span>

                    <span className="font-bold text-xl text-[#244f35]">
                      {formatPrice(estimatedTotal)} ج.م
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 mt-2">
                    يتم تأكيد تفاصيل الطلب عند إتمام الشراء.
                  </p>

                </div>

                <button
                  onClick={handleOpenCheckout}
                  className="w-full btn-primary py-4 text-base flex items-center justify-center gap-2"
                >
                  <FontAwesomeIcon icon={faCheck} />
                  إتمام الطلب
                </button>

                {user && (
                  <Link
                    to="/orders"
                    className="w-full mt-3 flex items-center justify-center gap-2 text-center border border-[#527b50] text-[#244f35] py-3 rounded-xl font-bold text-sm hover:bg-[#f2f5ef] transition"
                  >
                    <FontAwesomeIcon icon={faClipboardList} />
                    تتبع طلباتك
                  </Link>
                )}

                <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-center gap-2 text-xs text-gray-400">
                  <FontAwesomeIcon icon={faLeaf} className="text-green-700" />
                  <span>اختيارات طبيعية لحياة أجمل</span>
                </div>

              </div>

            </div>

          </div>
        )}

      </div>

      {/* نافذة إتمام الطلب */}
      {showCheckoutForm && (

        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[100] p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !checkoutLoading) {
              setShowCheckoutForm(false);
            }
          }}
        >

          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl">

            {/* رأس النافذة */}
            <div className="sticky top-0 bg-white z-10 px-5 sm:px-7 py-5 border-b border-gray-100 flex justify-between items-center">

              <div>
                <p className="text-xs text-green-700 font-bold mb-1">
                  VERDA CHECKOUT
                </p>

                <h2 className="text-xl font-bold text-[#173d2b] flex items-center gap-2">
                  <FontAwesomeIcon icon={faTruckFast} className="text-[#527b50]" />
                  بيانات التوصيل
                </h2>
              </div>

              <button
                onClick={() => setShowCheckoutForm(false)}
                disabled={checkoutLoading}
                className="w-10 h-10 rounded-full bg-gray-100 text-gray-500 hover:bg-red-50 hover:text-red-600 transition disabled:opacity-50"
                aria-label="إغلاق"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>

            </div>

            <form onSubmit={handleConfirmOrder} className="p-5 sm:p-7 space-y-5">

              {/* الاسم والهاتف */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div>
                  <label className="form-label flex items-center gap-2">
                    <FontAwesomeIcon icon={faUser} className="text-green-700" />
                    الاسم بالكامل *
                  </label>

                  <input
                    type="text"
                    className="input-field"
                    placeholder="اكتب اسم المستلم"
                    value={shippingForm.shippingRecipient}
                    onChange={(e) => updateShippingField('shippingRecipient', e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="form-label flex items-center gap-2">
                    <FontAwesomeIcon icon={faPhone} className="text-green-700" />
                    رقم الهاتف *
                  </label>

                  <input
                    type="tel"
                    className="input-field"
                    placeholder="01xxxxxxxxx"
                    value={shippingForm.shippingPhone}
                    onChange={(e) => updateShippingField('shippingPhone', e.target.value)}
                    required
                  />
                </div>

              </div>

              {/* المدينة */}
              <div>
                <label className="form-label flex items-center gap-2">
                  <FontAwesomeIcon icon={faLocationDot} className="text-green-700" />
                  المدينة *
                </label>

                <input
                  type="text"
                  className="input-field"
                  placeholder="المدينة أو المنطقة"
                  value={shippingForm.shippingCity}
                  onChange={(e) => updateShippingField('shippingCity', e.target.value)}
                  required
                />
              </div>

              {/* الشارع */}
              <div>
                <label className="form-label">
                  الشارع والعنوان بالتفصيل *
                </label>

                <input
                  type="text"
                  className="input-field"
                  placeholder="اسم الشارع والمنطقة"
                  value={shippingForm.shippingStreet}
                  onChange={(e) => updateShippingField('shippingStreet', e.target.value)}
                  required
                />
              </div>

              {/* المبنى */}
              <div>
                <label className="form-label">
                  رقم المبنى / الشقة
                </label>

                <input
                  type="text"
                  className="input-field"
                  placeholder="رقم المبنى أو الشقة"
                  value={shippingForm.shippingBuilding}
                  onChange={(e) => updateShippingField('shippingBuilding', e.target.value)}
                />
              </div>

              {/* الملاحظات */}
              <div>
                <label className="form-label">
                  ملاحظات إضافية
                </label>

                <textarea
                  className="input-field resize-none"
                  rows="3"
                  value={shippingForm.customerNotes}
                  onChange={(e) => updateShippingField('customerNotes', e.target.value)}
                  placeholder="أي تعليمات خاصة بالتوصيل..."
                />
              </div>

              {/* طريقة الدفع */}
              <div>
                <label className="form-label">
                  طريقة الدفع
                </label>

                <div className="flex items-center gap-3 border border-[#dce5d7] bg-[#f7f9f5] rounded-xl p-4">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-green-800">
                    <FontAwesomeIcon icon={faBagShopping} />
                  </div>

                  <div>
                    <p className="font-bold text-sm text-[#173d2b]">
                      الدفع عند الاستلام
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      ادفع قيمة الطلب عند وصوله إليك
                    </p>
                  </div>
                </div>
              </div>

              {/* تفاصيل الحساب */}
              <div className="bg-[#f7f9f5] rounded-2xl p-4 sm:p-5">

                <h3 className="font-bold text-[#173d2b] mb-4">
                  تفاصيل المبلغ
                </h3>

                <div className="flex justify-between text-sm mb-3">
                  <span className="text-gray-500">المنتجات</span>
                  <span className="font-bold">
                    {formatPrice(cart.subTotal)} ج.م
                  </span>
                </div>

                <div className="flex justify-between text-sm mb-3">
                  <span className="text-gray-500">الشحن</span>
                  <span className="font-bold">
                    {shippingCost === 0 ? 'مجاني' : `${formatPrice(shippingCost)} ج.م`}
                  </span>
                </div>

                <div className="flex justify-between text-sm mb-4">
                  <span className="text-gray-500">الضريبة (14%)</span>
                  <span className="font-bold">
                    {formatPrice(taxAmount)} ج.م
                  </span>
                </div>

                <div className="border-t border-gray-200 pt-4 flex justify-between items-center">
                  <span className="font-bold text-[#173d2b]">
                    الإجمالي التقديري
                  </span>

                  <span className="font-bold text-xl text-[#244f35]">
                    {formatPrice(estimatedTotal)} ج.م
                  </span>
                </div>

              </div>

              <button
                type="submit"
                disabled={checkoutLoading}
                className="w-full btn-primary py-4 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checkoutLoading ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    جاري تأكيد الطلب...
                  </>
                ) : (
                  <>
                    <FontAwesomeIcon icon={faCheckCircle} />
                    تأكيد الطلب
                  </>
                )}
              </button>

              <p className="text-center text-xs text-gray-400 pb-2">
                بالضغط على تأكيد الطلب، سيتم إرسال بيانات طلبك إلينا.
              </p>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
