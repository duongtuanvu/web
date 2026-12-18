"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Globe2, Plus, Save, Trash2 } from "lucide-react";
import { api, str, type Entry, type Field } from "../../lib/admin";
import { Failure, Spinner } from "./console";
import { Control } from "./editor";
type Tab = "identity" | "contact" | "navigation" | "visibility";
const tabs: { key: Tab; title: string }[] = [
  { key: "identity", title: "Nhận diện" },
  { key: "contact", title: "Liên hệ" },
  { key: "navigation", title: "Menu & nội dung" },
  { key: "visibility", title: "Module & SEO" },
];
const modules: Record<string, string> = {
  properties: "Bất động sản",
  projects: "Dự án",
  articles: "Bài viết",
  agents: "Môi giới",
  contact: "Liên hệ",
  map: "Bản đồ",
  comparison: "So sánh",
  loan: "Ước tính khoản vay",
  smartSearch: "Tìm nhà thông minh",
  homeFeatured: "Trang chủ: tin nổi bật",
  homeProjects: "Trang chủ: dự án",
  homeAgents: "Trang chủ: môi giới",
  homeArticles: "Trang chủ: bài viết",
  homeLatest: "Trang chủ: tin mới",
  homeLocations: "Trang chủ: khu vực",
  homePartners: "Trang chủ: đối tác",
  homeConsultation: "Trang chủ: tư vấn",
};
const themes = [
  {
    id: "luxury",
    title: "Luxury",
    description: "Thanh lịch, nổi bật thương hiệu.",
    colors: ["#173c38", "#c7ad74", "#f6f2e9"],
  },
  {
    id: "marketplace",
    title: "Marketplace",
    description: "Tập trung tìm kiếm và kho tin.",
    colors: ["#27435d", "#468eb5", "#eaf4f8"],
  },
  {
    id: "project",
    title: "Project",
    description: "Giới thiệu dự án và câu chuyện.",
    colors: ["#573732", "#b36a48", "#f5ebe0"],
  },
];
function obj(v: unknown) {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}
function rows(v: unknown): Record<string, string>[] {
  return Array.isArray(v)
    ? v
        .filter((i) => i && typeof i === "object")
        .map((i) =>
          Object.fromEntries(Object.entries(i).map(([k, x]) => [k, str(x)])),
        )
    : [];
}
const lists = [
  {
    key: "menu",
    title: "Menu chính",
    fields: [
      ["label", "Nhãn"],
      ["href", "Đường dẫn"],
    ],
  },
  {
    key: "partners",
    title: "Đối tác",
    fields: [
      ["name", "Tên đối tác"],
      ["url", "Website"],
    ],
  },
  {
    key: "banners",
    title: "Banner",
    fields: [
      ["title", "Tiêu đề"],
      ["image", "URL ảnh"],
      ["href", "Đường dẫn"],
    ],
  },
];
export default function Settings({ notify }: { notify: (s: string) => void }) {
  const [v, setV] = useState<Entry | null>(null),
    [tab, setTab] = useState<Tab>("identity"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false);
  const load = useCallback(async () => {
    setError("");
    try {
      setV(await api("settings"));
      setDirty(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  function patch(k: string, x: unknown) {
    setV((old) => ({ ...old, [k]: x }));
    setDirty(true);
  }
  const render = (fields: Field[]) => (
    <div className="ra-formgrid">
      {fields.map((f) => (
        <Control
          key={f.key}
          field={f}
          value={v?.[f.key]}
          onChange={(x) => patch(f.key, x)}
        />
      ))}
    </div>
  );
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!v || busy) return;
    setError("");
    setBusy(true);
    try {
      if (!str(v.brandName).trim())
        throw Error("Điền tên thương hiệu trong mục Nhận diện.");
      for (const { key, fields } of lists) {
        for (const item of rows(v[key])) {
          if (!str(item[fields[0][0]]).trim())
            throw Error("Thiếu nhãn ở mục Menu & nội dung.");
        }
      }
      const result = await api(
        "settings",
        "PATCH",
        Object.fromEntries(Object.entries(v).filter(([k]) => k !== "demoMode")),
      );
      setV(result);
      setDirty(false);
      notify("Đã lưu cấu hình thương hiệu.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="ra-pagehead">
        <div>
          <p className="ra-eyebrow">HỆ THỐNG</p>
          <h1>Thương hiệu</h1>
          <p>Điều chỉnh nhận diện và nội dung hiển thị trên website.</p>
        </div>
      </div>
      {!v ? (
        error ? (
          <Failure message={error} retry={() => void load()} />
        ) : (
          <Spinner />
        )
      ) : (
        <form onSubmit={save} className="ra-panel">
          <div className="ra-settingtabs" aria-label="Cấu hình">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={t.key === tab}
                onClick={() => setTab(t.key)}
              >
                {t.title}
              </button>
            ))}
          </div>
          <div className="ra-settingsbody">
            {tab === "identity" && (
              <>
                <h2>Nhận diện thương hiệu</h2>
                {render([
                  {
                    key: "brandName",
                    label: "Tên thương hiệu",
                    required: true,
                  },
                  { key: "primaryColor", label: "Màu chủ đạo", type: "color" },
                  { key: "logo", label: "Logo", type: "image", wide: true },
                  {
                    key: "favicon",
                    label: "Favicon",
                    type: "image",
                    wide: true,
                  },
                  { key: "font", label: "Font chữ" },
                  {
                    key: "banner",
                    label: "Ảnh banner chính",
                    type: "image",
                    wide: true,
                  },
                ])}
                <h3>Bố cục website</h3>
                <div className="ra-themes">
                  {themes.map((t) => (
                    <label
                      className={v.theme === t.id ? "selected" : ""}
                      key={t.id}
                    >
                      <div className="ra-swatches">
                        {t.colors.map((c) => (
                          <i key={c} style={{ background: c }} />
                        ))}
                      </div>
                      <div>
                        <input
                          type="radio"
                          name="realty-theme"
                          value={t.id}
                          checked={v.theme === t.id}
                          onChange={() => patch("theme", t.id)}
                        />
                        <b>{t.title}</b>
                      </div>
                      <small>{t.description}</small>
                    </label>
                  ))}
                </div>
              </>
            )}
            {tab === "contact" && (
              <>
                <h2>Thông tin doanh nghiệp</h2>
                {render([
                  { key: "hotline", label: "Hotline", type: "tel" },
                  { key: "zalo", label: "Zalo" },
                  { key: "email", label: "Email", type: "email" },
                  { key: "facebook", label: "Facebook" },
                  { key: "address", label: "Địa chỉ", wide: true },
                  {
                    key: "about",
                    label: "Giới thiệu",
                    type: "textarea",
                    wide: true,
                  },
                  {
                    key: "footer",
                    label: "Nội dung chân trang",
                    type: "textarea",
                    wide: true,
                  },
                ])}
              </>
            )}
            {tab === "navigation" &&
              lists.map((l) => {
                const items = rows(v[l.key]);
                function change(i: number, key: string, x: string) {
                  patch(
                    l.key,
                    items.map((r, n) => (n === i ? { ...r, [key]: x } : r)),
                  );
                }
                function move(i: number, d: number) {
                  const copy = items.slice();
                  [copy[i], copy[i + d]] = [copy[i + d], copy[i]];
                  patch(l.key, copy);
                }
                return (
                  <section className="ra-formgroup" key={l.key}>
                    <div className="ra-panelhead">
                      <h2>{l.title}</h2>
                      <button
                        type="button"
                        className="ra-btn sm"
                        onClick={() => patch(l.key, [...items, {}])}
                      >
                        <Plus size={15} />
                        Thêm
                      </button>
                    </div>
                    {items.length === 0 ? (
                      <p className="ra-muted">Chưa có mục nào.</p>
                    ) : (
                      items.map((it, i) => (
                        <div className="ra-repeat" key={i}>
                          {l.fields.map(([k, label]) => (
                            <label className="ra-field" key={k}>
                              {label}
                              <input
                                value={it[k] || ""}
                                required={
                                  k === l.fields[0][0] ||
                                  k === "image" ||
                                  (l.key === "menu" && k === "href")
                                }
                                onChange={(e) => change(i, k, e.target.value)}
                              />
                            </label>
                          ))}
                          <div className="ra-rowtools">
                            <button
                              className="ra-icon"
                              aria-label={"Đưa mục " + (i + 1) + " lên"}
                              type="button"
                              disabled={!i}
                              onClick={() => move(i, -1)}
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              className="ra-icon"
                              type="button"
                              aria-label={"Đưa mục " + (i + 1) + " xuống"}
                              disabled={i === items.length - 1}
                              onClick={() => move(i, 1)}
                            >
                              <ArrowDown size={15} />
                            </button>
                            <button
                              type="button"
                              className="ra-icon danger"
                              aria-label={"Xóa mục " + (i + 1)}
                              onClick={() =>
                                patch(
                                  l.key,
                                  items.filter((_, n) => i !== n),
                                )
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </section>
                );
              })}
            {tab === "visibility" && (
              <>
                <h2>Tính năng trên website</h2>
                <div className="ra-switchgrid">
                  {Object.entries({
                    ...modules,
                    ...Object.fromEntries(
                      Object.keys(obj(v.modules))
                        .filter((k) => !modules[k])
                        .map((k) => [k, k]),
                    ),
                  }).map(([k, label]) => (
                    <Control
                      key={k}
                      field={{ key: k, label, type: "bool" }}
                      value={obj(v.modules)[k] !== false}
                      onChange={(x) =>
                        patch("modules", { ...obj(v.modules), [k]: x })
                      }
                    />
                  ))}
                </div>
                <h3>Nội dung tìm kiếm</h3>
                {render([
                  { key: "seoTitle", label: "Tiêu đề mặc định", wide: true },
                  {
                    key: "seoDescription",
                    label: "Mô tả mặc định",
                    type: "textarea",
                    wide: true,
                  },
                ])}
                <Control
                  field={{
                    key: "indexEnabled",
                    label: "Cho phép công cụ tìm kiếm lập chỉ mục",
                    type: "bool",
                  }}
                  value={v.indexEnabled}
                  locked={v.demoMode === true}
                  onChange={(x) => patch("indexEnabled", x)}
                />
                <p className="ra-demo-text">
                  <Globe2 size={16} />
                  {v.demoMode === true
                    ? "Đã khóa lập chỉ mục vì website đang chạy ở chế độ demo."
                    : "Chỉ bật lập chỉ mục cho dữ liệu thật đã được duyệt."}
                </p>
              </>
            )}
            {error && <Failure message={error} />}
          </div>
          <div className="ra-dialog-actions">
            <small>{dirty ? "Có thay đổi chưa lưu." : "Đã lưu."}</small>
            <button className="ra-btn primary" disabled={!dirty || busy}>
              <Save size={16} />
              {busy ? "Đang lưu…" : "Lưu cấu hình"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
