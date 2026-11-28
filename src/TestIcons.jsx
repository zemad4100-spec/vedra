
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import {
  faCartShopping,
  faLeaf,
  faHeart,
  faUser,
  faMagnifyingGlass,
  faHouse,
  faBars,
  faBox,
  faTruck,
  faGear
} from '@fortawesome/free-solid-svg-icons';

export default function TestIcons() {
  const icons = [
    { icon: faCartShopping, name: 'السلة' },
    { icon: faLeaf, name: 'النباتات' },
    { icon: faHeart, name: 'المفضلة' },
    { icon: faUser, name: 'الحساب' },
    { icon: faMagnifyingGlass, name: 'البحث' },
    { icon: faHouse, name: 'الرئيسية' },
    { icon: faBars, name: 'القائمة' },
    { icon: faBox, name: 'المنتجات' },
    { icon: faTruck, name: 'الشحن' },
    { icon: faGear, name: 'الإعدادات' }
  ];

  return (
    <div dir="rtl" style={{
      padding: 30,
      fontFamily: 'Cairo, sans-serif',
      background: '#f5f5f5',
      minHeight: '100vh'
    }}>
      <h2>Verda - Font Awesome Icons</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: 15
      }}>
        {icons.map((item, index) => (
          <div key={index} style={{
            background: '#fff',
            padding: 20,
            borderRadius: 12,
            textAlign: 'center'
          }}>
            <FontAwesomeIcon
              icon={item.icon}
              style={{ fontSize: 30, color: '#153826' }}
            />

            <p>{item.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
