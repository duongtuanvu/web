# Triển khai và vận hành

Chưa tạo tài nguyên Cloudflare, chưa gắn domain và chưa chạy deploy thật. Local sử dụng workerd/Miniflare; số tài khoản Free, chi phí và hạn mức thực tế cần kiểm tra trên tài khoản của khách. Không có lệnh nào trong `pnpm dev` tự nâng cấp tài khoản.

## Kiểm tra trước khi đưa lên cloud

1. Dùng `pnpm install --frozen-lockfile` → `pnpm setup:local` → test, sau đó `pnpm build` và `pnpm build:cloudflare`. Khi cần kiểm tra chính runtime Workers, chạy Worker API local và `pnpm preview:cloudflare` trong terminal khác (tắt Next dev đang dùng cổng 3000). Không cấu hình remote binding trong lúc kiểm thử local.
2. Frontend dùng **Next.js → OpenNext → Workers**, không phải Pages static export; App Router, SSR, route handlers đều cần server. Hướng dẫn chính thức: https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/ . Cấu hình `nodejs_compat`, mục `assets`, `main=.open-next/worker.js`, binding `REALTY_API`.
3. Chỉ khi chủ tài khoản duyệt: tạo D1 và R2 **riêng của doanh nghiệp**. Nhánh này trỏ binding `DB` tới D1 `bds`; khi triển khai cho doanh nghiệp khác, cập nhật tên và ID D1 cùng bucket R2 ở `apps/api/wrangler.jsonc`. Không dùng bucket public để lưu dữ liệu lead. Thay tên hai Worker và service target cùng nhau nếu dùng thương hiệu riêng.
4. Cấu hình URL khách thật cho `SITE_ORIGIN` của web và `PUBLIC_ORIGIN` của API. Tạo secret JWT ngẫu nhiên mới bằng hệ thống secret của Workers, tuyệt đối không dùng local .dev.vars hoặc để trong frontend. Xem `apps/api/.dev.vars.example` và `apps/api/CONTRACT.md`. Tạo tài khoản quản trị riêng; không đẩy mật khẩu thử nghiệm.
5. Áp dụng **remote migrations sau khi có bản sao lưu**. Không đưa seed minh họa vào D1 production; xem chiến lược backup dưới đây. Kiểm tra src hình, chính sách dữ liệu, thông tin môi giới, khả năng thu hồi phiên và giới hạn lưu lượng trước khi cho public truy cập.
6. Link domain vào Worker web; Worker API nhận qua service binding. Không bật workers.dev/preview URL ngoài ý muốn. Để nguyên noindex cho demo. Chỉ bật đồng thời `INDEX_PUBLIC=true` và cấu hình SEO trong CMS khi toàn bộ dữ liệu/điều khoản/quyền ảnh thật đã được duyệt. Đối chiếu HTML, robots và sitemap trên domain thật.
7. Kiểm tra kích thước gzip của **cả hai** Workers so với quota của gói đang dùng trước khi upload. Nếu vượt giới hạn gói miễn phí, chưa được tự nâng gói; tối ưu bundles rồi xin phép trước mọi chi phí.

## Sao lưu / khôi phục

Từ apps/api trên máy được cấp quyền, dùng Wrangler D1 export ra file SQL còn nguyên schema + data, mã hóa bản sao chứa lead; sao lưu riêng R2 và ánh xạ object key. Ví dụ với demo local: `pnpm exec wrangler d1 export DB --local --output=backup.sql`. Để phục hồi thử, nạp vào **D1 trống tách biệt**, kiểm tra số bản ghi chính, FK, một bản tin và một lead. Không import chồng lên D1 đang dùng, không commit bản sao thật. Online dùng `--remote` chỉ sau khi chọn đúng account/database và có phê duyệt; D1 Time Travel không thay thế bản sao độc lập cho R2. Hướng dẫn: https://developers.cloudflare.com/d1/best-practices/import-export-data/ .

Cổng an toàn SEO thứ ba: `REALTY_DEMO=true` phía **API** luôn ép chặn index dù ai bật trong CMS. Đối với dự án thật đã duyệt, cần đặt `REALTY_DEMO=false` ở API nữa. Không dùng thiết lập này chỉ để cho bản demo vào kết quả tìm kiếm.
