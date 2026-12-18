# Kiểm thử và điều kiện bàn giao

Môi trường: Linux x64, Node 24.24.0, pnpm 11.25.0; Next.js 16.5.3, OpenNext Cloudflare 1.21.1, Wrangler 4.175.0. Kiểm thử trên localhost, không tạo tài nguyên Cloudflare từ xa, không dùng thông tin khách thật.

Kết quả cuối cùng được ghi sau khi xác minh lại đầy đủ; bảng này không phải chứng nhận cho production, iOS Safari thật hoặc dữ liệu khách hàng thật. Dùng danh sách dưới đây để tái chạy:

| Kiểm tra | Cách tái chạy |
|---|---|
| Rule/loan parser | `pnpm test:unit` |
| Seed và quan hệ dữ liệu | `python3 apps/api/tests/demo_data_test.py` |
| Backend, CRUD, phiên, phân quyền | `pnpm test:api` |
| Typecheck | `pnpm typecheck` |
| Next, bundle API | `pnpm build` |
| Worker web, binding với Worker API | `pnpm build:cloudflare && node scripts/verify-local.mjs --workers` |
| Public/admin, viewport, browser | `node scripts/verify-local.mjs` sau setup và build; tùy chọn `E2E_FULL=1` để mở tất cả trang mẫu trên cả 5 cỡ màn hình. |

## Kết quả đã ghi nhận, 18/12/2026

- TypeScript API + web đạt; Next production và bản chuyển đổi OpenNext tạo Worker thành công. Hai Worker chạy local, trình duyệt không gọi thẳng D1/R2. D1 áp dụng hai migration và seed; 72 tin (68 công khai), 6 dự án, 5 môi giới, 15 bài, 8 loại bài, 24 lead (trong đó 7 lịch xem).
- Rule/loan: **62/62**; seed/quan hệ/media: **6/6**. API: **9/9 nhóm** dùng workerd/D1/R2 cục bộ, gồm phân trang, CRUD/clone/redirect, phiên và thu hồi, 4 vai trò, giới hạn yêu cầu, ghi chú/lịch hẹn, cập nhật cấu hình, upload rồi đọc lại file, import/export CSV.
- Chromium headless 158 (phần mềm, Linux): **80/80 kiểm tra**, mở 15 URL mẫu tại **375, 390, 768, 1024, 1440px**, cộng 5 kiểm tra dữ liệu/theme/SEO/quyền. Đã sửa và kiểm tra lại tràn 18px của thẻ dự án tại 768px. Không có lỗi JS hoặc console trong lần quét này. [Chi tiết](docs/evidence/smoke.json).
- **5/5** hành trình xuyên tầng: lưu/so sánh/lịch sử qua reload; tạo lead trên website; login với HttpOnly cookie; tìm lead ở CRM table & Kanban; 9 màn admin × 5 chiều rộng. [Kết quả](docs/evidence/journey.json).
- **5/5** hành trình người mua bổ sung: sửa chip, gallery/keyboard, giới hạn so sánh bốn tin, lịch xem thật vào D1, ba theme trên desktop/mobile. [Kết quả](docs/evidence/public-flows.json).
- Admin: [13/13](docs/evidence/admin-e2e.json) kiểm tra quản trị/chỉnh sửa/CRM/layout và [10/10](docs/evidence/admin-cms-e2e.json) kiểm tra CMS, category, quyền, ảnh R2, CSV, thương hiệu và khóa chỉ mục. Không lỗi console/page trong hai lượt này.
- MapLibre thực sự dựng WebGL, gom cụm → mở → chọn giá → mở tin; lọc đồng thời danh sách/marker, không gọi tile ngoài mặc định. Thiếu WebGL có danh sách thay thế. Không phải chỉ ảnh chụp bản đồ.
- Đặt lại demo local đã kiểm thử trên kho tạm riêng; dữ liệu cũ được chuyển vào bản sao lưu, migrate/seed và tài khoản mới làm việc trong D1 mới. Không xóa hoặc sao lưu dữ liệu production.
- Chưa thử domain thật/Cloudflare account thật, thiết bị iOS/Android vật lý, tải đồng thời thực tế, vận hành production hay giao nhận email/Zalo. Đây là demo dữ liệu mô phỏng, không phải tin rao thật. Giá/thuế/pháp lý và quyền ảnh phải xác minh lại khi giao cho một khách hàng thật.
- **110 liên kết/ảnh nội bộ độc nhất** từ 15 trang: không có địa chỉ hỏng. Lần đầu phát hiện trang sai URL hiển thị giao diện 404 nhưng trả HTTP 200 do SSR streaming. Sau sửa, workerd trả đúng **HTTP 404 cho cả năm loại** (trang CMS, bất động sản, dự án, môi giới, bài viết); xác minh lại trình duyệt và [báo cáo link](docs/evidence/internal-links.json). API đổi slug có kiểm thử redirect riêng.
- **11/11** kiểm tra app chạy trong runtime Workers thật ở local: 2 API qua service binding, robots/sitemap, hai trang SSR và 5 đường dẫn không tồn tại. Build cuối: Worker web **1.380,48 KiB gzip**, API **187,59 KiB gzip** (Wrangler dry-run); không có remote upload. Đây là kích thước bundle, không phải kết quả tải thực tế trên gói Free.
