# Tài liệu Mô tả Hệ thống — Learnova

## 1. Mục tiêu đề tài
Xây dựng hoàn chỉnh nền tảng thương mại điện tử kinh doanh khóa học trực tuyến **Learnova** (*Học tập đổi mới, phát triển không ngừng*) đáp ứng nghiệp vụ thực tế: tìm kiếm/lọc khóa học, giỏ hàng và mã giảm giá, thanh toán liên ngân hàng qua cổng VNPay có xác minh chữ ký bảo mật `HMAC-SHA512`, khu vực học tập bảo vệ nội dung trả phí, cùng hai phân hệ tương tác tách biệt là **Diễn đàn thảo luận** và **Hỏi đáp Q&A theo khóa học**.

## 2. Đối tượng sử dụng & Phân quyền (RBAC)
- **Khách vãng lai (Guest):** Xem trang chủ, tìm kiếm/lọc khóa học, xem chi tiết khóa học, xem bài học thử (`IsPreview = 1`), đọc diễn đàn và Q&A.
- **Học viên (Student):** Quản lý hồ sơ, thêm/xóa giỏ hàng, áp mã giảm giá, đặt mua & thanh toán VNPay, học tập & đánh dấu hoàn thành bài giảng, đăng bài/bình luận diễn đàn, đặt câu hỏi Q&A, đánh giá 1–5 sao khóa học đã mua.
- **Giảng viên (Instructor):** Toàn quyền như học viên + Dashboard `/instructor` quản lý khóa học của mình (thêm/sửa/xóa chương & bài giảng), xem danh sách học viên & doanh thu liên quan, trả lời Q&A và đánh dấu câu trả lời hữu ích. Không thể chỉnh sửa khóa học của giảng viên khác.
- **Quản trị viên (Admin):** Dashboard `/admin` thống kê doanh thu & tăng trưởng theo tháng từ SQL Server, quản lý người dùng & phân quyền, danh mục, khóa học, đơn hàng, lịch sử giao dịch VNPay, mã giảm giá và kiểm duyệt diễn đàn/Q&A/đánh giá.

---

## 3. Sơ đồ Use Case (Use Case Diagram)

```mermaid
flowchart LR
    Guest([Khách vãng lai])
    Student([Học viên])
    Instructor([Giảng viên])
    Admin([Quản trị viên])
    VNPay([Cổng VNPay Sandbox])

    subgraph "NTU Learning Hub"
        UC1["Tìm kiếm & Lọc khóa học"]
        UC2["Đăng ký / Đăng nhập / Quên MK"]
        UC3["Giỏ hàng & Áp mã giảm giá"]
        UC4["Thanh toán liên ngân hàng VNPay"]
        UC5["Học bài & Theo dõi tiến độ"]
        UC6["Diễn đàn thảo luận & Bình luận"]
        UC7["Hỏi đáp Q&A & Đánh dấu hữu ích"]
        UC8["Đánh giá khóa học 1-5 sao"]
        UC9["Quản lý khóa học & Bài giảng"]
        UC10["Dashboard Thống kê & Kiểm duyệt"]
    end

    Guest --> UC1
    Guest --> UC2
    Student --> UC1
    Student --> UC3
    Student --> UC4
    Student --> UC5
    Student --> UC6
    Student --> UC7
    Student --> UC8
    UC4 <--> VNPay
    Instructor --> UC6
    Instructor --> UC7
    Instructor --> UC9
    Admin --> UC10
    Admin --> UC6
    Admin --> UC7
```

---

## 4. Mô hình Cơ sở dữ liệu (ERD)

```mermaid
erDiagram
    Roles ||--o{ Users : "has"
    Users ||--o| Instructors : "profile"
    Users ||--o| Cart : "owns"
    Users ||--o{ Orders : "places"
    Users ||--o{ Enrollments : "enrolls"
    Users ||--o{ ForumPosts : "writes"
    Users ||--o{ Questions : "asks"
    Users ||--o{ Reviews : "rates"
    Users ||--o{ Notifications : "receives"

    Categories ||--o{ Courses : "contains"
    Instructors ||--o{ Courses : "teaches"
    Courses ||--o{ CourseSections : "has"
    CourseSections ||--o{ Lessons : "contains"

    Cart ||--o{ CartItems : "has"
    Courses ||--o{ CartItems : "in"

    Coupons ||--o{ Orders : "applies"
    Orders ||--o{ OrderDetails : "contains"
    Orders ||--o{ Payments : "records"
    Courses ||--o{ OrderDetails : "ordered"

    Courses ||--o{ Enrollments : "grants"
    Courses ||--o{ LearningProgress : "tracks"
    Lessons ||--o{ LearningProgress : "completed"

    Courses ||--o{ ForumPosts : "discusses"
    ForumPosts ||--o{ ForumComments : "has"
    Courses ||--o{ Questions : "receives"
    Questions ||--o{ Answers : "has"
    Courses ||--o{ Reviews : "receives"
```

---

## 5. Quy trình Nghiệp vụ (Flowcharts)

### 5.1. Quy trình Mua khóa học
```mermaid
flowchart TD
    A[Học viên chọn khóa học] --> B{Đã đăng nhập?}
    B -- Chưa --> C[Chuyển đến trang Đăng nhập]
    B -- Rồi --> D{Đã sở hữu khóa học?}
    D -- Rồi --> E[Chặn mua trùng / Mở nút Vào học]
    D -- Chưa --> F[Thêm vào Giỏ hàng]
    F --> G[Áp mã giảm giá nếu có]
    G --> H[Backend tính lại tổng tiền & Tạo Order Pending]
    H --> I[Chuyển sang cổng thanh toán VNPay]
```

### 5.2. Quy trình Thanh toán Liên ngân hàng (VNPay HMAC-SHA512)
```mermaid
flowchart TD
    A[Tạo yêu cầu thanh toán từ Order Pending] --> B[Backend tạo TxnRef duy nhất & Ký HMAC-SHA512]
    B --> C[Chuyển hướng đến VNPay Sandbox / Simulator]
    C --> D[Người dùng chọn ngân hàng & xác nhận / hủy]
    D --> E[VNPay trả về ReturnUrl & gọi IPN về Backend]
    E --> F{Xác minh chữ ký HMAC-SHA512?}
    F -- Sai chữ ký Code 97 --> G[Từ chối giao dịch & Ghi log cảnh báo]
    F -- Hợp lệ --> H{Kiểm tra TxnRef & Số tiền & Chưa xử lý?}
    H -- Đã xử lý --> I[Trả về kết quả Idempotent - Không cấp trùng]
    H -- Hợp lệ --> J{ResponseCode == 00?}
    J -- Không 24/51 --> K[Cập nhật Order/Payment Cancelled/Failed]
    J -- Có 00 --> L[Cập nhật Paid + Cấp Enrollments + Xóa giỏ + Thông báo]
```

### 5.3. Quy trình Hỏi đáp Q&A & Thông báo
```mermaid
flowchart TD
    A[Học viên đặt câu hỏi theo Khóa học] --> B[Lưu bảng Questions IsResolved=0]
    B --> C[Tạo Notification gửi Giảng viên phụ trách]
    C --> D[Giảng viên xem & Gửi câu trả lời vào Answers]
    D --> E[Đặt IsResolved=1 & Tùy chọn đánh dấu IsHelpful=1]
    E --> F[Tạo Notification báo lại cho Học viên]
```

---

## 6. Các biện pháp Bảo mật đã triển khai
1. **Mã hóa mật khẩu an toàn:** PBKDF2-SHA256 với 100.000 vòng lặp và Salt ngẫu nhiên 16 byte cho mỗi tài khoản; kiểm tra bằng `FixedTimeEquals`.
2. **Xác thực & Phân quyền:** JWT Bearer ký HMAC-SHA256; mỗi endpoint quản trị/giảng viên/học viên đều gắn `[Authorize(Roles = ...)]` và kiểm tra quyền sở hữu dữ liệu.
3. **Chống SQL Injection & XSS:** Mọi truy vấn SQL qua Dapper đều sử dụng tham số hóa (`@Param`), tuyệt đối không nối chuỗi SQL; React tự động escape nội dung hiển thị.
4. **Toàn vẹn giá & thanh toán:** Tổng tiền đơn hàng và mức giảm giá luôn được Backend tính lại từ bảng `Courses` và `Coupons`, không tin tưởng giá gửi từ trình duyệt. Giao dịch VNPay được xác minh chữ ký `HMAC-SHA512`, đối chiếu `vnp_Amount` và chống xử lý trùng (idempotency).
5. **Bảo vệ nội dung khóa học trả phí:** API `/api/learning/course/{courseId}` kiểm tra bảng `Enrollments`; người chưa mua truy cập trực tiếp URL sẽ bị chặn với HTTP `403 Forbidden`.
6. **Không lưu dữ liệu thẻ nhạy cảm:** Hệ thống không lưu số thẻ ngân hàng, mật khẩu ngân hàng hay mã OTP vào CSDL; khóa bí mật VNPay quản lý qua biến môi trường (`VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`).
