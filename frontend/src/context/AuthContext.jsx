import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({ items: [], subTotal: 0, count: 0 });
  const [notifications, setNotifications] = useState({ unreadCount: 0, items: [] });
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => setToast(null), 3800);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!getToken()) {
      setCart({ items: [], subTotal: 0, count: 0 });
      return;
    }
    try {
      const data = await apiFetch('/cart');
      setCart(data);
    } catch {
      // ignore if token expired
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getToken()) {
      setNotifications({ unreadCount: 0, items: [] });
      return;
    }
    try {
      const data = await apiFetch('/notifications');
      setNotifications(data);
    } catch {
      // ignore
    }
  }, []);

  const loadMe = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch('/auth/me');
      setUser(me);
      await Promise.all([refreshCart(), refreshNotifications()]);
    } catch {
      localStorage.removeItem('ntu_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshCart, refreshNotifications]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('ntu_token', data.token);
    setUser(data.user);
    await Promise.all([refreshCart(), refreshNotifications()]);
    showToast(`Xin chào ${data.user.fullName}!`);
    return data.user;
  };

  const register = async (fullName, email, password, phone) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password, phone }),
    });
    localStorage.setItem('ntu_token', data.token);
    setUser(data.user);
    await Promise.all([refreshCart(), refreshNotifications()]);
    showToast('Đăng ký tài khoản thành công!');
    return data.user;
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // stateless JWT
    }
    localStorage.removeItem('ntu_token');
    setUser(null);
    setCart({ items: [], subTotal: 0, count: 0 });
    setNotifications({ unreadCount: 0, items: [] });
    showToast('Đã đăng xuất.');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        cart,
        notifications,
        login,
        register,
        logout,
        loadMe,
        refreshCart,
        refreshNotifications,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl transition-all ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-slate-900 border border-blue-500/40'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
