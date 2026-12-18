# D1, ORM và dữ liệu mẫu

Schema chuẩn nằm ở `apps/api/migrations/`; `apps/api/seed.sql` là dữ liệu minh họa và có thể sinh lại từ nguồn trong repository. Giá lưu số nguyên VND, giá thuê theo tháng; diện tích m²; tọa độ theo kinh/vĩ độ. Không chuyển qua ngoại tệ ở client. Các số và liên hệ đều mô phỏng.

| Bảng | Mục đích |
|---|---|
| properties, projects, articles, pages, agents | ID/slug ổn định, tài liệu JSON có schema nghiệp vụ, chữ chuẩn hóa để tìm, thời điểm tạo/sửa |
| leads | Yêu cầu tư vấn/lịch xem; người phụ trách, trạng thái và ghi chú không nằm ở API công khai |
| staff, sessions | Vai trò, hash mật khẩu, trạng thái hoạt động và phiên có thể thu hồi |
| settings | Cấu hình thương hiệu và module của từng deployment |
| media | Định danh, loại và kích thước object; byte lưu ở R2 |
| redirects | Giữ liên kết khi đổi slug |
| visits | Số lượt theo ngày/tin |
| rate_limits | Cửa sổ đếm đăng nhập/biểu mẫu |

Các trường hay lọc (giá, diện tích, loại nhu cầu, quận/thành, project/agent, trạng thái) có index theo biểu thức SQLite; slug duy nhất trên từng loại. Không xây SaaS multi-tenant bằng cách chỉ ẩn tenant trên giao diện. API kiểm tra schema, quyền và phạm vi bản ghi ở server trước khi ghi; các cột JSON nghiệp vụ phải được ghi qua chính API. Phần sinh seed cũng cần giữ ID liên kết thống nhất.

Bản local dùng D1/R2 mô phỏng trong `.wrangler/state` nằm ngoài git. Khởi tạo bằng `pnpm setup:local`; backup/restore trong DEPLOYMENT.md. Kiểm chứng số lượng bằng API đã chạy, đừng suy từ số hàng có trong file SQL vì còn bản nháp và dữ liệu ẩn.

Migration 0002 thêm danh mục bài viết (`categories`). Đổi tên qua CMS cập nhật các bài liên quan; muốn xóa phải chuyển các bài sang danh mục khác. Seed và cách reset có kiểm soát: [DEMO_DATA](docs/DEMO_DATA.md).
