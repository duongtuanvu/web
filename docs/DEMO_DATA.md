# Bộ dữ liệu và hình ảnh minh họa

Đây là **website trình diễn**, không phải sàn đang rao các bất động sản này. Tên dự án, đơn vị phát triển, nhân viên, khách hàng, số tiền và lịch hẹn đều là hư cấu. Quận/khu vực dùng làm bộ lọc; địa chỉ và tọa độ là mốc để trình diễn bản đồ, không xác định thửa đất hoặc quyền sở hữu. Không đi đến một điểm trên bản đồ để tìm căn nhà mẫu. Không dùng dữ liệu này định giá, quảng cáo hoặc làm tài liệu pháp lý.

## Trong bản mẫu

| Loại | Số lượng | Ghi chú |
|---|---:|---|
| Bất động sản | 72 | 65 bản ghi ở trạng thái đang đăng. 8 loại tài sản, 15 khu vực tại Hà Nội, Hồ Chí Minh và Đà Nẵng; giá bán theo căn/lô và giá thuê theo tháng. |
| Dự án / hồ sơ môi giới | 6 / 5 | Tất cả dự án có tài sản liên kết; hồ sơ môi giới là hồ sơ minh họa, độc lập với tài khoản nhân viên có thể đăng nhập. |
| Bài viết / chuyên mục | 15 / 8 | Bài viết tiếng Việt nguyên bản, mỗi bài có tình huống và ví dụ sử dụng, không sao chép nguồn ngoài. Có chuyên mục mặc định để tạo bài mới. |
| Trang CMS | 3 | Giới thiệu, Liên hệ, Quyền riêng tư. |
| CRM | 24 | 7 là yêu cầu xem nhà; thể hiện đủ 7 trạng thái. Không có dữ liệu khách hàng thật. |
| Lượt xem | Dữ liệu mô phỏng | Lượt xem và sự kiện mẫu có mốc cố định trong tháng 12/2026 để mỗi lần dựng lại cho cùng kết quả; không phải số liệu độc giả thật. |

Không có mã API, mật khẩu demo mặc định hoặc số điện thoại của người thật trong seed. Địa chỉ email mẫu sử dụng miền dự trữ `example.invalid`. Các số CRM bắt đầu bằng sáu số 0 và chỉ để thử bảng quản trị; Hotline và Zalo công khai để trống cho đến khi chủ triển khai cấu hình kênh thật. Tài khoản thử nghiệm được trình khởi tạo **local** tạo riêng, không có trong `seed.sql`.

### Khởi tạo, kiểm tra, bảo toàn dữ liệu

- Dựng bản demo bằng `pnpm setup:local` từ thư mục gốc. Chỉ áp dụng seed cho D1 local đã chạy **tất cả migration**. Đừng import seed vào doanh nghiệp thật; mỗi doanh nghiệp có dữ liệu và tài nguyên riêng.
- File SQL được lưu sẵn tại `apps/api/seed.sql`, không yêu cầu Python khi cài/chạy website. Seed chạy lại không ghi đè những bản ghi cũ đã chỉnh sửa. Để phục hồi bộ mẫu đã chỉnh sửa, khôi phục bản sao lưu hoặc tạo **một kho local mới**; sao lưu trước, không xóa kho đang hoạt động.
- Muốn tạo lại SQL từ dữ liệu gốc: `python3 apps/api/demo-src/seed.py`. Đối chiếu bản đã tạo: thêm `--check`.
- Kiểm tra độc lập bằng SQLite: `python3 apps/api/tests/demo_data_test.py`. Bao gồm số lượng, dữ liệu lặp, liên kết dự án – tin – người phụ trách, tình huống tìm kiếm, đường dẫn media, phân biệt giả lập và tắt index mặc định.
- Demo phải giữ `REALTY_DEMO` ở chế độ mẫu và `indexEnabled=false`. Khi triển khai cho doanh nghiệp thật, thay toàn bộ dữ liệu/phương tiện và rà quyền sử dụng, thông tin liên hệ, chính sách riêng tư trước khi cân nhắc bật index.

## Xuất xứ phương tiện

Toàn bộ ảnh dưới `apps/web/public/demo/` được tạo riêng trong phiên sản xuất cho dự án, bằng công cụ tạo ảnh tích hợp, **không** lấy từ trang rao nhà hoặc kho ảnh Internet. Khung hình không mô tả nhà thật hay môi giới thật. Không mua ảnh, gọi API trả phí hoặc cần khóa AI khi chạy web. Không tuyên bố độc quyền hình ảnh sinh bằng AI. Khi bàn giao dùng thật, thay phương tiện bằng ảnh mà khách hàng có quyền công bố.

| Tập tin | Nguồn / nội dung |
|---|---|
| `hero.webp` | Phối cảnh gốc: hiên nhà nhiệt đới và hồ phản chiếu lúc chạng vạng. |
| `property-01.webp` … `property-12.webp` | Phối cảnh gốc: căn hộ, nhà sân trong, sân thượng, biệt thự vườn, shophouse, đất, văn phòng, mặt bằng và đường dạo. Ảnh đại diện có thể được dùng cho nhiều tin mẫu cùng loại; không phải ảnh chụp các địa chỉ đó. |
| `project-01.webp` … `project-06.webp` | Sáu phối cảnh gốc theo sáu đề bài về kiến trúc khác nhau, không tái hiện dự án thương mại có thật. |
| `agent-01.webp` … `agent-05.webp` | Chân dung gốc của 5 nhân vật hư cấu; không phải ảnh cá nhân hay xác nhận một người hành nghề. |
| `plan-*.svg`, `site-plan-*.svg`, `floor-plan.svg` | Đồ họa vector nguyên bản, có nhãn “Sơ đồ ý tưởng”, không theo tỷ lệ; `apps/api/demo-src/plans.py` tái tạo chúng không cần truy cập mạng. |
| `vuon-bac-tour.mp4` | Phim ý tưởng 12 giây được dựng tại chỗ từ ba phối cảnh gốc; không phải video quay thực địa. Chữ ghi trực tiếp tính chất minh họa; không có nhạc bên thứ ba. |

Mã chuẩn bị ảnh, nén WebP và dựng clip khi có nguyên liệu: `apps/api/demo-src/media.py`. Bản WebP đã tối ưu nằm sẵn trong repository. Có thể dựng lại riêng clip từ các WebP bằng `python3 apps/api/demo-src/media.py --film` (thao tác sản xuất tùy chọn, cần Pillow, DejaVu Sans và FFmpeg). Không tạo ảnh panorama giả từ ảnh thường. SHA-256 của các tệp phương tiện: `apps/api/demo-src/MEDIA-SHA256.txt`.
