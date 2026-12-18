# Kiến trúc

- **Web:** Next.js App Router/React/TypeScript, Tailwind và primitive button tương thích shadcn/ui. Các trang công khai render ở server; thành phần tương tác (bản đồ, biểu mẫu, CRM, so sánh…) hydrate phía trình duyệt. Ảnh minh họa nằm trong cùng gói, không gọi dịch vụ tạo ảnh khi xem.
- **Ranh giới API:** browser → Next cùng origin `/api/*` → Hono Worker → D1/R2. SSR gọi API qua `apiFetch`. Ở local, Worker ở loopback; ở Cloudflare, Worker web gọi Worker API qua **service binding**. Không đưa D1/R2, secret JWT hoặc dữ liệu CRM vào bundle client. API không tin quyền do UI khai báo.
- **Dữ liệu:** đối tượng kinh doanh và trạng thái CRM lưu tại D1; R2 lưu nội dung media đã kiểm tra; favorite/so sánh/lịch sử là dữ liệu client không đòi đăng ký. Tách biệt hồ sơ môi giới công khai và người dùng có quyền đăng nhập.
- **Tìm kiếm:** package TypeScript độc lập `packages/search` phân tích câu tiếng Việt tại chỗ → điều kiện có cấu trúc → API tìm D1. Không có AI runtime, inference, API key hay phí theo truy vấn.
- **Định vị:** UI MapLibre đọc tọa độ tin được phép công khai; không coi vị trí minh họa là vị trí nhà thật. Khi thay basemap cho khách, cấu hình nguồn dữ liệu được phép, attribution và ngân sách lưu lượng.
- **Một khách / một triển khai:** không chia sẻ CSDL/Media giữa doanh nghiệp. Cấu hình hiển thị trong CMS tách khỏi biến môi trường và secret do người vận hành quản lý. Không provision cloud khi chạy local.
- **SEO:** SSR, URL slug và metadata. Mặc định chặn index; cả cấu hình triển khai lẫn cài đặt CMS phải cho phép mới xuất sitemap công khai. Trang quản trị không index.
- **Tương thích Workers:** OpenNext giữ nguyên Next.js App Router; RSC/SSR/Route Handlers được Cloudflare hỗ trợ. Cloudflare hiện đề xuất vinext cho dự án mới; ở đây không thay framework của brief. Xem quy trình xác nhận thực tế trong TEST_REPORT.md.
