import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Headphones, MessageCircle, RotateCcw, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FAQ_ITEMS = [
  {
    id: 'buy',
    question: 'Cách mua khóa học & thanh toán VNPay?',
    answer:
      'Bạn chọn khóa học muốn học → bấm "Mua ngay qua VNPay" (hoặc "Thêm vào giỏ hàng") → chọn VNPAY-QR / thẻ ngân hàng → xác nhận thanh toán. Khóa học sẽ tự động mở trong mục "Khóa học của tôi".',
  },
  {
    id: 'coupon',
    question: 'Hiện có mã giảm giá nào đang áp dụng?',
    answer:
      'Bạn có thể nhập trực tiếp tại trang Giỏ hàng: NTU2026 (giảm 15% đơn từ 300.000đ), SINHVIEN20 (giảm 20% đơn từ 500.000đ) hoặc GIAM100K (giảm 100.000đ đơn từ 600.000đ).',
  },
  {
    id: 'access',
    question: 'Thời hạn học & hỗ trợ từ giảng viên?',
    answer:
      'Tất cả khóa học đã mua đều có quyền truy cập trọn đời, theo dõi tiến độ theo từng bài giảng và được hỏi đáp Q&A, thảo luận diễn đàn trực tiếp cùng giảng viên.',
  },
  {
    id: 'refund',
    question: 'Đơn hàng chưa thanh toán hoặc bị hủy xử lý thế nào?',
    answer:
      'Nếu bạn hủy thanh toán trên VNPay, khóa học sẽ tự động được gỡ khỏi giỏ hàng để tránh mua nhầm đơn cũ. Bạn có thể kiểm tra lại trạng thái đơn tại mục "Lịch sử đơn hàng".',
  },
];

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    sender: 'bot',
    text: 'Xin chào! Learnova có thể hỗ trợ bạn vấn đề nào dưới đây?',
  },
];

function matchAutoReply(input) {
  const q = input.toLowerCase();
  if (q.includes('mã') || q.includes('giảm') || q.includes('coupon') || q.includes('khuyến mãi')) {
    return FAQ_ITEMS[1].answer;
  }
  if (q.includes('vnpay') || q.includes('mua') || q.includes('thanh toán') || q.includes('qr')) {
    return FAQ_ITEMS[0].answer;
  }
  if (q.includes('học') || q.includes('giảng viên') || q.includes('thời hạn') || q.includes('trọn đời')) {
    return FAQ_ITEMS[2].answer;
  }
  if (q.includes('hủy') || q.includes('hoàn') || q.includes('lỗi')) {
    return FAQ_ITEMS[3].answer;
  }
  return null;
}

export default function SupportChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [showPresets, setShowPresets] = useState(true);
  const [advisorMode, setAdvisorMode] = useState(false);
  const [advisorSubmitted, setAdvisorSubmitted] = useState(false);
  const [input, setInput] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, showPresets]);

  const appendMessage = (sender, text, extra = {}) => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, sender, text, ...extra }]);
  };

  const handleSelectFaq = (item) => {
    appendMessage('user', item.question);
    appendMessage('bot', item.answer);
  };

  const handleRequestAdvisor = () => {
    appendMessage('user', 'Tôi muốn gặp nhân viên tư vấn');
    setAdvisorMode(true);
    setShowPresets(false);
    appendMessage(
      'bot',
      user
        ? `Chào ${user.fullName}, bộ phận tư vấn Learnova đã sẵn sàng hỗ trợ (8:00 – 22:00). Bạn hãy nhập nội dung cần tư vấn bên dưới hoặc gửi câu hỏi trực tiếp tới giảng viên.`
        : 'Bộ phận tư vấn Learnova đã sẵn sàng hỗ trợ (8:00 – 22:00). Bạn hãy để lại câu hỏi kèm SĐT hoặc email bên dưới để tư vấn viên phản hồi ngay.',
      { showQaLink: true }
    );
  };

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    appendMessage('user', trimmed);
    setInput('');

    if (advisorMode) {
      if (!advisorSubmitted) {
        setAdvisorSubmitted(true);
        appendMessage(
          'bot',
          `Đã tiếp nhận yêu cầu hỗ trợ của bạn. Tư vấn viên Learnova sẽ phản hồi sớm nhất qua ${user?.email || 'thông tin liên hệ bạn cung cấp'} hoặc email trung.ndd.65ttql@ntu.edu.vn.`
        );
      } else {
        appendMessage('bot', 'Thông tin bổ sung của bạn đã được ghi nhận vào phiên hỗ trợ hiện tại.');
      }
      return;
    }

    if (trimmed.toLowerCase().includes('tư vấn') || trimmed.toLowerCase().includes('nhân viên')) {
      setAdvisorMode(true);
      setShowPresets(false);
      appendMessage(
        'bot',
        'Đang kết nối với nhân viên tư vấn Learnova. Bạn vui lòng nhập câu hỏi kèm SĐT/email liên hệ bên dưới nhé.',
        { showQaLink: true }
      );
      return;
    }

    const auto = matchAutoReply(trimmed);
    if (auto) {
      appendMessage('bot', auto);
    } else {
      appendMessage(
        'bot',
        'Cảm ơn bạn đã nhắn tin! Bạn có thể chọn một câu hỏi gợi ý hoặc bấm "Tôi muốn gặp nhân viên tư vấn" để được hỗ trợ trực tiếp.'
      );
      setShowPresets(true);
    }
  };

  const handleReset = () => {
    setMessages(INITIAL_MESSAGES);
    setShowPresets(true);
    setAdvisorMode(false);
    setAdvisorSubmitted(false);
    setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div
          role="dialog"
          aria-label="Hỗ trợ trực tuyến Learnova"
          className="mb-3 flex h-[480px] max-h-[calc(100vh-6rem)] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
                {advisorMode ? <Headphones className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight">
                  {advisorMode ? 'Tư vấn viên Learnova' : 'Hỗ trợ Learnova'}
                </div>
                <div className="text-[11px] text-slate-300">
                  {advisorMode ? 'Kết nối tư vấn trực tiếp' : 'Giải đáp nhanh & tư vấn khóa học'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng hộp chat"
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Message List */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    m.sender === 'user'
                      ? 'rounded-br-sm bg-blue-700 text-white'
                      : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700 shadow-2xs'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.showQaLink && (
                    <div className="mt-2 border-t border-slate-100 pt-2">
                      <Link
                        to="/qa"
                        onClick={() => setOpen(false)}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Hoặc mở trang Hỏi đáp Q&amp;A với giảng viên →
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {showPresets && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-medium text-slate-400">Câu hỏi thường gặp</div>
                {FAQ_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectFaq(item)}
                    className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-blue-500 hover:bg-blue-50/60 hover:text-blue-800"
                  >
                    {item.question}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleRequestAdvisor}
                  className="flex w-full items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-left text-xs font-semibold text-blue-800 transition hover:border-blue-500 hover:bg-blue-100/70"
                >
                  <Headphones className="h-3.5 w-3.5 shrink-0 text-blue-700" />
                  Tôi muốn gặp nhân viên tư vấn
                </button>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={advisorMode ? 'Nhập nội dung cần tư vấn (kèm SĐT/email)...' : 'Nhập câu hỏi của bạn...'}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white"
            />
            <button
              type="submit"
              aria-label="Gửi tin nhắn"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white transition hover:bg-blue-800"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Thu gọn chat hỗ trợ' : 'Mở chat hỗ trợ khách hàng'}
        className="flex items-center gap-2 rounded-full bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/30 transition hover:-translate-y-0.5 hover:bg-blue-800"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? 'Đóng' : 'Tư vấn'}</span>
      </button>
    </div>
  );
}
