# Dùng bản demo

**Tìm nhà.** Mở trang chủ → chọn mua/thuê hoặc gõ ở “Tìm nhà thông minh”: ví dụ “căn hộ 2PN dưới 4 tỷ tại Hà Nội”. Xem các điều kiện hệ thống nhận ra, bỏ điều kiện nếu muốn mở rộng. Kết quả mình xem là dữ liệu minh họa, không phải tin rao thật. Có thể chọn xem dạng bản đồ để đối chiếu vị trí với mức giá.

**Lưu và so sánh.** Mở một tin → lưu yêu thích hoặc thêm vào so sánh (tối đa 4); danh sách chỉ lưu trên trình duyệt đang dùng. Mục đã xem giúp quay lại một tin không cần đăng nhập. Công cụ khoản vay là ước tính dựa trên đầu vào, không phải cam kết cấp tín dụng.

**Đặt lịch.** Trên tin/dự án chọn tư vấn hoặc đặt lịch, điền thông tin *giả lập* khi demo. Lịch xem phải có ngày/giờ; khi có thông báo thành công yêu cầu đã vào CRM. Demo không tự gọi điện, gửi email hoặc liên hệ Zalo với khách.

**Làm việc trong Admin.** Vào `/admin`, đăng nhập bằng tài khoản local. Môi giới chỉ thấy phần được phân công; biên tập viên chịu trách nhiệm nội dung. Vào danh sách → tạo bản nháp → sửa tiêu đề, giá, mô tả, vị trí, ảnh và trạng thái → lưu → kiểm tra từ một tab công khai. Thử nhân bản trước khi sửa tin mẫu. Đọc kỹ dòng báo lỗi ở trường không hợp lệ.

**Theo dõi khách.** Mở CRM → chọn khách vừa gửi từ website → thêm ghi chú/lịch hẹn → chuyển trạng thái. Chuyển giữa bảng và Kanban để kiểm tra; tải lại trang để thấy dữ liệu đã lưu.

**Đổi thương hiệu.** Với tài khoản quản trị, vào phần cấu hình → chỉnh tên/nhận diện, chọn Luxury, Marketplace hoặc Project → lưu. Trên bản demo có thể xem thử theme riêng mà không đổi cấu hình cho người khác. Không điền token hoặc thông tin tài khoản cloud vào các ô cấu hình website.

**Dọn dữ liệu demo.** Đăng xuất sau khi demo. Nếu bán lại cho khách, khởi tạo deployment và DB mới, bỏ dữ liệu giả, đổi mật khẩu/secret; không bàn giao file .dev.vars hay đăng nhập chung từ máy demo.

Khôi phục bài demo sau khi khách dùng thử: dừng server, chạy `pnpm demo:reset` để xem hướng dẫn rồi `pnpm demo:reset --apply-local`. Luồng này chỉ chấp nhận demo cục bộ, giữ nguyên kho cũ trong thư mục backup bị git bỏ qua, không chạy trên cloud. Không gửi file backup chứa dữ liệu nhập thử cho người khác.
