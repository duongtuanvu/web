# @realty/search — Tìm nhà thông minh

Thư viện TypeScript chạy trong trình duyệt hoặc Worker, không gọi mạng, không cần tài khoản/API key, không dùng mô hình AI. Kết quả phân tích là **điều kiện tìm kiếm**, không phải danh sách tin hay lời khẳng định có nhà phù hợp. API truy vấn các tin được phép hiển thị công khai trên D1.

```ts
import {parseQuery,toSearchParams,removeChip,buildChips,loanEstimate} from '@realty/search';
const {filters,chips,remainder}=parseQuery('Thuê căn hộ dưới 15 triệu/tháng có gara');
// filters: {purpose:'rent',type:'apartment',maxPrice:15000000,
//           maxPriceExclusive:true,amenities:['Gara']}
const listURL='/api/properties?'+toSearchParams(filters);
const edited=removeChip(filters,chips[0]); // immutable
const remaining=buildChips(edited);
loanEstimate({principal:1_000_000_000,annualRate:8.5,years:20});
```

- Cách hiểu: không phân biệt hoa/thường, có/không dấu. Giá theo VND; diện tích m²; giá thuê theo tháng. Khoảng “từ ... đến ...” gồm hai đầu, “dưới/trên” không gồm mốc, “tối đa/tối thiểu” gồm mốc. Nếu chỉ ghi **3 tỷ** thì đây là mức giá đúng 3 tỷ; app không tự thêm khoảng dung sai hoặc mặc định chọn “mua”. API dùng số phòng tối thiểu như ghi trên chip.
- Loại nhà: căn hộ, nhà riêng, biệt thự, nhà phố, shophouse, đất nền, văn phòng, mặt bằng. Nhận các cách viết như 3ty, 3.5 tỷ, 3500 triệu, 3 tỷ 500 triệu, 80m2, 80 m², 3PN, 2WC. Hướng nhà phải có từ “hướng” để tránh nhầm tên quận. Nội thất và tiện ích dùng cùng giá trị tiếng Việt với dữ liệu mẫu.
- Danh mục địa danh mặc định là ba thành phố và 15 quận/khu vực của bộ demo. Đổi theo dữ liệu của doanh nghiệp: `parseQuery(text,{cities:[['Tên hiển thị','từ khóa|tên viết tắt']], districts:[...]})`. Không suy ra thành phố từ tên quận. Tiện ích mới có thể thêm vào `src/lexicon.ts`.
- Từ khóa chưa nhận diện giữ nguyên dấu/cách viết trong `remainder`, đồng thời đặt vào `filters.q` để dùng với bộ lọc D1. Các yêu cầu không thể diễn đạt bằng bộ lọc AND, như “căn hộ hoặc biệt thự”, giá trên m², giá theo ngày hoặc hai giới hạn mâu thuẫn, giữ nguyên làm từ khóa để người dùng sửa. Không tự bỏ điều kiện hoặc hiển thị tin giả.
- `toSearchParams` mã hóa Unicode đúng cách, danh sách tiện ích phân tách bằng dấu phẩy. API phải áp dụng AND giữa từng tiện ích; dùng tham số SQL thay vì chèn chuỗi vào câu SQL. Khi sửa tay biên giá/diện tích về dạng bao gồm mốc, bỏ cả cờ Exclusive đi kèm.
- Tính khoản vay: trả góp số tiền đều hằng tháng trên dư nợ giảm dần, lãi suất danh nghĩa cố định (`8.5` = 8,5%/năm). Khoản vay đầu vào đã trừ tiền tự có. Kết quả làm tròn đến đồng; tổng tính trước làm tròn tiền từng tháng. Không bao gồm phí, bảo hiểm, lãi suất thả nổi hoặc điều khoản cụ thể của ngân hàng; chỉ dùng để minh họa.

**Kiểm thử:** từ thư mục gốc chạy `pnpm --filter @realty/search test`; hoặc trong thư mục package chạy `node --test tests/*.test.mjs` bằng Node ≥22.18. Không cần dịch vụ ngoài. Test bao gồm sáu câu trong brief, từ đồng nghĩa, tiền/diện tích, phòng, địa danh, tiện ích, ngoại lệ, chip, URL và ước tính khoản vay.
