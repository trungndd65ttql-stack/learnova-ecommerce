# CHECKPOINT - Learnova

## 1. Thông tin chung
- **Đề tài:** Chủ đề 7 - Xây dựng website bán khóa học trực tuyến (E-learning): Thiết lập chức năng tương tác (diễn đàn, hỏi đáp) và tích hợp cổng thanh toán bảo mật liên ngân hàng.
- **Tên website:** Learnova (*Học tập đổi mới, phát triển không ngừng*)
- **Sinh viên:** Nguyễn Đặng Đức Trung (MSSV: 65134009 - Lớp: 65.TTQL-2 - ĐH Nha Trang)

## 2. Công nghệ đã chọn
- **Frontend:** React 19 + Vite + Tailwind CSS v4 + React Router + Lucide Icons + Recharts
- **Backend:** ASP.NET Core Web API (.NET 10) + Dapper + Microsoft.Data.SqlClient + JWT Bearer + PBKDF2-SHA256
- **Database:** Microsoft SQL Server 2022 (`NTU_Learning_Hub` - 22 bảng quan hệ)
- **Thanh toán:** VNPay Sandbox v2.1.0 (`HMAC-SHA512`) + Chế độ Mô phỏng Sandbox nội bộ

## 3. Các chức năng đã hoàn thành
- [x] Thiết kế & khởi tạo CSDL SQL Server 22 bảng (`database/schema.sql`) + dữ liệu mẫu tiếng Việt (8 danh mục, 20 khóa học, 5 giảng viên, 10 học viên, 1 admin, đơn hàng, diễn đàn, Q&A, đánh giá, mã giảm giá).
- [x] Quản lý tài khoản & bảo mật: Đăng ký, Đăng nhập, Đăng xuất, Quên & Đặt lại mật khẩu, Cập nhật hồ sơ, Đổi mật khẩu, RBAC 3 vai trò (`Admin`, `Instructor`, `Student`).
- [x] Khóa học: Tìm kiếm, lọc đa tiêu chí, sắp xếp, phân trang, chi tiết khóa học, xem trước bài học miễn phí, chống truy cập trái phép bài học trả phí (`403 Forbidden`).
- [x] Giỏ hàng & Đơn hàng: Thêm/xóa giỏ hàng, chống mua trùng (`409`), kiểm tra & áp dụng mã giảm giá tại backend, tính tiền server-side, lịch sử đơn hàng.
- [x] Cổng thanh toán VNPay Sandbox v2.1.0: Ký URL HMAC-SHA512, xử lý ReturnUrl & IPN, kiểm tra chữ ký (`97`), kiểm tra số tiền (`04`), chống xử lý trùng (idempotency), xử lý hủy (`24`) và thất bại (`51`), cấp quyền học sau khi xác nhận thành công (`00`).
- [x] Diễn đàn thảo luận & Hỏi đáp Q&A theo khóa học + Thông báo thời gian thực khi có phản hồi/trả lời.
- [x] Khu vực học tập: Khóa học của tôi, trình phát bài học, đánh dấu hoàn thành & tính phần trăm tiến độ, đánh giá 1-5 sao.
- [x] Dashboard Giảng viên (`/instructor`) & Dashboard Admin (`/admin`) với biểu đồ doanh thu/học viên từ SQL Server và đầy đủ chức năng quản trị/kiểm duyệt.
- [x] Kiểm thử API tự động (`verify_api.py`) và kiểm thử trình duyệt trực tiếp (Desktop + Mobile 375px) kèm bộ ảnh minh chứng trong `docs/screenshots/`.
- [x] Tài liệu hoàn chỉnh trong `docs/` (`README.md`, `SYSTEM_DESIGN.md`, `DEMO_SCRIPT.md`).

## 4. Trạng thái tích hợp thanh toán
- Đã cài đặt đầy đủ giao thức VNPay Sandbox v2.1.0 (`HMAC-SHA512`).
- **Cần người dùng hỗ trợ (nếu muốn chuyển hướng sang cổng VNPay Sandbox trực tuyến):** Đăng ký tài khoản Sandbox tại `https://sandbox.vnpayment.vn/devreg` bằng email `trung.ndd.65ttql@ntu.edu.vn` và đặt biến môi trường `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`. Khi chưa cấu hình 2 biến này, hệ thống dùng chế độ **Mô phỏng VNPay Sandbox nội bộ** (đã gắn nhãn rõ ràng).

## 5. Lỗi đã phát hiện & đã sửa trong quá trình kiểm thử
1. `schema.sql` (`Msg 1785` multiple cascade paths trên `LearningProgress`) -> đổi FK `CourseId`/`LessonId` sang `ON DELETE NO ACTION` và chạy thành công 22 bảng.
2. `CartOrdersController.EvaluateCoupon` lỗi runtime binder khi trả tuple từ `dynamic` -> thay bằng `sealed record CouponEval` và ép kiểu `(object?)coupon`.
3. Mobile `375px` bị tràn ngang nhẹ ở Header và Testimonial card -> ẩn phụ đề logo trên mobile và thêm `min-w-0` cho thẻ đánh giá.
