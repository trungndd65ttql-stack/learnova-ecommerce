import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, Phone, Shield, User } from 'lucide-react';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login, showToast } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'Admin') navigate('/admin');
      else if (user.role === 'Instructor') navigate('/instructor');
      else navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  const fillDemo = (e, p) => {
    setEmail(e);
    setPassword(p);
    showToast('Đã điền tài khoản demo — nhấn Đăng nhập để tiếp tục.');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Đăng nhập Learnova</h1>
        <p className="mt-1 text-sm text-slate-600">Truy cập khóa học, thanh toán VNPay và diễn đàn</p>

        {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700">Email</label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@ntulearning.edu.vn"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Mật khẩu</label>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs font-semibold text-blue-700 hover:underline">
              Quên mật khẩu?
            </Link>
          </div>

          <button type="submit" className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800">
            Đăng nhập
          </button>
        </form>

        <div className="mt-6 rounded-2xl bg-slate-50 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Shield className="h-4 w-4 text-blue-700" /> Tài khoản Demo (Phục vụ kiểm thử &amp; bảo vệ)
          </div>
          <div className="mt-2.5 grid gap-2 text-xs">
            <button
              type="button"
              onClick={() => fillDemo('sinhvien1@ntulearning.edu.vn', 'Student@123')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:border-blue-600"
            >
              <strong>Học viên:</strong> sinhvien1@ntulearning.edu.vn / Student@123
            </button>
            <button
              type="button"
              onClick={() => fillDemo('giangvien1@ntulearning.edu.vn', 'Instructor@123')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:border-blue-600"
            >
              <strong>Giảng viên:</strong> giangvien1@ntulearning.edu.vn / Instructor@123
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@ntulearning.edu.vn', 'Admin@123')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:border-blue-600"
            >
              <strong>Admin:</strong> admin@ntulearning.edu.vn / Admin@123
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-600">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-bold text-blue-700 hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form.fullName, form.email, form.password, form.phone);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Đăng ký tài khoản</h1>
        <p className="mt-1 text-sm text-slate-600">Tạo tài khoản học viên mới tại Learnova — Học tập đổi mới, phát triển không ngừng</p>

        {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700">Họ và tên</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Nguyễn Văn A"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="sinhvien@ntu.edu.vn"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Số điện thoại</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="0905xxxxxx"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-700">Mật khẩu (tối thiểu 6 ký tự)</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800">
            Tạo tài khoản
          </button>
        </form>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { showToast } = useAuth();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState(1);

  const handleRequest = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (res.demoResetToken) setToken(res.demoResetToken);
      setStep(2);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      showToast(res.message);
      setStep(3);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-extrabold text-slate-900">Quên &amp; Đặt lại mật khẩu</h1>
        {step === 1 && (
          <form onSubmit={handleRequest} className="mt-5 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email đã đăng ký..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <button type="submit" className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white">
              Gửi yêu cầu đặt lại mật khẩu
            </button>
          </form>
        )}
        {step === 2 && (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-900">
              Mã khôi phục (môi trường demo nội bộ): <strong className="break-all">{token}</strong>
            </div>
            <input
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Mã xác thực"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white">
              Xác nhận đặt lại mật khẩu
            </button>
          </form>
        )}
        {step === 3 && (
          <div className="mt-5 space-y-4 text-sm">
            <p className="text-emerald-700 font-semibold">Mật khẩu đã được cập nhật thành công!</p>
            <Link to="/login" className="block w-full rounded-xl bg-blue-700 py-3 text-center font-bold text-white">
              Quay lại đăng nhập
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, loadMe, showToast } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });

  if (!user) return <div className="p-10 text-center">Vui lòng đăng nhập.</div>;

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phone, bio }),
      });
      await loadMe();
      showToast('Đã cập nhật thông tin cá nhân.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pw),
      });
      setPw({ currentPassword: '', newPassword: '' });
      showToast('Đổi mật khẩu thành công!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-slate-900">Hồ sơ tài khoản</h1>
        <Link to="/orders" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white">
          Xem lịch sử đơn hàng
        </Link>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <form onSubmit={saveProfile} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <User className="h-4 w-4 text-blue-700" /> Thông tin cá nhân ({user.role})
          </h2>
          <div>
            <label className="text-xs font-bold text-slate-600">Họ và tên</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Số điện thoại</label>
            <div className="relative mt-1">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm" />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Giới thiệu</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" />
          </div>
          <button type="submit" className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800">
            Lưu thay đổi
          </button>
        </form>

        <form onSubmit={changePassword} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <KeyRound className="h-4 w-4 text-orange-600" /> Đổi mật khẩu
          </h2>
          <div>
            <label className="text-xs font-bold text-slate-600">Mật khẩu hiện tại</label>
            <input
              type="password"
              required
              value={pw.currentPassword}
              onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Mật khẩu mới</label>
            <input
              type="password"
              required
              minLength={6}
              value={pw.newPassword}
              onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">
            Cập nhật mật khẩu
          </button>
        </form>
      </div>
    </div>
  );
}
