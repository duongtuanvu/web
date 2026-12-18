# LinhSumi Realty

Website bất động sản tiếng Việt, CMS và Mini CRM trên cùng một bộ dữ liệu. Đây là **bản minh họa**: không có tin rao hoặc môi giới thật; không nhập dữ liệu riêng tư của khách hàng thật vào bản demo.

## Chạy trên máy cá nhân

Cần Node ≥22.18 và pnpm ≥10.20. Không cần tài khoản Cloudflare để chạy bản local. Lệnh dưới đây chạy từ thư mục có file này:

```sh
pnpm install --frozen-lockfile
pnpm setup:local
pnpm dev
```

Mở **http://localhost:3000**; quản trị tại **http://localhost:3000/admin**. Dùng đúng hostname khi đăng nhập (không đổi qua lại 127.0.0.1/localhost trong một phiên). API nội bộ mặc định http://127.0.0.1:8787. Trình duyệt chỉ giao tiếp với `/api/*` cùng origin của website. Tài khoản demo local: `admin@realty.test`; xem mật khẩu tạo riêng trên máy trong `apps/api/.local-admin.json`. File này chỉ có ở máy local và bị git bỏ qua, không có mật khẩu chung trên GitHub.

- Kiểm tra lại schema: `pnpm db:migrate`. Đừng chạy seed/reset trên dữ liệu thật.
- `pnpm typecheck` kiểm tra TypeScript; `pnpm test:unit` kiểm thử tìm kiếm; `pnpm test:api` xem điều kiện trong TEST_REPORT.md.
- `pnpm build` đóng gói Next và kiểm tra bundle API. `pnpm build:cloudflare` là kiểm tra riêng cho adapter Workers; build Next thành công không thay cho kiểm tra này.
- `pnpm test:e2e` chạy trong terminal thứ hai sau `pnpm dev`. Cần Chromium (`pnpm exec playwright install chromium` hoặc đặt `CHROMIUM_PATH` trỏ đến Chrome/Chromium hiện có). Xem báo cáo về phạm vi đã xác minh.

## Tài liệu

[Kiến trúc](ARCHITECTURE.md) · [Phạm vi tính năng](FEATURES.md) · [Cơ sở dữ liệu](DATABASE.md) · [Cấu hình Cloudflare](DEPLOYMENT.md) · [Hướng dẫn sử dụng](USER_GUIDE.md) · [Bằng chứng kiểm thử](TEST_REPORT.md).

Mỗi doanh nghiệp có Worker, D1, R2, domain và secret riêng. Bản mặc định **không cho index** và không tự tạo dịch vụ từ xa. Khởi động local không yêu cầu API key, LLM hoặc thanh toán. Không bật Actions hay tự triển khai production.

[Bộ seed và nguồn ảnh minh họa](docs/DEMO_DATA.md). Muốn chạy toàn bộ kiểm tra tích hợp bằng một lệnh (sau build và setup local): `node scripts/verify-local.mjs`. Lệnh tự bật/tắt hai server loopback; hãy dừng hai server dev cũ trước. Dùng `node scripts/verify-local.mjs --workers` sau `pnpm build:cloudflare` để kiểm tra service binding trong runtime Workers.

## Ảnh từ bản chạy thật

[Luxury (desktop)](docs/evidence/public-luxury-1440.jpg) · [Luxury (mobile)](docs/evidence/public-luxury-375.jpg) · [Marketplace](docs/evidence/public-marketplace-1440.jpg) · [Project](docs/evidence/public-project-1440.jpg) · [Admin](docs/evidence/dashboard-1440.jpg).
