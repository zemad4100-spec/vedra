
import { useEffect, useState } from 'react';
import api from '../services/api';
import logo from '../../logo-verda.png.png';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSackDollar,
  faCartShopping,
  faUsers,
  faBoxOpen,
  faChartLine,
  faTrophy,
  faCalendarDays,
  faClock,
  faArrowTrendUp,
  faLeaf,
  faSeedling
} from '@fortawesome/free-solid-svg-icons';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('week');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');

      try {
        const res = await api.get('/admin/dashboard', {
          params: { period }
        });

        setStats(res.data.data);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('فشل تحميل البيانات.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [period]);

  const displayStats = stats || {
    totalSales: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    topProducts: [],
    salesChart: []
  };

  const chartData = displayStats.salesChart || [];

  const maxSales = Math.max(
    ...chartData.map(d => Number(d.sales) || 0),
    1
  );

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString('en-EG', {
      maximumFractionDigits: 0
    });

  const periodLabel = {
    week: 'آخر 7 أيام',
    month: 'آخر شهر',
    year: 'آخر سنة'
  };

  const statCards = [
    {
      title: 'المبيعات',
      value: `${formatNumber(displayStats.totalSales)}`,
      unit: 'ج.م',
      icon: faSackDollar,
      color: 'bg-[#e8f2e8]',
      iconColor: 'text-[#287447]',
      valueColor: 'text-[#173d2b]'
    },
    {
      title: 'الطلبات',
      value: formatNumber(displayStats.totalOrders),
      unit: 'طلب',
      icon: faCartShopping,
      color: 'bg-[#edf1fa]',
      iconColor: 'text-[#526da9]',
      valueColor: 'text-[#243b68]'
    },
    {
      title: 'العملاء',
      value: formatNumber(displayStats.totalCustomers),
      unit: 'عميل',
      icon: faUsers,
      color: 'bg-[#f2edfa]',
      iconColor: 'text-[#8463ad]',
      valueColor: 'text-[#594078]'
    },
    {
      title: 'المنتجات',
      value: formatNumber(displayStats.totalProducts),
      unit: 'منتج',
      icon: faBoxOpen,
      color: 'bg-[#fbf2e5]',
      iconColor: 'text-[#b17a31]',
      valueColor: 'text-[#80551d]'
    }
  ];

  const getBarColor = (sales) => {
    const percentage = (Number(sales) / maxSales) * 100;

    if (percentage >= 75) return '#244f35';
    if (percentage >= 40) return '#71966b';
    return '#c4d49e';
  };

  if (loading && !stats) {
    return (
      <div dir="rtl" className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-[#eaf0e5] flex items-center justify-center">
          <FontAwesomeIcon icon={faLeaf} className="text-xl text-[#244f35] animate-pulse" />
        </div>
        <p className="text-sm text-gray-500">جاري تحميل لوحة التحكم...</p>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div dir="rtl" className="bg-red-50 border border-red-100 rounded-2xl p-5 text-center">
        <p className="text-red-600 font-bold">{error}</p>
        <button
          onClick={() => setPeriod(period)}
          className="mt-3 text-sm text-red-700 underline"
        >
          حاول مرة أخرى
        </button>
      </div>
    );
  }

  return (
    <div dir="rtl" className="relative isolate space-y-4 sm:space-y-5 pb-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[-1] flex items-center justify-center overflow-hidden"
      >
        <img
          src={logo}
          alt=""
          className="w-[min(80vw,900px)] max-h-[85vh] object-contain opacity-[0.045] select-none"
        />
      </div>

      {/* Welcome Header */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-l from-[#173d2b] to-[#376b45] p-4 sm:p-6 text-white shadow-sm">

        <div className="absolute -left-8 -top-12 w-36 h-36 rounded-full bg-white/5" />
        <div className="absolute left-24 -bottom-16 w-40 h-40 rounded-full bg-white/5" />

        <div className="relative flex items-center justify-between gap-3">

          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <FontAwesomeIcon icon={faSeedling} className="text-[#c4d49e]" />
              <span className="text-[10px] sm:text-xs text-green-100 tracking-widest font-bold">
                VERDA ADMIN
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold mb-1">
              أهلاً بك 👋
            </h1>

            <p className="text-xs sm:text-sm text-green-100">
              كل تفاصيل متجرك في مكان واحد
            </p>
          </div>

          <div className="shrink-0 w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
            <FontAwesomeIcon icon={faLeaf} className="text-2xl sm:text-3xl text-[#c4d49e]" />
          </div>

        </div>

        <div className="relative mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-xs text-green-100">

          <span className="flex items-center gap-2">
            <FontAwesomeIcon icon={faCalendarDays} />
            {new Date().toLocaleDateString('ar-EG', {
              weekday: 'long',
              day: 'numeric',
              month: 'long'
            })}
          </span>

          <span className="flex items-center gap-2">
            <FontAwesomeIcon icon={faClock} />
            {new Date().toLocaleTimeString('ar-EG', {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </span>

        </div>
      </div>

      {/* Statistics */}
      <section>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="font-bold text-[#173d2b] text-sm sm:text-base">
            نظرة عامة
          </h2>
          <span className="text-[10px] sm:text-xs text-gray-400">
            إحصائيات المتجر
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">

          {statCards.map((card) => (
            <div
              key={card.title}
              className="bg-white border border-gray-100 rounded-2xl p-3 sm:p-4 shadow-sm min-w-0"
            >

              <div className="flex items-center justify-between gap-1 mb-3">
                <span className="text-[11px] sm:text-sm font-bold text-gray-500">
                  {card.title}
                </span>

                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl ${card.color} flex items-center justify-center shrink-0`}>
                  <FontAwesomeIcon icon={card.icon} className={`${card.iconColor} text-sm sm:text-lg`} />
                </div>
              </div>

              <div className="flex flex-wrap items-baseline gap-1">
                <span className={`text-xl sm:text-2xl font-extrabold ${card.valueColor} tracking-tight`}>
                  {card.value}
                </span>
                <span className="text-[9px] sm:text-xs text-gray-400 font-medium">
                  {card.unit}
                </span>
              </div>

              <div className="mt-3 h-1 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-full w-2/3 rounded-full"
                  style={{ backgroundColor: card.iconColor.includes('287447') ? '#287447' : card.iconColor.includes('526da9') ? '#526da9' : card.iconColor.includes('8463ad') ? '#8463ad' : '#b17a31' }}
                />
              </div>

            </div>
          ))}

        </div>
      </section>

      {/* Sales Chart */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5">

        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">

          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#eaf0e5] flex items-center justify-center">
                <FontAwesomeIcon icon={faChartLine} className="text-[#244f35] text-sm" />
              </div>

              <h2 className="font-bold text-[#173d2b] text-sm sm:text-base">
                تحليل المبيعات
              </h2>
            </div>

            <p className="text-[10px] text-gray-400 mt-1 mr-10">
              {periodLabel[period]}
            </p>
          </div>

          <div className="flex bg-[#f4f6f2] rounded-xl p-1 gap-1">
            {[
              { value: 'week', label: 'أسبوع' },
              { value: 'month', label: 'شهر' },
              { value: 'year', label: 'سنة' }
            ].map(option => (
              <button
                key={option.value}
                onClick={() => setPeriod(option.value)}
                className={`px-3 py-2 rounded-lg text-[10px] sm:text-xs font-bold transition ${
                  period === option.value
                    ? 'bg-[#244f35] text-white shadow-sm'
                    : 'text-gray-500 hover:text-[#173d2b]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

        </div>

        {loading && stats && (
          <p className="text-center text-xs text-gray-400 mb-2">
            جاري تحديث التقرير...
          </p>
        )}

        <div className="h-52 sm:h-60 w-full">

          {chartData.length > 0 ? (
            <div className="h-full flex flex-col">

              <div className="flex-1 relative">

                {/* Grid */}
                <div className="absolute inset-0 flex flex-col justify-between">
                  {[0, 1, 2, 3].map(i => (
                    <div
                      key={i}
                      className="w-full border-t border-dashed border-gray-100"
                    />
                  ))}
                </div>

                {/* Bars */}
                <div className="absolute inset-0 flex items-end justify-around gap-1 sm:gap-3 px-1">

                  {chartData.map((item, index) => {
                    const sales = Number(item.sales) || 0;
                    const height = (sales / maxSales) * 100;

                    return (
                      <div
                        key={index}
                        className="flex-1 min-w-0 h-full flex flex-col justify-end items-center group relative"
                      >

                        <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition z-20 pointer-events-none">
                          <div className="bg-[#173d2b] text-white rounded-lg px-2 py-1.5 text-center whitespace-nowrap shadow-lg">
                            <p className="text-[10px] font-bold">
                              {formatNumber(sales)} ج.م
                            </p>
                            <p className="text-[9px] text-green-100">
                              {item.date}
                            </p>
                          </div>
                        </div>

                        <div
                          className="w-full max-w-9 sm:max-w-12 rounded-t-lg transition-all duration-500 group-hover:opacity-80"
                          style={{
                            height: `${height}%`,
                            minHeight: sales > 0 ? '4px' : '0',
                            backgroundColor: getBarColor(sales)
                          }}
                        />

                      </div>
                    );
                  })}

                </div>
              </div>

              {/* Dates */}
              <div className="flex justify-around gap-1 mt-3">
                {chartData.map((item, index) => (
                  <span
                    key={index}
                    className="flex-1 min-w-0 text-center text-[9px] sm:text-[10px] text-gray-400 truncate"
                    title={item.date}
                  >
                    {item.date}
                  </span>
                ))}
              </div>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-400">
              <FontAwesomeIcon icon={faChartLine} className="text-3xl mb-3 text-gray-200" />
              <p className="text-xs">لا توجد بيانات مبيعات لهذه الفترة</p>
            </div>
          )}

        </div>

        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-center gap-4 sm:gap-6 flex-wrap">

          <span className="flex items-center gap-1.5 text-[10px] text-gray-500">
            <span className="w-2 h-2 rounded-full bg-[#244f35]" />
            مرتفعة
          </span>

          <span className="flex items-center gap-1.5 text-[10px] text-gray-500">
            <span className="w-2 h-2 rounded-full bg-[#71966b]" />
            متوسطة
          </span>

          <span className="flex items-center gap-1.5 text-[10px] text-gray-500">
            <span className="w-2 h-2 rounded-full bg-[#c4d49e]" />
            منخفضة
          </span>

        </div>
      </section>

      {/* Top Products */}
      <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5">

        <div className="flex items-center justify-between gap-2 mb-4">

          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#f7f1e5] flex items-center justify-center">
              <FontAwesomeIcon icon={faTrophy} className="text-[#b17a31]" />
            </div>

            <div>
              <h2 className="font-bold text-[#173d2b] text-sm sm:text-base">
                الأكثر مبيعاً
              </h2>
              <p className="text-[10px] text-gray-400">
                أفضل المنتجات أداءً
              </p>
            </div>
          </div>

          <span className="text-[10px] text-[#527b50] bg-[#edf3e9] rounded-full px-3 py-1 font-bold">
            TOP PRODUCTS
          </span>

        </div>

        {displayStats.topProducts?.length > 0 ? (

          <div className="space-y-2">

            {displayStats.topProducts.map((item, index) => (

              <div
                key={item.productId}
                className="flex items-center gap-3 p-3 rounded-xl bg-[#fafbf8] border border-gray-50"
              >

                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                  index === 0
                    ? 'bg-[#e5efdf] text-[#244f35]'
                    : 'bg-white text-gray-500 border border-gray-100'
                }`}>
                  {index + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-[#173d2b] truncate">
                    {item.nameAr}
                  </h3>

                  <p className="text-[10px] text-gray-400 mt-1">
                    تم بيع {formatNumber(item.soldCount)} قطعة
                  </p>
                </div>

                <div className="text-left shrink-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#287447]">
                    {formatNumber(item.totalRevenue)} ج.م
                  </p>
                  <p className="text-[9px] text-gray-400 mt-1">
                    إجمالي المبيعات
                  </p>
                </div>

              </div>

            ))}

          </div>

        ) : (

          <div className="text-center py-8">
            <FontAwesomeIcon icon={faBoxOpen} className="text-3xl text-gray-200 mb-3" />
            <p className="text-xs text-gray-400">
              لا توجد بيانات متاحة حتى الآن
            </p>
          </div>

        )}

      </section>

      {/* Footer */}
      <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 py-2">
        <FontAwesomeIcon icon={faArrowTrendUp} className="text-[#71966b]" />
        <span>VERDA · إدارة متجرك بكل سهولة</span>
      </div>
    </div>
  );
}
