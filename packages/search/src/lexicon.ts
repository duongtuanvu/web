/** Stable database values, not inferred property attributes. */
export const TYPE_LABELS = {
  apartment:'Căn hộ', house:'Nhà riêng', villa:'Biệt thự', townhouse:'Nhà phố',
  shophouse:'Shophouse', land:'Đất nền', office:'Văn phòng', retail:'Mặt bằng kinh doanh'
} as const;
export type PropertyType = keyof typeof TYPE_LABELS;
type Entries<T extends string = string> = ReadonlyArray<readonly [T, string]>;
export const TYPES: Entries<PropertyType> = [
  ['apartment','căn hộ chung cư|chung cư|căn hộ|cc|apartment|studio'], ['house','nhà riêng|nhà ở riêng lẻ|nhà đất thổ cư'],
  ['villa','biệt thự|villa'], ['townhouse','nhà liền kề|nhà phố|liền kề|townhouse'], ['shophouse','nhà phố thương mại|shophouse|shop house'],
  ['land','đất nền|đất thổ cư|lô đất|đất'], ['office','văn phòng|office'], ['retail','mặt bằng kinh doanh|mặt bằng|cửa hàng kinh doanh']
];
export const PURPOSES: Entries<'sale'|'rent'> = [['sale','cần mua|mua bán|bán|mua'],['rent','cho thuê|cần thuê|thuê']];
export const AMENITIES: Entries = [
  ['Sân vườn','sân vườn|vườn riêng|vườn cây'], ['Gara','gara ô tô|ga ra ô tô|gara|ga ra|garage'],
  ['Ban công','ban công|balcony'], ['Gần trường học','gần trường học|gần trường|cạnh trường học|cạnh trường'],
  ['Hồ bơi','hồ bơi|bể bơi|hồ bơi chung'], ['Thang máy','thang máy'], ['Bãi đỗ xe','bãi đỗ xe|bãi để xe|bãi giữ xe|chỗ đỗ xe|hầm để xe'],
  ['Gần công viên','gần công viên|cạnh công viên'], ['An ninh','an ninh 24/7|bảo vệ 24/7|an ninh|bảo vệ'],
  ['Phòng gym','phòng gym|gym|phòng thể hình'], ['Sân thượng','sân thượng'], ['Gần metro','gần metro|gần ga metro|gần tàu điện'],
  ['Gần chợ','gần chợ|cạnh chợ'], ['Gần bệnh viện','gần bệnh viện|cạnh bệnh viện']
];
export const FURNITURE: Entries = [
  ['Không nội thất','không nội thất|không có nội thất|bàn giao thô|nhà trống'],
  ['Đầy đủ','đầy đủ nội thất|nội thất đầy đủ|full nội thất|đủ nội thất|full furniture'],
  ['Cơ bản','nội thất cơ bản|nội thất tối thiểu|cơ bản nội thất']
];
export const DIRECTIONS: Entries = ['Đông Nam','Đông Bắc','Tây Nam','Tây Bắc','Đông','Tây','Nam','Bắc'].map(x=>[x,'hướng '+x+'|hướng nhà '+x] as const);
export interface Geography { cities?: Entries; districts?: Entries }
/** Demo vocabulary. Additional tenant locations can be supplied via parseQuery(text, geography).
 * A district name never implicitly adds/guesses a parent city. */
export const CITIES: Entries = [
 ['Hà Nội','Hà Nội|HN|thủ đô'], ['Hồ Chí Minh','thành phố Hồ Chí Minh|TP Hồ Chí Minh|TP. Hồ Chí Minh|Hồ Chí Minh|TP HCM|TP.HCM|TPHCM|HCM|Sài Gòn'],
 ['Đà Nẵng','Đà Nẵng']
];
const districtNames = ['Long Biên','Tây Hồ','Cầu Giấy','Nam Từ Liêm','Hoàng Mai','Hà Đông','Thủ Đức','Bình Thạnh','Tân Bình','Gò Vấp','Hải Châu','Ngũ Hành Sơn','Sơn Trà'];
export const DISTRICTS: Entries = [
 ...districtNames.map(x=>[x,[x,'quận '+x,'huyện '+x,'TP '+x,'thành phố '+x].join('|')] as const),
 ...[3,7].map(i=>['Quận '+i,['quận ','q','q.','q '].map(p=>p+i).join('|')] as const)
];
