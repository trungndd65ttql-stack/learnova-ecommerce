# Hướng dẫn Publish Website Learnova 24/7 Miễn phí lên Cloud

Kiến trúc 24/7 miễn phí (tắt máy tính vẫn chạy):
- **Database:** PostgreSQL miễn phí trên **Neon** (https://neon.tech) — dữ liệu lưu lâu dài, tự tạo bảng + dữ liệu mẫu khi backend khởi động lần đầu.
- **Backend (.NET 10 Docker):** **Render** (https://render.com) hoặc **Koyeb** (https://www.koyeb.com) sử dụng [backend/Dockerfile](../backend/Dockerfile) và [render.yaml](../render.yaml).
- **Frontend (React + Vite):** **Cloudflare Pages** (https://dash.cloudflare.com) hoặc **Vercel** (https://vercel.com) — miễn phí băng thông không giới hạn, SSL tự động.

---

## Bước 1: Tạo Database PostgreSQL miễn phí trên Neon
1. Đăng ký/đăng nhập miễn phí tại https://neon.tech (bằng email `trung.ndd.65ttql@ntu.edu.vn` hoặc GitHub).
2. Tạo project tên `learnova-db`.
3. Copy chuỗi **Connection String** dạng `postgresql://...` (đã gồm SSL).

## Bước 2: Đẩy mã nguồn lên GitHub
1. Tạo repository mới trên GitHub (ví dụ `learnova-ecommerce`).
2. Đẩy thư mục `NTU_Learning_Hub` lên GitHub (nhớ không đẩy file `.env` thật).

## Bước 3: Deploy Backend lên Render (hoặc Koyeb)
1. Đăng nhập https://render.com → **New + → Web Service** (chọn repo GitHub của bạn).
2. Cấu hình:
   - **Root Directory:** `backend`
   - **Runtime:** `Docker`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/api/health`
3. Thêm các biến môi trường (**Environment Variables**):
   - `DATABASE_URL` = *(chuỗi `postgresql://...` từ Neon ở Bước 1)*
   - `JWT_SECRET` = *(chuỗi bí mật ngẫu nhiên dài >= 32 ký tự)*
   - `CORS_ORIGINS` = `https://learnova.pages.dev` *(thay bằng URL Frontend ở Bước 4)*
   - `FRONTEND_URL` = `https://learnova.pages.dev`
   - `VNPAY_RETURN_URL` = `https://learnova.pages.dev/payment/vnpay-return`
4. Sau khi deploy xong, ghi lại URL Backend (ví dụ `https://learnova-api.onrender.com`).

## Bước 4: Deploy Frontend lên Cloudflare Pages (hoặc Vercel)
1. Trên **Cloudflare Pages** (hoặc **Vercel**), kết nối repo GitHub:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Thêm biến môi trường:
   - `VITE_API_URL` = `https://learnova-api.onrender.com/api`
3. Deploy xong → copy URL Frontend vừa nhận được (ví dụ `https://learnova.pages.dev`) và cập nhật lại `CORS_ORIGINS`, `FRONTEND_URL`, `VNPAY_RETURN_URL` trên Render (Bước 3).

> **Lưu ý:** Lần đầu tiên Backend khởi động với `DATABASE_URL` trống, `DatabaseSeeder` tự động tạo toàn bộ 22 bảng PostgreSQL (`dbo.*`) và nạp đủ 20 khóa học, 8 danh mục, 5 giảng viên, 10 học viên, diễn đàn, Q&A và đơn hàng mẫu.
