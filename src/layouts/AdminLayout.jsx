
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import {
  faHouse,
  faCashRegister,
  faFileInvoice,
  faClipboardList,
  faBox,
  faTruck,
  faUsers,
  faWarehouse,
  faMoneyBillWave,
  faChartLine,
  faUserGear,
  faRightFromBracket,
  faBars,
  faMagnifyingGlass,
  faStore,
  faBell,
  faXmark
} from '@fortawesome/free-solid-svg-icons';

import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import api from '../services/api';

const WHATSAPP_NUMBER = '201133109768';

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(
    typeof window !== 'undefined' && window.innerWidth >= 1024
  );
  const [newOrdersCount, setNewOrdersCount] = useState(0);
  const [logoError, setLogoError] = useState(false);

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    user = {};
  }

  useEffect(() => {
    const fetchNewOrders = async () => {
      try {
        const res = await api.get('/admin/orders/new-count');

        if (res.data.success) {
          setNewOrdersCount(res.data.data);
        }
      } catch (err) {
        console.error('Error fetching new orders count:', err);
      }
    };

    fetchNewOrders();
    const interval = setInterval(fetchNewOrders, 60000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => {
      setSidebarOpen(window.innerWidth >= 1024);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const menuItems = [
    { path: '/admin', label: 'لوحة التحكم', icon: faHouse, exact: true },
    { path: '/admin/pos', label: 'نقطة البيع (POS)', icon: faCashRegister },
    { path: '/admin/purchase-invoices', label: 'فواتير الشراء', icon: faFileInvoice },
    { path: '/admin/orders', label: 'الطلبات', icon: faClipboardList },
    { path: '/admin/products', label: 'المنتجات', icon: faBox },
    { path: '/admin/suppliers', label: 'الموردين', icon: faTruck },
    { path: '/admin/customers', label: 'العملاء', icon: faUsers },
    { path: '/admin/inventory', label: 'المخزن', icon: faWarehouse },
    { path: '/admin/expenses', label: 'المصروفات', icon: faMoneyBillWave },
    { path: '/admin/reports', label: 'التقارير', icon: faChartLine },
    { path: '/admin/users', label: 'المستخدمين', icon: faUserGear }
  ];

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}`;

  return (
    <div dir="rtl" className="min-h-screen flex bg-[#f4f7f6] overflow-hidden relative">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`bg-[#0a2e1f] text-white transition-all duration-300 flex flex-col z-50 fixed lg:static inset-y-0 right-0 ${
          sidebarOpen
            ? 'translate-x-0 w-64'
            : 'translate-x-full lg:translate-x-0 lg:w-20'
        }`}
      >

        {/* Logo */}
        <div className="p-4 sm:p-5 flex flex-col items-center justify-center border-b border-[#1a4a34] min-h-[112px]">
          {!logoError ? (
            <img
              src="/logo-verda.png"
              alt="Verda Logo"
              className="w-36 h-20 object-contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="h-20 flex items-center justify-center">
              <span className="text-3xl font-black tracking-widest text-white">
                VERDA
              </span>
            </div>
          )}

          <p className="text-[10px] text-[#4ade80] tracking-widest font-bold mt-1">
            ERP SYSTEM
          </p>
        </div>

        {/* Menu */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto no-scrollbar mt-2">
          {menuItems.map((item) => {
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                title={!sidebarOpen ? item.label : ''}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-[#15803d] text-white shadow-md'
                    : 'text-gray-300 hover:bg-[#15803d]/50 hover:text-white'
                }`}
              >
                <FontAwesomeIcon
                  icon={item.icon}
                  className="text-xl w-6 shrink-0 text-center"
                />

                {sidebarOpen && (
                  <span className="font-bold text-sm whitespace-nowrap">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Bottom */}
        <div className="p-4 border-t border-[#1a4a34] space-y-3 shrink-0">

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="تواصل عبر واتساب"
            aria-label="تواصل عبر واتساب"
            className={`mx-auto flex items-center justify-center rounded-xl bg-[#25D366] text-white hover:bg-[#1ebe5d] shadow-lg transition-all duration-300 hover:scale-105 ${
              sidebarOpen ? 'w-full h-11 gap-3' : 'w-11 h-11 rounded-full'
            }`}
          >
            <FontAwesomeIcon icon={faWhatsapp} className="text-2xl" />
            {sidebarOpen && (
              <span className="font-bold text-sm">تواصل واتساب</span>
            )}
          </a>

          {/* Logout */}
          <button
            onClick={logout}
            title={!sidebarOpen ? 'تسجيل الخروج' : ''}
            className="w-full bg-[#7f1d1d] text-white py-3 rounded-xl font-bold text-sm hover:bg-red-800 transition flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <FontAwesomeIcon icon={faRightFromBracket} />
            {sidebarOpen && <span>تسجيل الخروج</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">

        {/* Header */}
        <header className="bg-white shadow-sm px-3 sm:px-4 py-3 flex justify-between items-center shrink-0 border-b border-gray-100">

          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-xl text-gray-700 hover:text-[#15803d] transition w-9 h-9 flex items-center justify-center shrink-0"
              aria-label="فتح القائمة"
            >
              <FontAwesomeIcon
                icon={sidebarOpen && window.innerWidth < 1024 ? faXmark : faBars}
              />
            </button>

            {/* Search */}
            <div className="hidden md:flex items-center bg-gray-100 rounded-full px-4 py-2 w-64 lg:w-96">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="text-gray-400 ml-2"
              />
              <input
                type="text"
                placeholder="ابحث في النظام..."
                className="bg-transparent border-none outline-none w-full text-sm text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">

            {/* Header Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">

              {/* WhatsApp */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="تواصل عبر واتساب"
                aria-label="تواصل عبر واتساب"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl bg-[#e9fbee] text-[#25D366] hover:bg-[#25D366] hover:text-white transition"
              >
                <FontAwesomeIcon icon={faWhatsapp} className="text-xl sm:text-2xl" />
              </a>

              {/* Store */}
              <Link
                to="/"
                title="المتجر"
                aria-label="المتجر"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl bg-[#f0fdf4] text-[#15803d] hover:bg-[#15803d] hover:text-white transition"
              >
                <FontAwesomeIcon icon={faStore} className="text-base sm:text-lg" />
              </Link>

              {/* Notifications */}
              <Link
                to="/admin/orders"
                title="الطلبات الجديدة"
                aria-label="الطلبات الجديدة"
                className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl bg-gray-100 text-gray-600 hover:bg-[#f0fdf4] hover:text-[#15803d] transition"
              >
                <FontAwesomeIcon icon={faBell} className="text-base sm:text-lg" />

                {newOrdersCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center border-2 border-white">
                    {newOrdersCount > 9 ? '9+' : newOrdersCount}
                  </span>
                )}
              </Link>
            </div>

            {/* User */}
            <div className="flex items-center gap-2 border-r border-gray-200 pr-2 sm:pr-4">
              <div className="text-left hidden sm:block">
                <p className="text-sm font-bold text-gray-800">
                  {user.fullName || 'Admin'}
                </p>
                <p className="text-xs text-gray-500">مدير النظام</p>
              </div>

              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#15803d] text-white rounded-full flex items-center justify-center font-bold text-lg shadow-sm">
                {(user.fullName || 'A')[0]}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-4 md:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
