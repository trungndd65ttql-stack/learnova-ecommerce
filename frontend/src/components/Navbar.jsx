import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api';

export default function Navbar() {
  const { user, cart, notifications, refreshNotifications, logout } = useAuth();
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/courses?q=${encodeURIComponent(search.trim())}`);
    setMobileOpen(false);
  };

  const handleMarkNotifsRead = async () => {
    setShowNotifs(!showNotifs);
    if (!showNotifs && notifications.unreadCount > 0) {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      refreshNotifications();
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-5 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-blue-700 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-[17px] font-bold tracking-tight text-slate-900">
            Learnova
          </span>
        </Link>

        <form onSubmit={handleSearch} className="hidden max-w-sm flex-1 md:flex lg:max-w-md">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm khóa học TMĐT, Power BI, React..."
              className="w-full rounded-full border border-slate-200 bg-slate-100/70 py-2 pl-10 pr-4 text-[13.5px] text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </form>

        <nav className="hidden shrink-0 items-center gap-1 whitespace-nowrap text-[13.5px] font-medium text-slate-600 lg:flex">
          <Link to="/courses" className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-blue-700">
            Khóa học
          </Link>
          <Link to="/forum" className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-blue-700">
            Diễn đàn
          </Link>
          <Link to="/qa" className="rounded-lg px-3 py-1.5 transition hover:bg-slate-100 hover:text-blue-700">
            Hỏi đáp Q&amp;A
          </Link>
          {user && (
            <Link to="/my-courses" className="rounded-lg px-3 py-1.5 text-blue-700 transition hover:bg-blue-50">
              Khóa học của tôi
            </Link>
          )}
          {user?.role === 'Instructor' && (
            <Link to="/instructor" className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-orange-600 transition hover:bg-orange-50">
              <LayoutDashboard className="h-4 w-4" />
              Giảng viên
            </Link>
          )}
          {user?.role === 'Admin' && (
            <Link to="/admin" className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-orange-600 transition hover:bg-orange-50">
              <LayoutDashboard className="h-4 w-4" />
              Quản trị
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <Link
            to="/cart"
            aria-label="Giỏ hàng"
            className="relative rounded-xl p-1.5 text-slate-700 hover:bg-slate-100 hover:text-blue-700 sm:p-2"
          >
            <ShoppingCart className="h-5 w-5" />
            {cart.count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1 text-[11px] font-bold text-white">
                {cart.count}
              </span>
            )}
          </Link>

          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={handleMarkNotifsRead}
                aria-label="Thông báo"
                className="relative rounded-xl p-1.5 text-slate-700 hover:bg-slate-100 hover:text-blue-700 sm:p-2"
              >
                <Bell className="h-5 w-5" />
                {notifications.unreadCount > 0 && (
                  <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-orange-600 ring-2 ring-white" />
                )}
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-sm font-bold text-slate-900">Thông báo</span>
                    <button
                      type="button"
                      onClick={() => setShowNotifs(false)}
                      className="text-xs text-slate-500 hover:text-slate-800"
                    >
                      Đóng
                    </button>
                  </div>
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {notifications.items.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">Chưa có thông báo mới.</p>
                    ) : (
                      notifications.items.map((n) => (
                        <Link
                          key={n.id}
                          to={n.link || '/'}
                          onClick={() => setShowNotifs(false)}
                          className="block rounded-xl bg-slate-50 p-2.5 text-xs hover:bg-blue-50"
                        >
                          <div className="font-semibold text-slate-900">{n.title}</div>
                          <div className="mt-0.5 text-slate-600">{n.message}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:border-blue-600 hover:bg-blue-50/50"
              >
                <User className="h-4 w-4 text-blue-700" />
                <span className="max-w-[120px] truncate">{user.fullName}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                title="Đăng xuất"
                className="rounded-xl p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-800"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Mở menu"
            className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <form onSubmit={handleSearch} className="mb-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm khóa học..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </form>
          <div className="flex flex-col gap-2 text-sm font-semibold">
            <Link to="/courses" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100">
              Danh sách khóa học
            </Link>
            <Link to="/forum" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100">
              Diễn đàn thảo luận
            </Link>
            <Link to="/qa" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100">
              Hỏi đáp Q&amp;A
            </Link>
            {user ? (
              <>
                <Link to="/my-courses" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-blue-700 hover:bg-blue-50">
                  Khóa học của tôi
                </Link>
                <Link to="/orders" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100">
                  Lịch sử đơn hàng
                </Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-100">
                  Tài khoản ({user.role})
                </Link>
                {user.role === 'Instructor' && (
                  <Link to="/instructor" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-orange-600">
                    Dashboard Giảng viên
                  </Link>
                )}
                {user.role === 'Admin' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-orange-600">
                    Dashboard Quản trị
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 rounded-xl border border-slate-300 py-2 text-center">
                  Đăng nhập
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 rounded-xl bg-blue-700 py-2 text-center text-white">
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
