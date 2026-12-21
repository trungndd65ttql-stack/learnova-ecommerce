import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, CreditCard, Lock, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { apiFetch, formatVnd } from '../api';
import { useAuth } from '../context/AuthContext';

export function VnPaySimulatorPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useAuth();

  const txnRef = searchParams.get('vnp_TxnRef') || '';
  const amount = Number(searchParams.get('vnp_Amount') || 0) / 100;
  const orderInfo = searchParams.get('vnp_OrderInfo') || '';
  const initialBank = searchParams.get('vnp_BankCode') || 'NCB';
  const secureHash = searchParams.get('vnp_SecureHash') || '';

  const [bankCode, setBankCode] = useState(initialBank);
  const [cardNumber, setCardNumber] = useState('970419852619143219');
  const [cardHolder, setCardHolder] = useState('NGUYEN VAN A');
  const [otp, setOtp] = useState('123456');
  const [busy, setBusy] = useState(false);

  const simulateOutcome = async (responseCode, tamperHash = false) => {
    setBusy(true);
    try {
      const res = await apiFetch('/payments/simulator-confirm', {
        method: 'POST',
        body: JSON.stringify({ txnRef, responseCode, bankCode, tamperHash }),
      });
      navigate(`/payment/vnpay-return?${res.returnQuery}`);
    } catch (err) {
      showToast(err.message, 'error');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="overflow-hidden rounded-3xl border-2 border-amber-400 bg-white shadow-xl">
        <div className="bg-amber-400 px-6 py-3 text-xs font-extrabold uppercase tracking-wide text-slate-950">
          ⚠️ MÔ PHỎNG CỔNG THANH TOÁN LIÊN NGÂN HÀNG VNPAY SANDBOX (CHẾ ĐỘ KIỂM THỬ NỘI BỘ — KHÔNG PHẢI GIAO DỊCH THẬT)
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="text-xs font-bold uppercase text-blue-700">VNPAY Sandbox Simulator v2.1.0</div>
              <h1 className="text-xl font-extrabold text-slate-900">Xác nhận thanh toán liên ngân hàng</h1>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Số tiền thanh toán</div>
              <div className="text-2xl font-extrabold text-blue-800">{formatVnd(amount)}</div>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 rounded-2xl bg-slate-50 p-4 text-xs text-slate-700">
            <div><strong>Mã giao dịch (vnp_TxnRef):</strong> {txnRef}</div>
            <div><strong>Nội dung:</strong> {orderInfo}</div>
            <div className="truncate"><strong>Chữ ký HMAC-SHA512 gửi đi:</strong> <code>{secureHash}</code></div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-slate-700">Ngân hàng Sandbox</label>
              <select
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="NCB">NCB (Thẻ test chuẩn VNPay)</option>
                <option value="VCB">Vietcombank</option>
                <option value="BIDV">BIDV</option>
                <option value="TCB">Techcombank</option>
                <option value="MB">MB Bank</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">Số thẻ test (Không lưu vào DB)</label>
              <input value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">Chủ thẻ test</label>
              <input value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">Mã OTP mô phỏng</label>
              <input value={otp} onChange={(e) => setOtp(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => simulateOutcome('00')}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Xác nhận Thanh toán thành công (00)
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => simulateOutcome('24')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <XCircle className="h-4 w-4 text-slate-600" />
              Hủy giao dịch (Mã 24)
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => simulateOutcome('51')}
              className="flex items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700"
            >
              <AlertTriangle className="h-4 w-4" />
              Mô phỏng Thất bại / Thiếu số dư (51)
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => simulateOutcome('00', true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-amber-300 hover:bg-slate-800"
            >
              <ShieldAlert className="h-4 w-4" />
              Kiểm thử Sai chữ ký HMAC (Mã 97)
            </button>
          </div>

          <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <Lock className="h-4 w-4 text-blue-700" />
            Hệ thống không lưu số thẻ, mật khẩu ngân hàng hay OTP vào CSDL; chỉ lưu mã giao dịch đối soát từ phản hồi đã ký.
          </p>
        </div>
      </div>
    </div>
  );
}

export function VnPayReturnPage() {
  const [searchParams] = useSearchParams();
  const { refreshCart, refreshNotifications } = useAuth();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const qs = searchParams.toString();
    apiFetch(`/payments/vnpay-return?${qs}`)
      .then((res) => {
        setResult(res);
        refreshCart();
        refreshNotifications();
      })
      .catch((err) => setError(err.message));
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {!result && !error && <p className="text-sm font-semibold text-slate-600">Đang xác minh chữ ký bảo mật VNPay...</p>}
        {error && <p className="text-sm font-bold text-red-600">{error}</p>}

        {result && (
          <>
            {result.success ? (
              <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
            ) : (
              <XCircle className="mx-auto h-16 w-16 text-red-600" />
            )}

            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
              {result.success ? 'Thanh toán được xác nhận!' : 'Giao dịch chưa hoàn tất'}
            </h1>

            {result.isSimulated && (
              <span className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                Giao dịch kiểm thử trên Mô phỏng VNPay Sandbox
              </span>
            )}

            <p className="mt-3 text-sm text-slate-700">{result.message}</p>

            <div className="mt-6 space-y-2 rounded-2xl bg-slate-50 p-4 text-left text-xs text-slate-700">
              <div className="flex justify-between"><span>Mã đơn hàng:</span><strong>{result.orderCode || '—'}</strong></div>
              <div className="flex justify-between"><span>Mã tham chiếu (TxnRef):</span><strong>{result.txnRef || '—'}</strong></div>
              <div className="flex justify-between"><span>Số tiền:</span><strong>{formatVnd(result.amount)}</strong></div>
              <div className="flex justify-between"><span>Mã phản hồi VNPay:</span><strong>{result.responseCode}</strong></div>
              {result.bankCode && <div className="flex justify-between"><span>Ngân hàng:</span><strong>{result.bankCode}</strong></div>}
              {result.transactionNo && <div className="flex justify-between"><span>Mã giao dịch NH:</span><strong>{result.transactionNo}</strong></div>}
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {result.success ? (
                <Link to="/my-courses" className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800">
                  Vào Khóa học của tôi
                </Link>
              ) : (
                <Link to="/orders" className="rounded-xl bg-orange-600 px-6 py-3 text-sm font-bold text-white hover:bg-orange-700">
                  Kiểm tra đơn hàng
                </Link>
              )}
              <Link to="/courses" className="rounded-xl border border-slate-300 px-6 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
                Tiếp tục xem khóa học
              </Link>
            </div>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Đã xác thực chữ ký HMAC-SHA512 &amp; chống xử lý trùng tại Backend
            </div>
          </>
        )}
      </div>
    </div>
  );
}
