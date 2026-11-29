
import axios from 'axios';

const api = axios.create({
  // رابط ngrok الثابت
  baseURL: 'https://kilogram-parabola-showing.ngrok-free.dev/api',

  // هيدرات الاتصال
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true'
  },

  timeout: 30000
});

// إضافة التوكن وهيدر ngrok لكل طلب
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    config.headers['ngrok-skip-browser-warning'] = 'true';
    config.headers['Accept'] = 'application/json';

    return config;
  },
  (error) => Promise.reject(error)
);

// معالجة الردود والأخطاء
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// خدمات التقارير
export const reportService = {
  getDashboardStats: () => api.get('/admin/dashboard'),

  getAllOrders: (status = '') =>
    api.get('/admin/orders', {
      params: { status }
    }),

  updateOrderStatus: (orderId, newStatus, notes = '') =>
    api.put(`/admin/orders/${orderId}/status`, {
      newStatus,
      notes
    })
};

export default api;
