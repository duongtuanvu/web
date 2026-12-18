export type Role = "admin" | "manager" | "agent" | "editor";
export type Resource =
  | "properties"
  | "projects"
  | "leads"
  | "articles"
  | "pages"
  | "agents"
  | "staff"
  | "categories";
export type Section = "dashboard" | Resource | "settings";
export type RefKey = "projects" | "agents" | "properties" | "categories";
export type Entry = Record<string, unknown> & { id?: string };
export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  agentId?: string;
};
export type List = {
  items: Entry[];
  total: number;
  page: number;
  limit: number;
};
export const roleNames: Record<Role, string> = {
  admin: "Quản trị viên",
  manager: "Quản lý",
  agent: "Môi giới",
  editor: "Biên tập viên",
};
export const sections: Record<Section, string> = {
  dashboard: "Tổng quan",
  properties: "Bất động sản",
  projects: "Dự án",
  leads: "Khách hàng",
  articles: "Bài viết",
  categories: "Danh mục bài viết",
  pages: "Trang nội dung",
  agents: "Môi giới",
  staff: "Tài khoản",
  settings: "Thương hiệu",
};
export const singular: Record<Resource, string> = {
  properties: "bất động sản",
  projects: "dự án",
  leads: "khách hàng",
  articles: "bài viết",
  categories: "danh mục",
  pages: "trang nội dung",
  agents: "môi giới",
  staff: "tài khoản",
};
export const readRoles: Record<Role, Section[]> = {
  admin: Object.keys(sections) as Section[],
  manager: [
    "dashboard",
    "properties",
    "projects",
    "leads",
    "articles",
    "categories",
    "pages",
    "agents",
  ],
  agent: ["dashboard", "properties", "projects", "leads", "agents"],
  editor: [
    "dashboard",
    "properties",
    "projects",
    "articles",
    "categories",
    "pages",
    "agents",
  ],
};
export function canWrite(role: Role, res: Resource) {
  return (
    role === "admin" ||
    (role === "manager" && res !== "staff") ||
    (role === "agent" && ["properties", "leads"].includes(res)) ||
    (role === "editor" &&
      ["properties", "projects", "articles", "categories", "pages"].includes(
        res,
      ))
  );
}
export function canDelete(role: Role, res: Resource) {
  return (
    role === "admin" ||
    (role === "manager" && res !== "staff") ||
    (role === "editor" && ["articles", "categories", "pages"].includes(res))
  );
}
export const leadStates = {
  new: "Khách hàng mới",
  contacted: "Đã liên hệ",
  consulting: "Đang tư vấn",
  scheduled: "Đã hẹn xem nhà",
  negotiating: "Đang thương lượng",
  won: "Thành công",
  lost: "Không thành công",
};
export const publishStates = {
  draft: "Nháp",
  published: "Đang đăng",
  hidden: "Đã ẩn",
};
export const propertyStates = {
  ...publishStates,
  sold: "Đã bán",
  rented: "Đã cho thuê",
};
export const propertyTypes = {
  apartment: "Căn hộ",
  house: "Nhà riêng",
  villa: "Biệt thự",
  townhouse: "Nhà phố",
  shophouse: "Shophouse",
  land: "Đất nền",
  office: "Văn phòng",
  retail: "Mặt bằng",
};
export const stageLabels: Record<string, string> = {
  ...propertyStates,
  ...leadStates,
};
export async function api<T = Entry>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  let payload: BodyInit | undefined,
    headers: Record<string, string> = { Accept: "application/json" };
  if (body instanceof FormData) payload = body;
  else if (typeof body === "string" && path.endsWith(".csv")) {
    headers["Content-Type"] = "text/csv; charset=utf-8";
    payload = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const r = await fetch("/api/admin/" + path, {
    method,
    credentials: "same-origin",
    headers,
    body: payload,
    cache: "no-store",
  });
  if (!r.ok) {
    let detail = "";
    try {
      const data = await r.json();
      if (typeof data.error === "string") detail = data.error;
    } catch {
      /* proxy error */
    }
    const err = Object.assign(
      new Error(
        (detail ||
          (
            {
              401: "Phiên đăng nhập đã hết hạn.",
              403: "Tài khoản không có quyền thực hiện thao tác này.",
              404: "Không tìm thấy dữ liệu.",
              429: "Thao tác quá nhanh. Vui lòng thử lại sau.",
            } as Record<number, string>
          )[r.status] ||
          "Không hoàn tất được yêu cầu.") +
          " (" +
          r.status +
          ")",
      ),
      { status: r.status },
    );
    throw err;
  }
  return (r.status === 204 ? {} : await r.json()) as T;
}
export const str = (v: unknown) =>
  typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
export const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
export const number = (v: unknown) =>
  new Intl.NumberFormat("vi-VN").format(Number(v) || 0);
export function money(v: unknown) {
  if (v == null || v === "") return "—";
  const n = Number(v),
    f = (a: number) =>
      new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(a);
  return n >= 1e9
    ? f(n / 1e9) + " tỷ"
    : n >= 1e6
      ? f(n / 1e6) + " triệu"
      : number(n) + " đ";
}
export function date(v: unknown, time = false) {
  const s = str(v);
  if (!s) return "—";
  const d = new Date(s);
  if (!Number.isFinite(d.getTime())) return "—";
  return new Intl.DateTimeFormat(
    "vi-VN",
    time
      ? {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      : { day: "2-digit", month: "2-digit", year: "numeric" },
  ).format(d);
}
export function localDate(v: unknown) {
  if (!v) return "";
  const d = new Date(str(v));
  if (!Number.isFinite(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function initials(v: unknown) {
  return (
    str(v)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .filter((_, i, a) => i === 0 || i === a.length - 1)
      .map((x) => x[0])
      .join("")
      .toUpperCase() || "LS"
  );
}
export function normalize(v: string) {
  return v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}
export function safeImage(value: unknown) {
  const s = str(value);
  return /^\/(?!\/)/.test(s) || /^https:\/\//i.test(s) ? s : "";
}
export type Field = {
  key: string;
  label: string;
  type?:
    | "text"
    | "email"
    | "password"
    | "tel"
    | "url"
    | "number"
    | "textarea"
    | "select"
    | "bool"
    | "list"
    | "datetime"
    | "ref"
    | "image"
    | "color";
  required?: boolean;
  options?: Record<string, string>;
  ref?: RefKey;
  refValue?: "id" | "name";
  min?: number;
  max?: number;
  step?: string;
  hint?: string;
  wide?: boolean;
  onlyNew?: boolean;
};
export type Group = { title: string; fields: Field[] };
const f = (
  key: string,
  label: string,
  type: Field["type"] = "text",
  opts: Partial<Field> = {},
): Field => ({ key, label, type, ...opts });
const sel = (
  key: string,
  label: string,
  options: Record<string, string>,
  required = true,
) => f(key, label, "select", { options, required });
const area = (key: string, label: string, required = false) =>
  f(key, label, "textarea", { wide: true, required });
const rel = (key: string, label: string, ref: RefKey) =>
  f(key, label, "ref", { ref });
const fldTitle = f("title", "Tiêu đề", "text", { required: true, wide: true });
const geo = [
  f("city", "Tỉnh / thành phố", "text", { required: true }),
  f("district", "Quận / huyện", "text", { required: true }),
  f("address", "Địa chỉ", "text", { wide: true }),
  f("lat", "Vĩ độ", "number", { min: -90, max: 90, step: "any" }),
  f("lng", "Kinh độ", "number", { min: -180, max: 180, step: "any" }),
];
const stat = sel("status", "Trạng thái", publishStates);
export const groups: Record<Resource, Group[]> = {
  properties: [
    {
      title: "Thông tin tin đăng",
      fields: [
        fldTitle,
        sel("purpose", "Nhu cầu", { sale: "Bán", rent: "Cho thuê" }),
        sel("type", "Loại bất động sản", propertyTypes),
        f("price", "Giá (VNĐ)", "number", { required: true, min: 1 }),
        f("area", "Diện tích (m²)", "number", {
          required: true,
          min: 0.01,
          step: "any",
        }),
        sel("status", "Trạng thái", propertyStates),
        f("featured", "Tin nổi bật", "bool"),
      ],
    },
    {
      title: "Vị trí & phụ trách",
      fields: [
        ...geo,
        rel("projectId", "Thuộc dự án", "projects"),
        rel("agentId", "Môi giới phụ trách", "agents"),
      ],
    },
    {
      title: "Đặc điểm",
      fields: [
        f("bedrooms", "Phòng ngủ", "number", { min: 0 }),
        f("bathrooms", "Phòng vệ sinh", "number", { min: 0 }),
        f("direction", "Hướng nhà"),
        f("furniture", "Nội thất"),
        f("legal", "Pháp lý"),
        f("amenities", "Tiện ích", "list", {
          hint: "Mỗi tiện ích một dòng.",
          wide: true,
        }),
        area("description", "Mô tả chi tiết"),
      ],
    },
    {
      title: "Media & SEO",
      fields: [
        f("videoUrl", "URL video", "url"),
        f("panoramaUrl", "URL ảnh 360°", "url"),
        f("floorPlan", "Mặt bằng", "image", { wide: true }),
        f("slug", "Đường dẫn (slug)"),
        f("seoTitle", "Tiêu đề SEO"),
        area("seoDescription", "Mô tả SEO"),
      ],
    },
  ],
  projects: [
    {
      title: "Hồ sơ dự án",
      fields: [
        fldTitle,
        f("developer", "Chủ đầu tư", "text", { required: true }),
        stat,
        ...geo,
        area("description", "Tổng quan"),
        f("amenities", "Tiện ích", "list", { wide: true }),
        area("progress", "Tiến độ"),
        f("floorPlan", "Mặt bằng", "image", { wide: true }),
        f("featured", "Dự án nổi bật", "bool"),
        f("slug", "Đường dẫn (slug)"),
      ],
    },
  ],
  articles: [
    {
      title: "Biên tập bài viết",
      fields: [
        fldTitle,
        f("category", "Danh mục bài viết", "ref", {
          required: true,
          ref: "categories",
          refValue: "name",
        }),
        stat,
        f("coverImage", "Ảnh bìa", "image", { wide: true }),
        area("excerpt", "Tóm tắt"),
        area("body", "Nội dung", true),
        f("slug", "Đường dẫn (slug)"),
      ],
    },
  ],
  categories: [
    {
      title: "Danh mục bài viết",
      fields: [
        f("name", "Tên danh mục", "text", { required: true }),
        f("slug", "Đường dẫn (slug)"),
      ],
    },
  ],
  pages: [
    {
      title: "Nội dung trang",
      fields: [
        fldTitle,
        stat,
        f("slug", "Đường dẫn (slug)"),
        area("body", "Nội dung", true),
      ],
    },
  ],
  agents: [
    {
      title: "Hồ sơ môi giới",
      fields: [
        f("name", "Họ tên", "text", { required: true }),
        f("title", "Chức danh"),
        f("phone", "Số điện thoại", "tel", { required: true }),
        f("email", "Email", "email"),
        f("zalo", "Zalo"),
        f("avatar", "Ảnh đại diện", "image", { wide: true }),
        area("bio", "Giới thiệu"),
        f("slug", "Đường dẫn (slug)"),
      ],
    },
  ],
  leads: [
    {
      title: "Thông tin khách hàng",
      fields: [
        f("name", "Họ tên", "text", { required: true }),
        f("phone", "Số điện thoại", "tel", { required: true }),
        f("email", "Email", "email"),
        sel("status", "Trạng thái", leadStates),
        area("need", "Nhu cầu"),
        f("budget", "Ngân sách (VNĐ)", "number", { min: 0 }),
        f("source", "Nguồn khách hàng"),
      ],
    },
    {
      title: "Phụ trách & lịch hẹn",
      fields: [
        rel("propertyId", "Bất động sản quan tâm", "properties"),
        rel("projectId", "Dự án quan tâm", "projects"),
        rel("agentId", "Môi giới phụ trách", "agents"),
        sel("kind", "Loại yêu cầu", {
          consultation: "Tư vấn",
          viewing: "Xem nhà",
        }),
        f("viewingAt", "Lịch hẹn", "datetime"),
      ],
    },
  ],
  staff: [
    {
      title: "Quyền truy cập",
      fields: [
        f("name", "Họ tên", "text", { required: true }),
        f("email", "Email đăng nhập", "email", { required: true }),
        sel("role", "Vai trò", roleNames),
        rel("agentId", "Hồ sơ môi giới", "agents"),
        f("active", "Cho phép đăng nhập", "bool"),
        f("password", "Mật khẩu", "password", {
          hint: "Ít nhất 12 ký tự. Khi sửa, để trống nếu không thay mật khẩu.",
        }),
      ],
    },
  ],
};
export function defaults(res: Resource): Entry {
  switch (res) {
    case "properties":
      return {
        purpose: "sale",
        type: "apartment",
        status: "draft",
        images: [],
        featured: false,
      };
    case "projects":
      return { status: "draft", images: [], featured: false };
    case "articles":
    case "pages":
      return { status: "draft" };
    case "leads":
      return { status: "new", kind: "consultation", source: "Nhập tay" };
    case "staff":
      return { role: "agent", active: true };
    default:
      return {};
  }
}
export function sectionFrom(path: string): Section | null {
  const clean = path.replace(/^\/admin\/?/, "").replace(/\/$/, "");
  return !clean || clean === "login"
    ? "dashboard"
    : Object.hasOwn(sections, clean)
      ? (clean as Section)
      : null;
}
