
import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const EXPENSE_CATEGORIES = [
  'إيجار', 'رواتب', 'كهرباء', 'مياه', 'إنترنت',
  'صيانة', 'تسويق', 'شحن', 'مشتريات أخرى', 'مصروفات متنوعة'
];

const initialForm = () => ({
  category: EXPENSE_CATEGORIES[0],
  description: '',
  amount: '',
  expenseDate: new Date().toISOString().split('T')[0],
  paymentMethod: 'Cash',
  referenceNumber: '',
});

const formatMoney = (value) =>
  Number(value || 0).toLocaleString('ar-EG', {
    maximumFractionDigits: 2,
  });

const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('ar-EG');
};

const categoryIcons = {
  'إيجار': '🏢',
  'رواتب': '👥',
  'كهرباء': '💡',
  'مياه': '💧',
  'إنترنت': '🌐',
  'صيانة': '🔧',
  'تسويق': '📢',
  'شحن': '🚚',
  'مشتريات أخرى': '🛍️',
  'مصروفات متنوعة': '📋',
};

const paymentLabels = {
  Cash: 'نقدي',
  Card: 'بطاقة',
  Bank: 'تحويل بنكي',
};

function StatCard({ title, value, icon, color, subtitle }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-3 sm:p-5 shadow-sm min-w-0">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-lg ${color}`}>
          {icon}
        </div>
        <span className="text-[10px] sm:text-xs text-gray-400 font-bold truncate">
          {subtitle}
        </span>
      </div>
      <p className="text-[11px] sm:text-sm text-gray-500 font-bold mb-1">
        {title}
      </p>
      <p className="text-base sm:text-2xl font-black text-[#173d2b] break-words leading-tight">
        {value}
      </p>
      {title !== 'عدد المصروفات' && (
        <span className="text-[10px] sm:text-xs text-gray-400">جنيه مصري</span>
      )}
    </div>
  );
}

export default function AdminExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [pageError, setPageError] = useState('');
  const [form, setForm] = useState(initialForm);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError('');

    try {
      const [expRes, statsRes] = await Promise.all([
        api.get('/admin/expenses'),
        api.get('/admin/expenses/stats'),
      ]);

      setExpenses(expRes.data.data || []);
      setStats(statsRes.data.data || null);
    } catch (err) {
      console.error(err);
      setPageError(
        err.response?.data?.message || 'تعذر تحميل بيانات المصروفات'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    setError('');

    if (Number(form.amount) <= 0) {
      setError('من فضلك أدخل مبلغًا صحيحًا');
      return;
    }

    setSaving(true);

    try {
      await api.post('/admin/expenses', {
        ...form,
        amount: Number(form.amount),
      });

      setShowModal(false);
      setForm(initialForm());
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'فشل حفظ المصروف');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا المصروف؟')) return;

    setDeletingId(id);

    try {
      await api.delete(`/admin/expenses/${id}`);
      await loadData();
    } catch (err) {
      window.alert(
        'فشل حذف المصروف: ' +
        (err.response?.data?.message || err.message)
      );
    } finally {
      setDeletingId(null);
    }
  };

  const updateForm = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div dir="rtl" className="space-y-5 sm:space-y-7 pb-8">

      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#173d2b] to-[#28583b] p-5 sm:p-7 text-white shadow-lg">
        <div className="absolute -left-10 -top-16 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute left-20 -bottom-24 w-48 h-48 rounded-full bg-white/5" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-green-200 text-xs font-bold mb-2">
              <span>VERDA</span>
              <span className="w-1 h-1 rounded-full bg-green-200" />
              <span>الإدارة المالية</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black">
              المصروفات
            </h1>

            <p className="text-green-100/80 text-xs sm:text-sm mt-2">
              متابعة وإدارة جميع مصروفات المتجر بسهولة
            </p>
          </div>

          <button
            onClick={() => {
              setError('');
              setForm(initialForm());
              setShowModal(true);
            }}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#c4d49e] hover:bg-[#d3e2b2] text-[#173d2b] font-black px-5 py-3 rounded-xl transition shadow-md"
          >
            <span className="text-xl">＋</span>
            إضافة مصروف جديد
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="bg-white rounded-2xl p-10 text-center border border-gray-100">
          <div className="w-9 h-9 border-4 border-[#c4d49e] border-t-[#173d2b] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-bold text-gray-500">
            جاري تحميل المصروفات...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && pageError && (
        <div className="bg-red-50 border border-red-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-bold text-red-700">{pageError}</p>
          <button
            onClick={loadData}
            className="bg-red-600 text-white rounded-xl px-4 py-2 text-sm font-bold"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {!loading && !pageError && (
        <>
          {/* Statistics */}
          {stats && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-black text-[#173d2b] text-base sm:text-lg">
                  ملخص المصروفات
                </h2>
                <span className="text-[10px] sm:text-xs text-gray-400">
                  نظرة عامة
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                <StatCard
                  title="مصروفات الشهر"
                  value={formatMoney(stats.totalThisMonth)}
                  icon="📅"
                  color="bg-red-50"
                  subtitle="هذا الشهر"
                />
                <StatCard
                  title="مصروفات السنة"
                  value={formatMoney(stats.totalThisYear)}
                  icon="📊"
                  color="bg-orange-50"
                  subtitle="هذه السنة"
                />
                <StatCard
                  title="عدد المصروفات"
                  value={formatMoney(stats.totalCount)}
                  icon="🧾"
                  color="bg-blue-50"
                  subtitle="إجمالي العمليات"
                />
                <StatCard
                  title="متوسط المصروف"
                  value={formatMoney(stats.averageExpense)}
                  icon="💰"
                  color="bg-purple-50"
                  subtitle="متوسط العملية"
                />
              </div>
            </section>
          )}

          {/* Category summary */}
          {stats?.byCategory?.length > 0 && (
            <section className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-black text-[#173d2b] text-base sm:text-lg">
                    المصروفات حسب الفئة
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    توزيع المبالغ على أنواع المصروفات
                  </p>
                </div>
                <span className="text-2xl">📊</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {stats.byCategory.map((c, i) => (
                  <div
                    key={`${c.category}-${i}`}
                    className="rounded-2xl bg-[#f7f9f4] border border-[#edf1e7] p-3 hover:border-[#c4d49e] transition min-w-0"
                  >
                    <div className="flex items-center justify-between gap-1 mb-3">
                      <span className="text-xl">
                        {categoryIcons[c.category] || '📁'}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {c.count} عملية
                      </span>
                    </div>

                    <p className="text-xs font-bold text-gray-600 truncate">
                      {c.category}
                    </p>

                    <p className="text-sm sm:text-base font-black text-[#244f35] mt-1 break-words">
                      {formatMoney(c.total)}
                    </p>
                    <span className="text-[10px] text-gray-400">ج.م</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Expenses list */}
          <section className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-gray-100">
              <div>
                <h2 className="font-black text-[#173d2b] text-base sm:text-lg">
                  سجل المصروفات
                </h2>
                <p className="text-xs text-gray-400 mt-1">
                  جميع المصروفات المسجلة
                </p>
              </div>

              <span className="bg-[#edf3e6] text-[#28583b] text-xs font-black px-3 py-2 rounded-xl">
                {expenses.length} مصروف
              </span>
            </div>

            {expenses.length === 0 ? (
              <div className="text-center py-14 px-4">
                <div className="text-5xl mb-4">🧾</div>
                <h3 className="font-black text-gray-700">
                  لا توجد مصروفات حتى الآن
                </h3>
                <p className="text-sm text-gray-400 mt-2">
                  ابدأ بإضافة أول مصروف للمتجر
                </p>
                <button
                  onClick={() => setShowModal(true)}
                  className="btn-primary mt-5"
                >
                  ＋ إضافة مصروف
                </button>
              </div>
            ) : (
              <>
                {/* Mobile cards */}
                <div className="md:hidden divide-y divide-gray-100">
                  {expenses.map((expense) => (
                    <div key={expense.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-[#f1f5eb] flex items-center justify-center text-xl shrink-0">
                            {categoryIcons[expense.category] || '📁'}
                          </div>

                          <div className="min-w-0">
                            <h3 className="font-black text-[#173d2b] text-sm">
                              {expense.category}
                            </h3>
                            <p className="text-xs text-gray-500 mt-1 break-words">
                              {expense.description || 'بدون وصف'}
                            </p>
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          <p className="text-sm font-black text-red-600">
                            {formatMoney(expense.amount)}
                          </p>
                          <span className="text-[10px] text-gray-400">ج.م</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-4">
                        <div className="flex flex-wrap gap-2 text-[10px] text-gray-500">
                          <span className="bg-gray-100 px-2.5 py-1.5 rounded-lg">
                            📅 {formatDate(expense.expenseDate)}
                          </span>
                          <span className="bg-gray-100 px-2.5 py-1.5 rounded-lg">
                            💳 {paymentLabels[expense.paymentMethod] || expense.paymentMethod || '-'}
                          </span>
                          <span className="bg-gray-100 px-2.5 py-1.5 rounded-lg">
                            #{expense.id}
                          </span>
                        </div>

                        <button
                          onClick={() => handleDelete(expense.id)}
                          disabled={deletingId === expense.id}
                          className="shrink-0 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 px-3 py-2 rounded-xl text-xs font-bold transition"
                        >
                          {deletingId === expense.id ? '...' : '🗑 حذف'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-right">
                    <thead className="bg-[#f7f9f4]">
                      <tr>
                        {['رقم', 'الفئة', 'الوصف', 'المبلغ', 'التاريخ', 'طريقة الدفع', 'إجراءات'].map((title) => (
                          <th key={title} className="p-4 text-xs font-black text-gray-500 whitespace-nowrap">
                            {title}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {expenses.map((expense) => (
                        <tr
                          key={expense.id}
                          className="border-t border-gray-50 hover:bg-[#fafbf8] transition"
                        >
                          <td className="p-4 text-xs text-gray-400">
                            #{expense.id}
                          </td>
                          <td className="p-4 text-sm font-bold text-[#173d2b] whitespace-nowrap">
                            {categoryIcons[expense.category] || '📁'} {expense.category}
                          </td>
                          <td className="p-4 text-sm text-gray-500 max-w-xs">
                            <span className="line-clamp-2">
                              {expense.description || '-'}
                            </span>
                          </td>
                          <td className="p-4 text-sm font-black text-red-600 whitespace-nowrap">
                            {formatMoney(expense.amount)} ج.م
                          </td>
                          <td className="p-4 text-sm text-gray-500 whitespace-nowrap">
                            {formatDate(expense.expenseDate)}
                          </td>
                          <td className="p-4 text-sm text-gray-500 whitespace-nowrap">
                            {paymentLabels[expense.paymentMethod] || expense.paymentMethod || '-'}
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleDelete(expense.id)}
                              disabled={deletingId === expense.id}
                              className="bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 px-3 py-2 rounded-lg text-xs font-bold transition"
                            >
                              {deletingId === expense.id ? '...' : 'حذف'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {/* Add expense modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[100] p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowModal(false);
            }
          }}
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white z-10 px-5 py-4 border-b border-gray-100 rounded-t-3xl">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-[#173d2b]">
                    إضافة مصروف جديد
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    أدخل بيانات المصروف بدقة
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold disabled:opacity-50"
                >
                  ✕
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-100 text-red-700 p-3 rounded-xl text-sm font-bold">
                  {error}
                </div>
              )}

              <div>
                <label className="text-xs font-black text-gray-600 block mb-2">
                  فئة المصروف *
                </label>
                <select
                  className="input-field"
                  value={form.category}
                  onChange={(e) => updateForm('category', e.target.value)}
                  required
                >
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {categoryIcons[category] || '📁'} {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-black text-gray-600 block mb-2">
                  وصف المصروف
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="مثال: فاتورة كهرباء شهر نوفمبر"
                  value={form.description}
                  onChange={(e) => updateForm('description', e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-black text-gray-600 block mb-2">
                  المبلغ بالجنيه المصري *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    className="input-field pl-14"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) => updateForm('amount', e.target.value)}
                    required
                    min="0.01"
                    step="0.01"
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400">
                    ج.م
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-gray-600 block mb-2">
                    تاريخ المصروف
                  </label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.expenseDate}
                    onChange={(e) => updateForm('expenseDate', e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-black text-gray-600 block mb-2">
                    طريقة الدفع
                  </label>
                  <select
                    className="input-field"
                    value={form.paymentMethod}
                    onChange={(e) => updateForm('paymentMethod', e.target.value)}
                  >
                    <option value="Cash">نقدي</option>
                    <option value="Card">بطاقة</option>
                    <option value="Bank">تحويل بنكي</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gray-100 text-gray-600 font-bold hover:bg-gray-200 disabled:opacity-50"
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full flex-1 py-3 rounded-xl bg-[#173d2b] hover:bg-[#28583b] text-white font-black transition disabled:opacity-60"
                >
                  {saving ? 'جاري الحفظ...' : '✓ حفظ المصروف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
