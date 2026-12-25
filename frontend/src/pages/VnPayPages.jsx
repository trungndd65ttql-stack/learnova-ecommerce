import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { AlertTriangle, CheckCircle2, QrCode, ShieldCheck, XCircle } from 'lucide-react';
import { apiFetch, formatVnd } from '../api';
import { useAuth } from '../context/AuthContext';

export function VnPaySimulatorPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast, refreshCart } = useAuth();

  const txnRef = searchParams.get('vnp_TxnRef') || '';
  const amount = Number(searchParams.get('vnp_Amount') || 0) / 100;
  const orderInfo = searchParams.get('vnp_OrderInfo') || '';
  const initialBank = searchParams.get('vnp_BankCode') || 'VNPAYQR';
  const secureHash = searchParams.get('vnp_SecureHash') || '';

  const [bankCode, setBankCode] = useState(initialBank);
  const [cardNumber, setCardNumber] = useState('970419852619143219');
  const [cardHolder, setCardHolder] = useState('NGUYEN VAN A');
  const [otp, setOtp] = useState('123456');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (bankCode !== 'VNPAYQR') {
      setQrDataUrl('');
      return;
    }
    const payload = `VNPAYQR-DEMO|LEARNOVA|TXN:${txnRef}|AMOUNT:${Math.round(amount)}VND|INFO:${orderInfo}`;
    QRCode.toDataURL(payload, { width: 240, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [bankCode, txnRef, amount, orderInfo]);

  const simulateOutcome = async (responseCode, tamperHash = false) => {
    setBusy(true);
    try {
      const res = await apiFetch('/payments/simulator-confirm', {
        method: 'POST',
        body: JSON.stringify({ txnRef, responseCode, bankCode, tamperHash }),
      });
      await refreshCart();
      navigate(`/payment/vnpay-return?${res.returnQuery}`);
    } catch (err) {
      showToast(err.message, 'error');
      setBusy(false);
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* VNPay Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-sm font-bold text-white shadow-sm">
              VNP
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold tracking-tight text-slate-900">
                <span>CỔNG THANH TOÁN <span className="text-blue-700">VNPAY</span><span className="text-red-600">QR</span></span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  Sandbox
                </span>
              </div>
              <div className="text-xs text-slate-500">Cổng thanh toán liên ngân hàng mô phỏng</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Giao dịch hết hạn sau</span>
            <span className="rounded-md bg-slate-900 px-2 py-1 font-mono text-sm font-semibold text-white">{mins}</span>
            <span>:</span>
            <span className="rounded-md bg-slate-900 px-2 py-1 font-mono text-sm font-semibold text-white">{secs}</span>
          </div>
        </div>

        {/* Notice Strip */}
        <div className="flex items-center gap-2 border-b border-amber-200/80 bg-amber-50/70 px-6 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>Quý khách vui lòng không tắt trình duyệt cho đến khi nhận được kết quả giao dịch trên website.</span>
        </div>

        {/* 2-Column Split Body (Left: Order Info, Right: QR / Payment Method) */}
        <div className="grid gap-6 p-6 md:grid-cols-12 md:p-8">
          {/* Left Column: Order Summary */}
          <div className="flex flex-col justify-between rounded-2xl bg-slate-50 p-5 md:col-span-5">
            <div>
              <h2 className="border-b border-slate-200 pb-3 text-base font-bold text-slate-900">
                Thông tin đơn hàng
              </h2>

              <dl className="mt-4 space-y-3 text-xs">
                <div>
                  <dt className="text-slate-500">Số tiền thanh toán</dt>
                  <dd className="mt-0.5 text-2xl font-bold text-blue-700">{formatVnd(amount)}</dd>
                </div>
                <div className="flex justify-between border-t border-slate-200/70 pt-3">
                  <dt className="text-slate-500">Giá trị đơn hàng</dt>
                  <dd className="font-semibold text-slate-900">{formatVnd(amount)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Phí giao dịch</dt>
                  <dd className="font-semibold text-slate-900">0đ</dd>
                </div>
                <div className="border-t border-slate-200/70 pt-3">
                  <dt className="text-slate-500">Mã đơn hàng</dt>
                  <dd className="mt-0.5 break-all font-mono font-semibold text-slate-900">{txnRef}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Nội dung thanh toán</dt>
                  <dd className="mt-0.5 text-slate-700">{orderInfo}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Nhà cung cấp</dt>
                  <dd className="mt-0.5 font-semibold text-blue-700">Learnova</dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <label className="text-xs font-semibold text-slate-700">Phương thức thanh toán</label>
              <select
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
              >
                <option value="VNPAYQR">VNPAY-QR (Quét mã QR)</option>
                <option value="NCB">Ngân hàng NCB</option>
                <option value="VCB">Vietcombank</option>
                <option value="BIDV">BIDV</option>
                <option value="TCB">Techcombank</option>
                <option value="MB">MB Bank</option>
                <option value="INTCARD">Thẻ quốc tế (VISA / Master / JCB)</option>
              </select>
            </div>
          </div>

          {/* Right Column: QR Code OR Bank Card Form */}
          <div className="flex flex-col justify-between md:col-span-7">
            {bankCode === 'VNPAYQR' ? (
              <div className="flex flex-col items-center text-center">
                <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                  Quét mã qua App Ngân hàng / Ví điện tử
                </h1>

                <div className="mt-5 rounded-2xl border-2 border-blue-600/25 bg-white p-4 shadow-sm">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Mã QR thanh toán VNPAY-QR" className="h-52 w-52" />
                  ) : (
                    <div className="flex h-52 w-52 items-center justify-center text-xs text-slate-400">Đang tạo mã QR...</div>
                  )}
                  <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold tracking-wide">
                    <QrCode className="h-3.5 w-3.5 text-blue-700" />
                    <span className="text-blue-700">VNPAY</span>
                    <span className="text-red-600">QR</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-600">Scan to Pay</span>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h1 className="border-b border-slate-100 pb-3 text-lg font-bold text-slate-900">
                  {bankCode === 'INTCARD' ? 'Thanh toán qua Thẻ quốc tế' : `Thanh toán qua Ngân hàng ${bankCode}`}
                </h1>
                <div className="mt-4 space-y-3.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Số thẻ</label>
                    <input value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Tên chủ thẻ</label>
                      <input value={cardHolder} onChange={(e) => setCardHolder(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Mã xác thực OTP</label>
                      <input value={otp} onChange={(e) => setOtp(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => simulateOutcome('24')}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                <XCircle className="h-4 w-4 text-slate-500" />
                Hủy thanh toán
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => simulateOutcome('00')}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-semibold text-white shadow hover:bg-blue-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                Xác nhận thanh toán
              </button>
            </div>
          </div>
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
