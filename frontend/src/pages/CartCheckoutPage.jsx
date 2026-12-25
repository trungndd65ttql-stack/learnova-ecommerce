import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, CreditCard, Globe, QrCode, Receipt, ShieldCheck, Tag, Trash2, Wallet } from 'lucide-react';
import { apiFetch, formatDate, formatVnd } from '../api';
import { useAuth } from '../context/AuthContext';

const PAYMENT_METHODS = [
  {
    code: '',
    label: 'Cổng VNPay (Đầy đủ lựa chọn)',
    desc: 'Tự chọn QR, ATM nội địa, thẻ quốc tế hoặc Ví VNPay',
    icon: Wallet,
  },
  {
    code: 'VNPAYQR',
    label: 'Quét mã VNPAY-QR',
    desc: 'Hiển thị thẳng mã QR để quét bằng App ngân hàng',
    icon: QrCode,
  },
  {
    code: 'VNBANK',
    label: 'Thẻ ATM / Tài khoản ngân hàng',
    desc: 'Hơn 40 ngân hàng nội địa (Vietcombank, BIDV, TCB, NCB...)',
    icon: Building2,
  },
  {
    code: 'INTCARD',
    label: 'Thẻ quốc tế (VISA / Master / JCB)',
    desc: 'Thanh toán qua thẻ tín dụng hoặc ghi nợ quốc tế',
    icon: Globe,
  },
];

const QUICK_BANKS = [
  { code: 'NCB', name: 'Ngân hàng NCB (Thẻ test Sandbox)' },
  { code: 'VIETCOMBANK', name: 'Vietcombank' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'TECHCOMBANK', name: 'Techcombank' },
  { code: 'MBBANK', name: 'MB Bank' },
  { code: 'ACB', name: 'ACB' },
  { code: 'VPBANK', name: 'VPBank' },
  { code: 'SACOMBANK', name: 'Sacombank' },
];

export function CartPage() {
  const { user, cart, refreshCart, showToast } = useAuth();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [bankCode, setBankCode] = useState('');
  const [note, setNote] = useState('');
  const [gatewayStatus, setGatewayStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch('/payments/status').then(setGatewayStatus).catch(() => {});
  }, []);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-slate-900">Giỏ hàng của bạn</h1>
        <p className="mt-2 text-sm text-slate-600">Vui lòng đăng nhập để thêm khóa học và thanh toán qua VNPay.</p>
        <Link to="/login" className="mt-5 inline-block rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white">
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  const handleRemove = async (courseId) => {
    await apiFetch(`/cart/items/${courseId}`, { method: 'DELETE' });
    setAppliedCoupon(null);
    await refreshCart();
    showToast('Đã xóa khóa học khỏi giỏ hàng.');
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/cart/apply-coupon', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode }),
      });
      setAppliedCoupon(res);
      showToast(`Đã áp dụng mã ${res.code} (-${formatVnd(res.discountAmount)})!`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    }
  };

  const handleCheckout = async () => {
    setSubmitting(true);
    try {
      const order = await apiFetch('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          couponCode: appliedCoupon?.code || null,
          note,
          bankCode,
        }),
      });

      if (order.totalAmount === 0) {
        await refreshCart();
        showToast('Đăng ký khóa học miễn phí thành công!');
        navigate('/my-courses');
        return;
      }

      const pay = await apiFetch('/payments/create-vnpay', {
        method: 'POST',
        body: JSON.stringify({ orderId: order.orderId, bankCode }),
      });

      if (pay.isSimulated) {
        const url = new URL(pay.paymentUrl);
        navigate(`${url.pathname}${url.search}`);
      } else {
        window.location.href = pay.paymentUrl;
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const finalTotal = appliedCoupon ? appliedCoupon.totalAmount : cart.subTotal;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Giỏ hàng &amp; Thanh toán</h1>
        <Link to="/orders" className="text-sm font-bold text-blue-700 hover:underline">
          Lịch sử đơn hàng →
        </Link>
      </div>

      {cart.items.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-slate-800">Giỏ hàng đang trống.</p>
          <Link to="/courses" className="mt-4 inline-block rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white">
            Khám phá khóa học
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {cart.items.map((item) => (
              <div key={item.cartItemId} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <img src={item.thumbnailUrl} alt={item.title} className="h-20 w-32 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <Link to={`/courses/${item.slug}`} className="line-clamp-2 text-sm font-bold text-slate-900 hover:text-blue-700">
                    {item.title}
                  </Link>
                  <div className="mt-1 text-xs text-slate-500">{item.instructorName} • {item.level}</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-base font-extrabold text-blue-800">{formatVnd(item.effectivePrice)}</span>
                    {item.discountPrice !== null && item.discountPrice < item.price && (
                      <span className="text-xs text-slate-400 line-through">{formatVnd(item.price)}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(item.courseId)}
                  aria-label="Xóa khỏi giỏ"
                  className="rounded-xl p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-extrabold text-slate-900">Tóm tắt đơn hàng</h2>

              <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Mã giảm giá (vd: NTU2026, SINHVIEN20)"
                    className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs uppercase"
                  />
                </div>
                <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white">
                  Áp dụng
                </button>
              </form>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Tạm tính ({cart.count} khóa học)</span>
                  <span className="font-semibold">{formatVnd(cart.subTotal)}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Giảm giá ({appliedCoupon.code})</span>
                    <span className="font-bold">-{formatVnd(appliedCoupon.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-extrabold text-slate-900">
                  <span>Tổng thanh toán</span>
                  <span className="text-xl text-blue-800">{formatVnd(finalTotal)}</span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Phương thức thanh toán liên ngân hàng</label>
                  <div className="mt-2 space-y-2">
                    {PAYMENT_METHODS.map((m) => {
                      const Icon = m.icon;
                      const active = bankCode === m.code;
                      return (
                        <button
                          key={m.code || 'ALL'}
                          type="button"
                          onClick={() => setBankCode(m.code)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                            active
                              ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className={`mt-0.5 rounded-lg p-1.5 ${active ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-extrabold text-slate-900">{m.label}</div>
                            <div className="text-[11px] text-slate-500">{m.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Hoặc chọn nhanh ngân hàng cụ thể</label>
                  <select
                    value={QUICK_BANKS.some((b) => b.code === bankCode) ? bankCode : ''}
                    onChange={(e) => setBankCode(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <option value="">-- Dùng phương thức đã chọn ở trên --</option>
                    {QUICK_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Ghi chú đơn hàng</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú (không bắt buộc)..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {gatewayStatus && (
                gatewayStatus.isRealSandboxConfigured ? (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <strong>Cổng VNPay Sandbox đã kết nối:</strong> Khi bấm thanh toán, hệ thống sẽ chuyển hướng trực tiếp sang cổng liên ngân hàng chính thức <code>sandbox.vnpayment.vn</code>.
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Chế độ kiểm thử nội bộ:</strong> Chưa cấu hình <code>VNPAY_TMN_CODE</code> và <code>VNPAY_HASH_SECRET</code> nên hệ thống dùng <strong>Mô phỏng VNPay Sandbox</strong> (vẫn ký và xác minh HMAC-SHA512).
                  </div>
                )
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleCheckout}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/20 hover:bg-orange-700 disabled:opacity-60"
              >
                <CreditCard className="h-4 w-4" />
                {submitting ? 'Đang chuyển đến cổng thanh toán...' : 'Thanh toán bảo mật qua VNPay'}
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Không lưu thông tin thẻ/OTP • Xác minh chữ ký HMAC-SHA512 tại Backend
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function OrdersPage() {
  const { user, showToast } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (user) apiFetch('/orders/my').then(setOrders).catch(() => {});
  }, [user]);

  const handleRepay = async (orderId) => {
    try {
      const pay = await apiFetch('/payments/create-vnpay', {
        method: 'POST',
        body: JSON.stringify({ orderId, bankCode: '' }),
      });
      if (pay.isSimulated) {
        const url = new URL(pay.paymentUrl);
        navigate(`${url.pathname}${url.search}`);
      } else {
        window.location.href = pay.paymentUrl;
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const badge = (status) => {
    const map = {
      Paid: 'bg-emerald-100 text-emerald-800',
      Pending: 'bg-amber-100 text-amber-800',
      Cancelled: 'bg-slate-200 text-slate-700',
      Failed: 'bg-red-100 text-red-700',
    };
    const label = {
      Paid: 'Đã thanh toán',
      Pending: 'Chờ thanh toán',
      Cancelled: 'Đã hủy',
      Failed: 'Thất bại',
    };
    return (
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${map[status] || 'bg-slate-100'}`}>
        {label[status] || status}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Receipt className="h-6 w-6 text-blue-700" /> Lịch sử đơn hàng
      </h1>

      <div className="mt-6 space-y-4">
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Bạn chưa có đơn hàng nào.
          </div>
        ) : (
          orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-sm font-extrabold text-slate-900">Mã đơn: {o.orderCode}</span>
                  <span className="ml-3 text-xs text-slate-500">{formatDate(o.createdAt)}</span>
                </div>
                <div className="flex items-center gap-3">
                  {badge(o.status)}
                  <span className="text-base font-extrabold text-blue-800">{formatVnd(o.totalAmount)}</span>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {o.items.map((it) => (
                  <div key={it.courseId} className="flex items-center justify-between text-sm">
                    <Link to={`/courses/${it.courseSlug}`} className="font-medium text-slate-800 hover:text-blue-700">
                      • {it.courseTitle}
                    </Link>
                    <span className="text-slate-600">{formatVnd(it.unitPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <div>
                  Cổng: <strong>{o.gateway || o.paymentMethod}</strong>
                  {o.bankCode && ` • Ngân hàng: ${o.bankCode}`}
                  {o.transactionNo && ` • Mã GD: ${o.transactionNo}`}
                </div>
                {o.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => handleRepay(o.id)}
                    className="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700"
                  >
                    Thanh toán ngay
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
