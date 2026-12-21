# Kịch bản Demo Bảo vệ Đồ án Cuối kỳ (10–15 phút)

**Sinh viên trình bày:** Nguyễn Đặng Đức Trung (MSSV: 65134009 — Lớp 65.TTQL-2)  
**Đề tài:** Chủ đề 7 — Xây dựng website bán khóa học trực tuyến **Learnova** (*Học tập đổi mới, phát triển không ngừng*): Thiết lập chức năng tương tác (diễn đàn, hỏi đáp) và tích hợp cổng thanh toán bảo mật liên ngân hàng.

---

## Phần 1: Giới thiệu tổng quan & Kiến trúc (2 phút)
1. Mở trang chủ tại `http://localhost:5173`.
2. Trình bày bối cảnh, mục tiêu đề tài và công nghệ: **React + Tailwind CSS** (Frontend), **ASP.NET Core Web API (.NET 10)** (Backend), **SQL Server 2022** (22 bảng quan hệ).
3. Lướt qua trang chủ: Hero Banner, 8 danh mục khóa học, tab Bán chạy/Mới nhất/Đánh giá cao, đội ngũ 5 giảng viên, đánh giá học viên và Footer.

## Phần 2: Tìm kiếm, Lọc khóa học & Bảo vệ nội dung trả phí (2 phút)
1. Vào `/courses`, gõ từ khóa tìm kiếm (vd: `VNPay`), lọc theo danh mục **Thương mại điện tử**, trình độ, mức giá và sắp xếp.
2. Mở chi tiết khóa học *Xây dựng và Vận hành Hệ thống Thương mại Điện tử Toàn diện*:
   - Nhấn **Xem trước** bài học thử miễn phí (modal học thử mở ngay).
   - Chỉ ra các bài học trả phí có biểu tượng ổ khóa.
   - Nhấn mạnh cơ chế bảo mật: nếu chưa mua mà gõ thẳng `/learn/1`, Backend trả về `403 Forbidden`.

## Phần 3: Trọng tâm 1 — Quy trình Mua hàng & Thanh toán Liên ngân hàng VNPay (4–5 phút)
1. Vào `/login`, chọn nhanh tài khoản demo Học viên (`sinhvien1@ntulearning.edu.vn` / `Student@123`).
2. Mở một khóa học chưa sở hữu (vd: *SQL Server Chuyên sâu cho Phân tích Dữ liệu Kinh doanh*), bấm **Thêm vào giỏ hàng** rồi vào `/cart`.
3. Nhập mã giảm giá `NTU2026` -> cho giảng viên thấy hệ thống kiểm tra điều kiện mã giảm giá ở Backend và trừ tiền ngay.
4. Chọn ngân hàng **NCB** và bấm **Thanh toán bảo mật qua VNPay**.
5. Tại màn hình cổng thanh toán (chỉ rõ chữ ký `HMAC-SHA512` và `vnp_TxnRef`):
   - **Demo bảo mật (tùy chọn nhanh):** Nhấn **Kiểm thử Sai chữ ký HMAC (Mã 97)** -> hệ thống phát hiện chữ ký bị chỉnh sửa và từ chối mở khóa học!
   - **Demo thanh toán thành công:** Tạo thanh toán lại từ `/orders` -> chọn **Xác nhận Thanh toán thành công (00)**.
   - Tại `/payment/vnpay-return`: hệ thống xác minh chữ ký, đối soát số tiền, cập nhật đơn `Paid`, kích hoạt quyền học vào bảng `Enrollments` và gửi thông báo.
6. Vào `/my-courses` -> bấm **Vào học** -> đánh dấu hoàn thành 1 bài học để thấy thanh tiến độ tăng trực tiếp từ dữ liệu SQL Server.

## Phần 4: Trọng tâm 2 — Chức năng Tương tác: Diễn đàn & Hỏi đáp Q&A (3 phút)
1. **Diễn đàn (`/forum`):**
   - Phân biệt rõ với giảng viên: Diễn đàn dùng để thảo luận mở theo chủ đề khóa học hoặc toàn hệ thống.
   - Chọn 1 bài viết xem bình luận lồng nhau; tạo nhanh 1 bài viết mới hoặc bình luận để thấy lượt phản hồi tăng thực tế.
2. **Hỏi đáp Q&A (`/qa`):**
   - Lọc câu hỏi theo khóa học và trạng thái *Chưa trả lời*.
   - Đặt 1 câu hỏi mới với tư cách Học viên -> chuyển sang tài khoản Giảng viên (`giangvien1@ntulearning.edu.vn`) -> trả lời câu hỏi và nhấn **Đánh dấu hữu ích** -> trạng thái chuyển sang *Đã trả lời* và học viên nhận thông báo chuông trên Navbar.

## Phần 5: Dashboard Giảng viên & Quản trị Admin (2 phút)
1. Đăng nhập tài khoản **Admin** (`admin@ntulearning.edu.vn` / `Admin@123`) vào `/admin`.
2. Trình bày các chỉ số KPI thực tế và 2 biểu đồ Recharts (*Doanh thu theo tháng*, *Học viên đăng ký theo tháng*) vừa cập nhật từ giao dịch demo vừa thực hiện.
3. Lướt nhanh các tab quản lý: Phân quyền tài khoản, Đơn hàng & Giao dịch VNPay (hiển thị `TxnRef`, `BankCode`, `ResponseCode`), Mã giảm giá và Kiểm duyệt diễn đàn/đánh giá.
4. Kết luận & sẵn sàng trả lời câu hỏi phản biện của giảng viên.
