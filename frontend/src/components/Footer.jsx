import { Link } from 'react-router-dom';
import { GraduationCap, Mail, MapPin, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-20 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5 text-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-extrabold">Learnova</div>
              <div className="text-xs text-blue-300">Học tập đổi mới, phát triển không ngừng</div>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Nền tảng học tập trực tuyến chuẩn đại học và doanh nghiệp, tích hợp diễn đàn cộng đồng, hỏi đáp Q&amp;A cùng giảng viên và cổng thanh toán VNPay bảo mật HMAC-SHA512.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Khám phá</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/courses" className="hover:text-white">Tất cả khóa học</Link></li>
            <li><Link to="/courses?category=thuong-mai-dien-tu" className="hover:text-white">Thương mại điện tử</Link></li>
            <li><Link to="/courses?category=power-bi" className="hover:text-white">Power BI &amp; Dữ liệu</Link></li>
            <li><Link to="/forum" className="hover:text-white">Diễn đàn thảo luận</Link></li>
            <li><Link to="/qa" className="hover:text-white">Hỏi đáp cùng giảng viên</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Chính sách &amp; Bảo mật</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Xác thực chữ ký VNPay HMAC-SHA512
            </li>
            <li>Không lưu thông tin thẻ / OTP ngân hàng</li>
            <li>Kiểm soát quyền truy cập bài giảng trả phí</li>
            <li>Chính sách hoàn tiền &amp; hỗ trợ học viên 24/7</li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Thông tin đồ án</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li className="font-semibold text-white">Nguyễn Đặng Đức Trung (MSSV: 65134009)</li>
            <li>Lớp: 65.TTQL-2 • Ngành Thông tin quản lý</li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-blue-400" />
              Trường Đại học Nha Trang
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-blue-400" />
              trung.ndd.65ttql@ntu.edu.vn
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-5 text-center text-xs text-slate-500">
        © 2026 Learnova — Học tập đổi mới, phát triển không ngừng. Đồ án Thi Cuối Kỳ Học phần Thương mại điện tử.
      </div>
    </footer>
  );
}
