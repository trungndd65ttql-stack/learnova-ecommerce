import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookOpen, CheckCircle2, CreditCard, DollarSign, ShieldCheck, ShoppingBag, Users } from 'lucide-react';
import { apiFetch, formatDate, formatVnd } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboardPage() {
  const { user, showToast } = useAuth();
  const [tab, setTab] = useState('overview');
  const [dash, setDash] = useState(null);
  const [dbEngine, setDbEngine] = useState('');
  const [usersData, setUsersData] = useState({ users: [], roles: [] });
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [posts, setPosts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [catForm, setCatForm] = useState({ name: '', slug: '', icon: 'BookOpen', description: '', displayOrder: 9 });
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'Percent',
    discountValue: 15,
    minOrderAmount: 200000,
    maxDiscountAmount: 300000,
    usageLimit: 100,
    expiresAt: '2027-06-30',
    isActive: true,
  });

  const loadTab = async (currentTab) => {
    if (currentTab === 'overview') {
      const [dashboardData, healthData] = await Promise.all([
        apiFetch('/admin/dashboard'),
        apiFetch('/health').catch(() => null),
      ]);
      setDash(dashboardData);
      if (healthData?.database) setDbEngine(healthData.database);
    }
    if (currentTab === 'users') setUsersData(await apiFetch('/admin/users'));
    if (currentTab === 'categories') setCategories(await apiFetch('/admin/categories'));
    if (currentTab === 'courses') setCourses(await apiFetch('/admin/courses'));
    if (currentTab === 'orders') {
      const [o, p] = await Promise.all([apiFetch('/admin/orders'), apiFetch('/admin/payments')]);
      setOrders(o);
      setPayments(p);
    }
    if (currentTab === 'coupons') setCoupons(await apiFetch('/admin/coupons'));
    if (currentTab === 'moderation') {
      const [fp, rv, qa] = await Promise.all([
        apiFetch('/forum/posts?pageSize=30'),
        apiFetch('/admin/reviews'),
        apiFetch('/qa/questions'),
      ]);
      setPosts(fp.items || []);
      setReviews(rv);
      setQuestions(qa);
    }
  };

  useEffect(() => {
    if (user?.role === 'Admin') loadTab(tab).catch(() => {});
  }, [user, tab]);

  if (!user || user.role !== 'Admin') {
    return <div className="p-12 text-center font-bold text-red-600">Truy cập bị từ chối: Chỉ Quản trị viên (Admin) được phép vào trang này.</div>;
  }

  const updateUserRole = async (u, roleId, isActive) => {
    await apiFetch(`/admin/users/${u.id}`, {
      method: 'PUT',
      body: JSON.stringify({ roleId: Number(roleId), isActive, fullName: u.fullName, phone: u.phone }),
    });
    showToast('Đã cập nhật phân quyền người dùng.');
    loadTab('users');
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/categories', { method: 'POST', body: JSON.stringify(catForm) });
      setCatForm({ name: '', slug: '', icon: 'BookOpen', description: '', displayOrder: 9 });
      showToast('Đã thêm danh mục!');
      loadTab('categories');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...couponForm,
          discountValue: Number(couponForm.discountValue),
          minOrderAmount: Number(couponForm.minOrderAmount),
          maxDiscountAmount: couponForm.maxDiscountAmount ? Number(couponForm.maxDiscountAmount) : null,
          usageLimit: Number(couponForm.usageLimit),
          expiresAt: new Date(couponForm.expiresAt).toISOString(),
        }),
      });
      setCouponForm((p) => ({ ...p, code: '', description: '' }));
      showToast('Đã tạo mã giảm giá!');
      loadTab('coupons');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const tabs = [
    { id: 'overview', label: 'Tổng quan & Biểu đồ' },
    { id: 'users', label: 'Tài khoản & Phân quyền' },
    { id: 'categories', label: 'Danh mục' },
    { id: 'courses', label: 'Khóa học' },
    { id: 'orders', label: 'Đơn hàng & VNPay' },
    { id: 'coupons', label: 'Mã giảm giá' },
    { id: 'moderation', label: 'Kiểm duyệt Diễn đàn / Q&A / Đánh giá' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-950 to-blue-900 p-6 text-white">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-sky-300">
            <ShieldCheck className="h-4 w-4" /> Trung tâm Quản trị Hệ thống
          </span>
          <h1 className="mt-1 text-2xl font-extrabold">Admin Dashboard — Learnova</h1>
        </div>
        <div className="text-xs text-slate-300">
          {dbEngine === 'PostgreSQL'
            ? 'Dữ liệu thống kê trực tiếp từ Neon PostgreSQL'
            : dbEngine === 'SqlServer'
              ? 'Dữ liệu thống kê trực tiếp từ SQL Server 2022'
              : 'Dữ liệu thống kê trực tiếp từ cơ sở dữ liệu hệ thống'}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              tab === t.id ? 'bg-blue-700 text-white shadow' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. OVERVIEW */}
      {tab === 'overview' && dash && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {[
              { label: 'Tổng doanh thu', val: formatVnd(dash.kpis.totalRevenue), icon: DollarSign, cls: 'text-emerald-700 bg-emerald-50' },
              { label: 'Tổng đơn hàng', val: dash.kpis.totalOrders, icon: ShoppingBag, cls: 'text-blue-700 bg-blue-50' },
              { label: 'Học viên', val: dash.kpis.totalStudents, icon: Users, cls: 'text-indigo-700 bg-indigo-50' },
              { label: 'Giảng viên', val: dash.kpis.totalInstructors, icon: Users, cls: 'text-sky-700 bg-sky-50' },
              { label: 'Khóa học', val: dash.kpis.totalCourses, icon: BookOpen, cls: 'text-orange-700 bg-orange-50' },
              { label: 'GD thành công', val: dash.kpis.successfulPayments, icon: CheckCircle2, cls: 'text-teal-700 bg-teal-50' },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className={`inline-flex rounded-xl p-2 ${k.cls}`}><k.icon className="h-5 w-5" /></div>
                <div className="mt-3 text-xs font-semibold text-slate-500">{k.label}</div>
                <div className="mt-0.5 text-lg font-extrabold text-slate-900">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">Biểu đồ Doanh thu theo tháng (VNĐ)</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dash.monthlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(v) => formatVnd(v)} />
                    <Bar dataKey="revenue" fill="#1D4ED8" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">Biểu đồ Học viên đăng ký theo tháng</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dash.monthlyStudents}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="enrollments" stroke="#EA580C" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">Khóa học bán chạy nhất</h2>
              <div className="mt-3 divide-y divide-slate-100 text-sm">
                {dash.topCourses.map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-2.5">
                    <span className="truncate pr-4 font-semibold text-slate-800">{c.title}</span>
                    <span className="shrink-0 text-xs font-bold text-blue-700">{c.enrollments} HV • {formatVnd(c.revenue)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-slate-900">Đơn hàng gần đây</h2>
              <div className="mt-3 divide-y divide-slate-100 text-sm">
                {dash.recentOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <div className="font-bold text-slate-900">{o.orderCode}</div>
                      <div className="text-xs text-slate-500">{o.customerName} • {formatDate(o.createdAt)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-blue-800">{formatVnd(o.totalAmount)}</div>
                      <div className="text-xs text-slate-500">{o.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. USERS */}
      {tab === 'users' && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Họ tên</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usersData.users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold">{u.fullName}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.roleId}
                      onChange={(e) => updateUserRole(u, e.target.value, u.isActive)}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
                    >
                      {usersData.roles.map((r) => (
                        <option key={r.id} value={r.id}>{r.displayName} ({r.name})</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => updateUserRole(u, u.roleId, !u.isActive)}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}
                    >
                      {u.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. CATEGORIES */}
      {tab === 'categories' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateCategory} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4">
            <h2 className="text-base font-extrabold">Thêm danh mục</h2>
            <input required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="Tên danh mục" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <input value={catForm.slug} onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })} placeholder="Slug (tự tạo nếu để trống)" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <input value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} placeholder="Mô tả" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" className="w-full rounded-xl bg-blue-700 py-2.5 text-sm font-bold text-white">Thêm danh mục</button>
          </form>
          <div className="space-y-3 lg:col-span-8">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <div className="font-bold text-slate-900">{c.name} <span className="text-xs text-slate-400">({c.slug})</span></div>
                  <div className="text-xs text-slate-500">{c.description} • {c.courseCount} khóa học</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await apiFetch(`/admin/categories/${c.id}`, { method: 'DELETE' });
                      loadTab('categories');
                    } catch (err) {
                      showToast(err.message, 'error');
                    }
                  }}
                  className="rounded-lg border border-red-200 px-3 py-1 text-xs font-bold text-red-600"
                >
                  Xóa
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. COURSES */}
      {tab === 'courses' && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Khóa học</th>
                <th className="px-4 py-3">Danh mục</th>
                <th className="px-4 py-3">Giảng viên</th>
                <th className="px-4 py-3">Giá bán</th>
                <th className="px-4 py-3">Học viên</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-bold">{c.title}</td>
                  <td className="px-4 py-3 text-xs">{c.categoryName}</td>
                  <td className="px-4 py-3 text-xs">{c.instructorName}</td>
                  <td className="px-4 py-3 font-semibold text-blue-800">{formatVnd(c.discountPrice ?? c.price)}</td>
                  <td className="px-4 py-3">{c.studentCount}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">{c.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. ORDERS & PAYMENTS */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-6">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-3 text-sm font-extrabold">Danh sách Đơn hàng</div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Học viên</th>
                  <th className="px-4 py-3">Tổng tiền</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày tạo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-bold">{o.orderCode}</td>
                    <td className="px-4 py-3">{o.customerName}</td>
                    <td className="px-4 py-3 font-bold text-blue-800">{formatVnd(o.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={o.status}
                        onChange={async (e) => {
                          await apiFetch(`/admin/orders/${o.id}/status`, { method: 'PUT', body: JSON.stringify({ status: e.target.value }) });
                          loadTab('orders');
                        }}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                        <option value="Cancelled">Cancelled</option>
                        <option value="Failed">Failed</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3 text-sm font-extrabold">
              <CreditCard className="h-4 w-4 text-blue-700" /> Lịch sử Giao dịch VNPay
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">TxnRef</th>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Cổng / NH</th>
                  <th className="px-4 py-3">Số tiền</th>
                  <th className="px-4 py-3">Mã GD / Code</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono font-bold">{p.txnRef}</td>
                    <td className="px-4 py-3">{p.orderCode}</td>
                    <td className="px-4 py-3">{p.gateway} ({p.bankCode || '—'})</td>
                    <td className="px-4 py-3 font-bold">{formatVnd(p.amount)}</td>
                    <td className="px-4 py-3">{p.transactionNo || '—'} (Code: {p.responseCode || '—'})</td>
                    <td className="px-4 py-3 font-bold">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. COUPONS */}
      {tab === 'coupons' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateCoupon} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4">
            <h2 className="text-base font-extrabold">Tạo mã giảm giá</h2>
            <input required value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} placeholder="Mã (vd: HE2026)" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase" />
            <input value={couponForm.description} onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} placeholder="Mô tả" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                <option value="Percent">Phần trăm (%)</option>
                <option value="Fixed">Số tiền cố định</option>
              </select>
              <input type="number" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-blue-700 py-2.5 text-sm font-bold text-white">Tạo mã giảm giá</button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {coupons.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div>
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-sm font-extrabold text-blue-800">{c.code}</span>
                  <span className="ml-2 text-xs text-slate-600">{c.description}</span>
                  <div className="mt-1 text-xs text-slate-500">
                    Giảm: {c.discountType === 'Percent' ? `${c.discountValue}%` : formatVnd(c.discountValue)} • Đã dùng: {c.usedCount}/{c.usageLimit}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/admin/coupons/${c.id}/toggle`, { method: 'PUT' });
                      loadTab('coupons');
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                  >
                    {c.isActive ? 'Đang bật' : 'Đã tắt'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/admin/coupons/${c.id}`, { method: 'DELETE' });
                      loadTab('coupons');
                    }}
                    className="rounded-lg border border-red-200 px-3 py-1 text-xs font-bold text-red-600"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. MODERATION */}
      {tab === 'moderation' && (
        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-extrabold">Kiểm duyệt Diễn đàn</h2>
            <div className="mt-3 space-y-2.5">
              {posts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                  <div>
                    <div className="font-bold text-slate-900">{p.title}</div>
                    <div className="text-xs text-slate-500">{p.authorName} • {p.isHidden ? 'Đang ẩn' : 'Hiển thị'}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => { await apiFetch(`/admin/forum/posts/${p.id}/toggle-pin`, { method: 'POST' }); loadTab('moderation'); }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold"
                    >
                      {p.isPinned ? 'Bỏ ghim' : 'Ghim'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => { await apiFetch(`/admin/forum/posts/${p.id}/toggle-hide`, { method: 'POST' }); loadTab('moderation'); }}
                      className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-bold text-white"
                    >
                      {p.isHidden ? 'Hiện bài' : 'Ẩn bài'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-extrabold">Kiểm duyệt Đánh giá</h2>
            <div className="mt-3 space-y-2.5">
              {reviews.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                  <div>
                    <div className="font-bold">{r.studentName} ({r.rating}★) — {r.courseTitle}</div>
                    <div className="text-xs text-slate-600">{r.comment}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => { await apiFetch(`/admin/reviews/${r.id}/toggle-hide`, { method: 'POST' }); loadTab('moderation'); }}
                    className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-bold text-white"
                  >
                    {r.isHidden ? 'Hiển thị' : 'Ẩn đánh giá'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-extrabold">Quản lý Câu hỏi Q&amp;A</h2>
            <div className="mt-3 space-y-2.5">
              {questions.map((q) => (
                <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                  <div>
                    <div className="font-bold">{q.title}</div>
                    <div className="text-xs text-slate-500">{q.courseTitle} • {q.authorName}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => { await apiFetch(`/admin/qa/questions/${q.id}`, { method: 'DELETE' }); loadTab('moderation'); }}
                    className="rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-bold text-red-600"
                  >
                    Xóa Q&amp;A
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
