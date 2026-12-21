# Learnova — Hệ thống Bán Khóa học Trực tuyến (E-Learning)

> **Ý nghĩa thương hiệu:** *Learnova — Học tập đổi mới, phát triển không ngừng.*

## 1. Thông tin sinh viên & Đề tài
- **Họ và tên:** Nguyễn Đặng Đức Trung
- **MSSV:** 65134009 — **Lớp:** 65.TTQL-2
- **Ngành:** Thông tin quản lý — **Trường:** Đại học Nha Trang
- **Học phần:** Thương mại điện tử (Thi cuối kỳ)
- **Chủ đề 7:** Xây dựng website bán khóa học trực tuyến (E-learning): Thiết lập chức năng tương tác (diễn đàn, hỏi đáp) và tích hợp cổng thanh toán bảo mật liên ngân hàng.
- **Email liên hệ:** trung.ndd.65ttql@ntu.edu.vn

---

## 2. Công nghệ sử dụng
| Thành phần | Công nghệ | Lý do lựa chọn |
|---|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons, Recharts | Giao diện SPA phản hồi nhanh, hỗ trợ biểu đồ trực quan, dễ bảo trì |
| **Backend** | ASP.NET Core Web API (.NET 10), Dapper, JWT Bearer | Bảo mật mạnh, kết nối SQL Server trực tiếp qua Shared Memory/Named Pipes |
| **Cơ sở dữ liệu** | Microsoft SQL Server 2022 (`NTU_Learning_Hub`) | 22 bảng quan hệ chuẩn hóa, khóa chính/ngoại & ràng buộc toàn vẹn |
| **Thanh toán** | VNPay Sandbox v2.1.0 (`HMAC-SHA512`) + Simulator nội bộ | Hỗ trợ chuyển hướng cổng VNPay Sandbox thật và mô phỏng kiểm thử cục bộ |

---

## 3. Cấu trúc thư mục
```text
NTU_Learning_Hub/
├── backend/                  # ASP.NET Core Web API (.NET 10)
│   ├── Controllers/          # Auth, Courses, CartOrders, Payments, Community, Learning, Instructor, Admin
│   ├── Models/Dtos.cs        # Request DTOs
│   ├── Services/             # DbService, SecurityService (PBKDF2 + JWT), VnPayService (HMAC-SHA512), DatabaseSeeder
│   ├── appsettings.json      # Cấu hình kết nối DB & JWT
│   └── .env.example          # Mẫu biến môi trường (không đưa secret lên Git)
├── frontend/                 # React + Vite + Tailwind CSS
│   ├── public/images/        # Hình ảnh SVG khóa học & avatar chất lượng cao (không lỗi link)
│   └── src/
│       ├── components/       # Navbar, Footer, CourseCard
│       ├── context/          # AuthContext (JWT, giỏ hàng, thông báo)
│       └── pages/            # Home, Courses, CourseDetail, Cart/Checkout, VNPay, Forum, Q&A, Learning, Instructor, Admin
├── database/
│   └── schema.sql            # Script khởi tạo 22 bảng SQL Server
├── docs/
│   ├── README.md             # Hướng dẫn cài đặt & sử dụng
│   ├── SYSTEM_DESIGN.md      # Tài liệu mô tả hệ thống & Sơ đồ (Use Case, ERD, Flowchart)
│   ├── DEMO_SCRIPT.md        # Kịch bản demo bảo vệ 10–15 phút
│   └── screenshots/          # Ảnh minh chứng các chức năng thực tế
└── CHECKPOINT.md             # Nhật ký tiến độ thực hiện
```

---

## 4. Hướng dẫn cài đặt & Chạy hệ thống

### Bước 1: Khởi tạo Cơ sở dữ liệu SQL Server
Chạy script khởi tạo schema bằng `sqlcmd` hoặc SSMS:
```powershell
sqlcmd -S localhost -E -i "database\schema.sql" -C
```
*(Khi Backend khởi động lần đầu, `DatabaseSeeder` sẽ tự động kiểm tra và nạp toàn bộ dữ liệu mẫu tiếng Việt nếu các bảng còn trống.)*

### Bước 2: Chạy Backend API (cổng `5050`)
```powershell
cd backend
dotnet run --urls http://localhost:5050
```
Kiểm tra hoạt động tại: `http://localhost:5050/api/health`

### Bước 3: Chạy Frontend (cổng `5173`)
```powershell
cd frontend
npm install
npm run dev -- --port 5173
```
Truy cập website tại: **http://localhost:5173**

---

## 5. Hướng dẫn cấu hình cổng thanh toán VNPay Sandbox thật
1. Sinh viên đăng ký tài khoản Merchant Sandbox miễn phí tại: https://sandbox.vnpayment.vn/devreg bằng email `trung.ndd.65ttql@ntu.edu.vn`.
2. Sau khi VNPay gửi email chứa `vnp_TmnCode` và `vnp_HashSecret`, cấu hình qua biến môi trường (PowerShell) trước khi chạy backend:
```powershell
$env:VNPAY_TMN_CODE="MA_TMN_CUA_BAN"
$env:VNPAY_HASH_SECRET="CHUOI_HASH_SECRET_CUA_BAN"
cd backend
dotnet run --urls http://localhost:5050
```
3. **Chế độ mặc định khi chưa có key:** Hệ thống tự động sử dụng **Mô phỏng VNPay Sandbox nội bộ** (`/vnpay-simulator`) với cùng chuẩn ký và xác minh `HMAC-SHA512`, gắn nhãn rõ *"Mô phỏng — Không phải giao dịch ngân hàng thật"*, giúp kiểm thử thành công (`00`), hủy (`24`), thất bại (`51`) và sai chữ ký (`97`).

---

## 6. Tài khoản Demo & Mã giảm giá

| Vai trò | Email | Mật khẩu | Phạm vi truy cập |
|---|---|---|---|
| **Admin** | `admin@ntulearning.edu.vn` | `Admin@123` | Dashboard `/admin`, quản lý tài khoản, khóa học, đơn hàng, giao dịch, kiểm duyệt |
| **Giảng viên** | `giangvien1@ntulearning.edu.vn` | `Instructor@123` | Dashboard `/instructor`, quản lý khóa học mình dạy, trả lời Q&A |
| **Học viên** | `sinhvien1@ntulearning.edu.vn` | `Student@123` | Mua khóa học, học bài, diễn đàn, Q&A, đánh giá |

- **Mã giảm giá mẫu:** `NTU2026` (giảm 15%, đơn từ 300.000đ), `SINHVIEN20` (giảm 20%, đơn từ 500.000đ), `GIAM100K` (giảm 100.000đ, đơn từ 600.000đ).
- **Thẻ test VNPay NCB:** Số thẻ `970419852619143219` • Chủ thẻ `NGUYEN VAN A` • Ngày phát hành `07/15` • OTP `123456`.
