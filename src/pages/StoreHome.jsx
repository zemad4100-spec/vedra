
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { cartService } from '../services/cartService';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import {
  faMagnifyingGlass,
  faUser,
  faCartShopping,
  faGear,
  faHouse,
  faLeaf,
  faPalette,
  faPhone,
  faBars,
  faXmark,
  faRightFromBracket
} from '@fortawesome/free-solid-svg-icons';

import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';

const WHATSAPP_NUMBER = '201133109768';

export default function StoreLayout() {
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState('');
  const [logoError, setLogoError] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const isAdmin = user &&
    ['Admin', 'StoreManager'].includes(user.role);

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}`;

  useEffect(() => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (err) {
      console.error('User Error:', err);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearch(params.get('search') || '');
  }, [location.search]);

  const fetchCartCount = async () => {
    const sessionId = localStorage.getItem('sessionId');

    if (!sessionId) {
      setCartCount(0);
      return;
    }

    try {
      const res = await cartService.getCart(sessionId);
      setCartCount(res.data.data?.totalItems || 0);
    } catch (err) {
      console.error('Cart Error:', err);
    }
  };

  useEffect(() => {
    fetchCartCount();

    const updateCart = () => fetchCartCount();

    window.addEventListener('cart-updated', updateCart);

    return () => {
      window.removeEventListener('cart-updated', updateCart);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!location.hash) return;

    const sectionId = location.hash.slice(1);

    const timer = window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [location.pathname, location.hash, location.search]);

  useEffect(() => {
    setMobileMenu(false);
  }, [location.pathname, location.hash]);

  const handleSearch = (e) => {
    e.preventDefault();

    const term = search.trim();

    navigate({
      pathname: '/',
      search: term ? `?search=${encodeURIComponent(term)}` : '',
      hash: '#products'
    });
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
    setCartCount(0);
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'الرئيسية', icon: faHouse },
    { to: '/#products', label: 'تسوق', icon: faLeaf },
    { to: '/#design', label: 'التصميم', icon: faPalette },
    { to: '/#contact', label: 'تواصل', icon: faPhone }
  ];

  const isActive = (to) => {
    if (to === '/') {
      return location.pathname === '/' && !location.hash;
    }

    return location.pathname === '/' &&
      location.hash === to.replace('/', '');
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen flex flex-col bg-[#fafbf8] text-[#193b2b]"
    >

      {/* Announcement */}
      <div className="bg-[#173d2b] text-white text-center py-2 px-3 text-[11px] sm:text-xs">
        <FontAwesomeIcon
          icon={faLeaf}
          className="ml-2 text-[#c3d5a5]"
        />
        VERDA — اجعل الطبيعة جزءاً من حياتك
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#e9eee7]">

        <div className="max-w-7xl mx-auto px-3 sm:px-6">

          <div className="min-h-[68px] sm:min-h-[82px] flex items-center justify-between gap-2 sm:gap-3">

            {/* Logo */}
            <Link
              to="/"
              className="flex items-center shrink-0"
              aria-label="VERDA الرئيسية"
            >
              {!logoError ? (
                <img
                  src="/logo-verda.png"
                  alt="VERDA Landscape & Gardens"
                  className="h-12 sm:h-16 w-auto max-w-[125px] sm:max-w-[190px] object-contain"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <span className="text-2xl sm:text-3xl font-black tracking-widest text-[#173d2b]">
                  VERDA
                </span>
              )}
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-7">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-sm font-bold transition-colors ${
                    isActive(item.to)
                      ? 'text-[#4d794b]'
                      : 'text-[#526456] hover:text-[#4d794b]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Search Desktop */}
            <form
              onSubmit={handleSearch}
              className="hidden md:block flex-1 max-w-[330px]"
            >
              <div className="relative">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث عن نباتك المفضل..."
                  className="w-full bg-[#f5f7f2] border border-[#edf0e9] rounded-full py-3 pr-11 pl-4 text-sm outline-none focus:border-[#78966c] focus:ring-2 focus:ring-[#78966c]/10 transition"
                />

                <button
                  type="submit"
                  aria-label="بحث"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#55734e]"
                >
                  <FontAwesomeIcon icon={faMagnifyingGlass} />
                </button>
              </div>
            </form>

            {/* Header Actions */}
            <div className="flex items-center gap-2 sm:gap-4 shrink-0">

              {/* Account */}
              <Link
                to={user ? '/profile' : '/login'}
                aria-label="حسابي"
                title="حسابي"
                className="hidden sm:flex flex-col items-center gap-1 text-[#34533c] hover:text-[#78966c] transition"
              >
                <FontAwesomeIcon icon={faUser} className="text-lg" />
                <span className="text-[10px] font-bold">حسابي</span>
              </Link>

              {/* WhatsApp */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="تواصل معنا عبر واتساب"
                title="واتساب"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl bg-[#e9fbee] text-[#25D366] hover:bg-[#25D366] hover:text-white transition"
              >
                <FontAwesomeIcon
                  icon={faWhatsapp}
                  className="text-xl sm:text-2xl"
                />
              </a>

              {/* Cart */}
              <Link
                to="/cart"
                aria-label="سلة المشتريات"
                title="السلة"
                className="relative flex flex-col items-center gap-1 text-[#34533c] hover:text-[#78966c] transition"
              >
                <FontAwesomeIcon
                  icon={faCartShopping}
                  className="text-xl"
                />

                <span className="hidden sm:block text-[10px] font-bold">
                  السلة
                </span>

                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-3 min-w-5 h-5 px-1 bg-[#b6c98e] text-[#193b2b] text-[10px] font-black rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>

              {/* Admin Dashboard */}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden md:flex items-center gap-2 bg-[#173d2b] text-white px-4 py-2.5 rounded-full text-xs font-bold hover:bg-[#315b3d] transition"
                >
                  <FontAwesomeIcon icon={faGear} />
                  لوحة التحكم
                </Link>
              )}

              {/* Login / Logout */}
              {user ? (
                <button
                  onClick={logout}
                  aria-label="تسجيل الخروج"
                  className="hidden sm:flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-red-600 transition"
                >
                  <FontAwesomeIcon icon={faRightFromBracket} />
                  خروج
                </button>
              ) : (
                <Link
                  to="/login"
                  className="hidden sm:flex items-center gap-2 bg-[#173d2b] text-white px-4 py-2.5 rounded-full text-xs font-bold hover:bg-[#315b3d] transition"
                >
                  <FontAwesomeIcon icon={faUser} />
                  دخول
                </Link>
              )}

              {/* Mobile / Tablet Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenu(!mobileMenu)}
                aria-label={mobileMenu ? 'إغلاق القائمة' : 'فتح القائمة'}
                aria-expanded={mobileMenu}
                className="lg:hidden w-9 h-9 rounded-full bg-[#f2f5ef] text-[#23452f] flex items-center justify-center shrink-0"
              >
                <FontAwesomeIcon
                  icon={mobileMenu ? faXmark : faBars}
                />
              </button>
            </div>
          </div>

          {/* Mobile Search */}
          <form
            onSubmit={handleSearch}
            className="md:hidden pb-3"
          >
            <div className="relative">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث عن نباتك المفضل..."
                className="w-full bg-[#f5f7f2] border border-[#edf0e9] rounded-full py-3 pr-11 pl-4 text-xs outline-none focus:border-[#78966c] transition"
              />

              <button
                type="submit"
                aria-label="بحث"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#55734e]"
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} />
              </button>
            </div>
          </form>

        </div>

        {/* Mobile / Tablet Menu Dropdown */}
        {mobileMenu && (
          <div className="lg:hidden bg-white border-t border-gray-100 px-4 py-3 shadow-lg space-y-1">

            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenu(false)}
                className={`flex items-center gap-3 p-3 rounded-xl text-sm font-bold transition ${
                  isActive(item.to)
                    ? 'bg-[#f3f6ef] text-[#557c4d]'
                    : 'text-[#34533c] hover:bg-[#f3f6ef]'
                }`}
              >
                <FontAwesomeIcon icon={item.icon} className="w-5" />
                {item.label}
              </Link>
            ))}

            <Link
              to={user ? '/profile' : '/login'}
              onClick={() => setMobileMenu(false)}
              className="flex items-center gap-3 p-3 rounded-xl text-sm font-bold text-[#34533c] hover:bg-[#f3f6ef]"
            >
              <FontAwesomeIcon icon={faUser} className="w-5" />
              حسابي
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileMenu(false)}
                className="flex items-center gap-3 p-3 rounded-xl text-sm font-bold text-[#34533c] hover:bg-[#f3f6ef]"
              >
                <FontAwesomeIcon icon={faGear} className="w-5" />
                لوحة التحكم
              </Link>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-xl text-sm font-bold text-[#25D366] hover:bg-green-50"
            >
              <FontAwesomeIcon icon={faWhatsapp} className="w-5 text-lg" />
              تواصل معنا عبر واتساب
            </a>

            {user ? (
              <button
                onClick={logout}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50"
              >
                <FontAwesomeIcon icon={faRightFromBracket} className="w-5" />
                تسجيل الخروج
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenu(false)}
                className="flex items-center gap-3 p-3 rounded-xl text-sm font-bold text-[#34533c] hover:bg-[#f3f6ef]"
              >
                <FontAwesomeIcon icon={faUser} className="w-5" />
                تسجيل الدخول
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Page Content */}
      <main className="flex-1 pb-20 sm:pb-0">
        <Outlet />
      </main>

      {/* Footer */}
      <footer
        id="contact"
        className="bg-[#173d2b] text-white mt-10"
      >
        <div className="max-w-7xl mx-auto px-5 py-10">

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">

            {/* Footer Logo */}
            <div>
              {!logoError ? (
                <img
                  src="/logo-verda.png"
                  alt="VERDA"
                  className="h-16 w-auto max-w-[190px] object-contain object-right brightness-0 invert mb-4"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <h2 className="text-3xl font-black tracking-widest text-white mb-4">
                  VERDA
                </h2>
              )}

              <p className="text-sm text-white/70 leading-8 max-w-md">
                VERDA — نضيف لمسة من الطبيعة والجمال إلى مساحتك.
                اكتشف مجموعتنا من النباتات وحلول تنسيق الحدائق.
              </p>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-bold text-lg mb-4">
                تواصل معنا
              </h3>

              <div className="space-y-4 text-sm text-white/80">

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 hover:text-[#25D366] transition"
                >
                  <FontAwesomeIcon
                    icon={faWhatsapp}
                    className="text-[#25D366] text-lg"
                  />
                  <span>تواصل معنا عبر واتساب</span>
                </a>

                <p className="flex items-center gap-3">
                  <FontAwesomeIcon
                    icon={faPhone}
                    className="text-[#c3d5a5]"
                  />
                  <span>0100 000 0000</span>
                </p>

                <p className="flex items-center gap-3">
                  <FontAwesomeIcon
                    icon={faMagnifyingGlass}
                    className="text-[#c3d5a5]"
                  />
                  <Link
                    to="/#products"
                    className="hover:text-white"
                  >
                    اكتشف منتجاتنا
                  </Link>
                </p>

                <p className="flex items-center gap-3">
                  <FontAwesomeIcon
                    icon={faPalette}
                    className="text-[#c3d5a5]"
                  />
                  <Link
                    to="/#design"
                    className="hover:text-white"
                  >
                    خدمات التصميم والتنسيق
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 mt-8 pt-5 text-center text-[11px] text-white/50">
            © {new Date().getFullYear()} VERDA — جميع الحقوق محفوظة
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-[#e9eee7] shadow-[0_-5px_20px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-4 h-[65px]">

          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-1 transition ${
                isActive(item.to)
                  ? 'text-[#557c4d]'
                  : 'text-gray-400'
              }`}
            >
              <FontAwesomeIcon
                icon={item.icon}
                className="text-lg"
              />
              <span className="text-[10px] font-bold">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </nav>

    </div>
  );
}
