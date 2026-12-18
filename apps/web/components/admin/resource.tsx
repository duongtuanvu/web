"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Copy,
  Eye,
  FileText,
  House,
  LayoutList,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  api,
  canDelete,
  canWrite,
  date,
  initials,
  leadStates,
  money,
  number,
  propertyTypes,
  roleNames,
  safeImage,
  sections,
  singular,
  stageLabels,
  str,
  type Entry,
  type List,
  type Resource,
  type User,
} from "../../lib/admin";
import { Failure, Spinner } from "./console";
import Editor, { Dialog } from "./editor";
const desc: Record<Resource, string> = {
  properties: "Quản lý kho tin bán và cho thuê.",
  projects: "Thông tin dự án, tiến độ và bất động sản liên quan.",
  leads: "Theo dõi nhu cầu, lịch hẹn và lịch sử chăm sóc.",
  categories: "Nhóm các bài viết theo chuyên đề.",
  articles: "Biên tập tin tức và nội dung chuyên đề.",
  pages: "Quản lý các trang giới thiệu và chính sách.",
  agents: "Danh bạ môi giới hiển thị trên website.",
  staff: "Tài khoản nội bộ và phạm vi truy cập.",
};
const fieldTitle = (r: Entry) => str(r.name) || str(r.title) || "Chưa đặt tên";
function Badge({ value }: { value: unknown }) {
  const v = str(value);
  return (
    <span className={"ra-badge state-" + v}>{stageLabels[v] || v || "—"}</span>
  );
}
function ItemTitle({
  r,
  res,
  open,
}: {
  r: Entry;
  res: Resource;
  open: () => void;
}) {
  const src = safeImage(r.coverImage ?? r.avatar),
    name =
      res === "agents" ||
      res === "staff" ||
      res === "leads" ||
      res === "categories"
        ? str(r.name)
        : fieldTitle(r);
  return (
    <button className="ra-itemtitle" onClick={open}>
      <span
        className={
          "ra-itemimg " +
          (res === "leads" || res === "agents" || res === "staff"
            ? "person"
            : "")
        }
      >
        {src ? (
          <img src={src} alt="" loading="lazy" />
        ) : ["leads", "agents", "staff"].includes(res) ? (
          initials(name)
        ) : res === "properties" ? (
          <House size={16} />
        ) : res === "projects" ? (
          <Building2 size={16} />
        ) : (
          <FileText size={16} />
        )}
      </span>
      <span>
        <b>{name || "Chưa đặt tên"}</b>
        <small>
          {res === "properties"
            ? [
                propertyTypes[str(r.type) as keyof typeof propertyTypes],
                str(r.district),
                str(r.city),
              ]
                .filter(Boolean)
                .join(" · ")
            : res === "projects"
              ? [str(r.developer), str(r.city)].filter(Boolean).join(" · ")
              : res === "articles"
                ? str(r.category)
                : res === "agents"
                  ? str(r.title)
                  : res === "pages"
                    ? "/" + str(r.slug)
                    : str(r.email) || str(r.phone)}
        </small>
      </span>
    </button>
  );
}
export default function ResourceView({
  resource,
  user,
  notify,
}: {
  resource: Resource;
  user: User;
  notify: (s: string) => void;
}) {
  const [q, setQ] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [mode, setMode] = useState<"table" | "board">("table"),
    [rows, setRows] = useState<Entry[]>([]),
    [total, setTotal] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [networkBusy, setNetworkBusy] = useState(false),
    [version, setVersion] = useState(0),
    [editing, setEditing] = useState<Entry | null | undefined>(undefined),
    [deleting, setDeleting] = useState<Entry | null>(null),
    [actionError, setActionError] = useState(""),
    [upload, setUpload] = useState<File | null>(null);
  const inputFile = useRef<HTMLInputElement>(null),
    drag = useRef(""),
    limit = 12,
    refresh = () => setVersion((n) => n + 1),
    write = canWrite(user.role, resource),
    remove = canDelete(user.role, resource),
    csv = resource === "properties" && ["admin", "manager"].includes(user.role);
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q.trim());
      setPage(1);
    }, 220);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    async function get() {
      const per = mode === "board" ? 100 : limit;
      let p = mode === "board" ? 1 : page;
      const result = await api<List>(
        resource +
          "?" +
          new URLSearchParams({
            page: String(p),
            limit: String(per),
            q: query,
          }),
      );
      if (!active) return;
      let list = result.items;
      if (mode === "board") {
        while (active && list.length < result.total && p < 100) {
          const next = await api<List>(
            resource +
              "?" +
              new URLSearchParams({
                page: String(++p),
                limit: String(per),
                q: query,
              }),
          );
          if (!next.items.length) break;
          list = list.concat(next.items);
        }
      }
      if (!active) return;
      if (
        mode === "table" &&
        page > 1 &&
        !result.items.length &&
        result.total > 0
      ) {
        setPage(Math.ceil(result.total / per));
        return;
      }
      setRows(list);
      setTotal(result.total);
    }
    get()
      .catch((e) => {
        if (active) setError((e as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [resource, mode, page, query, version]);
  const edit = useCallback(
    async (id: string) => {
      setActionError("");
      try {
        const row = await api(resource + "/" + encodeURIComponent(id));
        setEditing(row);
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [resource],
  );
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edit");
    if (id) void edit(id);
  }, [edit]);
  function close() {
    setEditing(undefined);
    if (new URLSearchParams(window.location.search).has("edit"))
      window.history.replaceState(null, "", window.location.pathname);
  }
  async function act(f: () => Promise<void>, message: string) {
    if (networkBusy) return;
    setNetworkBusy(true);
    setActionError("");
    try {
      await f();
      notify(message);
      refresh();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setNetworkBusy(false);
    }
  }
  const stage = async (id: string, status: string) => {
    if (!write || !id) return;
    await act(async () => {
      await api("leads/" + encodeURIComponent(id), "PATCH", { status });
    }, "Đã cập nhật trạng thái.");
  };
  const cols: Record<Resource, string[]> = {
    properties: ["Tin đăng", "Giá", "Trạng thái"],
    projects: ["Dự án", "Địa bàn", "Trạng thái"],
    leads: ["Khách hàng", "Điện thoại", "Trạng thái", "Lịch hẹn"],
    categories: ["Danh mục", "Đường dẫn", "Cập nhật"],
    articles: ["Bài viết", "Cập nhật", "Trạng thái"],
    pages: ["Trang", "Cập nhật", "Trạng thái"],
    agents: ["Môi giới", "Điện thoại", "Email"],
    staff: ["Tài khoản", "Vai trò", "Trạng thái"],
  };
  const duplicate = async (r: Entry) => {
    await act(async () => {
      await api(
        "properties/" + encodeURIComponent(r.id!) + "/duplicate",
        "POST",
      );
    }, "Đã nhân bản tin đăng.");
  };
  async function exportCsv() {
    setActionError("");
    try {
      const r = await fetch("/api/admin/properties/export.csv", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!r.ok) throw Error("Không xuất được CSV (" + r.status + ").");
      const blob = await r.blob(),
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "bat-dong-san.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      notify("Đã xuất danh sách CSV.");
    } catch (e) {
      setActionError((e as Error).message);
    }
  }
  return (
    <>
      <div className="ra-pagehead">
        <div>
          <p className="ra-eyebrow">
            {["articles", "categories", "pages"].includes(resource)
              ? "NỘI DUNG"
              : resource === "staff"
                ? "HỆ THỐNG"
                : "ĐIỀU HÀNH"}
          </p>
          <h1>{sections[resource]}</h1>
          <p>{desc[resource]}</p>
        </div>
        {write && (
          <button className="ra-btn primary" onClick={() => setEditing(null)}>
            <Plus size={17} />
            Thêm {singular[resource]}
          </button>
        )}
      </div>
      <section className="ra-panel ra-listpanel">
        <div className="ra-listhead">
          <label className="ra-search">
            <Search size={17} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label={"Tìm " + singular[resource]}
              placeholder={"Tìm " + singular[resource] + "…"}
            />
            {q && (
              <button onClick={() => setQ("")} aria-label="Xóa tìm kiếm">
                <X size={14} />
              </button>
            )}
          </label>
          <div className="ra-inline">
            {resource === "leads" && (
              <div className="ra-segment">
                <button
                  aria-pressed={mode === "table"}
                  onClick={() => setMode("table")}
                >
                  <LayoutList size={15} />
                  Bảng
                </button>
                <button
                  aria-pressed={mode === "board"}
                  onClick={() => setMode("board")}
                >
                  <Columns3 size={15} />
                  Kanban
                </button>
              </div>
            )}
            {csv && (
              <>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  ref={inputFile}
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) setUpload(f);
                  }}
                />
                <button
                  className="ra-btn sm"
                  onClick={() => inputFile.current?.click()}
                >
                  <ArrowUpFromLine size={15} />
                  Nhập CSV
                </button>
                <button className="ra-btn sm" onClick={() => void exportCsv()}>
                  <ArrowDownToLine size={15} />
                  Xuất CSV
                </button>
              </>
            )}
          </div>
        </div>
        {actionError && !deleting && !upload && (
          <Failure message={actionError} />
        )}
        {error ? (
          <Failure message={error} retry={refresh} />
        ) : loading ? (
          <Spinner />
        ) : mode === "board" && resource === "leads" ? (
          <div
            className="ra-kanban"
            tabIndex={0}
            aria-label="Bảng trạng thái khách hàng"
          >
            {Object.entries(leadStates).map(([status, label]) => {
              const group = rows.filter((r) => r.status === status);
              return (
                <section
                  className="ra-lane"
                  key={status}
                  onDragOver={(e) => {
                    if (write) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = drag.current;
                    drag.current = "";
                    if (id) void stage(id, status);
                  }}
                >
                  <h3>
                    <Badge value={status} />
                    <span>{group.length}</span>
                  </h3>
                  {group.length ? (
                    group.map((r) => (
                      <article
                        className="ra-leadcard"
                        key={r.id}
                        draggable={write}
                        onDragStart={() => {
                          drag.current = r.id!;
                        }}
                        onDragEnd={() => {
                          drag.current = "";
                        }}
                      >
                        <button onClick={() => void edit(r.id!)}>
                          {str(r.name)}
                        </button>
                        <p>{str(r.phone)}</p>
                        {r.viewingAt ? (
                          <small>
                            <CalendarDays size={13} />
                            {date(r.viewingAt, true)}
                          </small>
                        ) : null}
                        {write && (
                          <label className="ra-a11y" htmlFor={"stage-" + r.id}>
                            Trạng thái của {str(r.name)}
                          </label>
                        )}
                        {write && (
                          <select
                            id={"stage-" + r.id}
                            value={status}
                            disabled={networkBusy}
                            onChange={(e) => void stage(r.id!, e.target.value)}
                          >
                            {Object.entries(leadStates).map(([k, s]) => (
                              <option value={k} key={k}>
                                {s}
                              </option>
                            ))}
                          </select>
                        )}
                      </article>
                    ))
                  ) : (
                    <p className="ra-lane-empty">Chưa có khách hàng</p>
                  )}
                </section>
              );
            })}
          </div>
        ) : !rows.length ? (
          <div className="ra-state">
            <Search size={24} />
            {query ? "Không tìm thấy kết quả." : "Chưa có dữ liệu."}
          </div>
        ) : (
          <div
            className="ra-tablewrap"
            tabIndex={0}
            role="region"
            aria-label={"Danh sách " + singular[resource]}
          >
            <table className="ra-table">
              <thead>
                <tr>
                  {cols[resource].map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                  <th className="ra-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <ItemTitle
                        r={r}
                        res={resource}
                        open={() => void edit(r.id!)}
                      />
                    </td>
                    {resource === "properties" ? (
                      <>
                        <td>
                          {money(r.price)}
                          {r.purpose === "rent" ? "/tháng" : ""}
                        </td>
                        <td>
                          <Badge value={r.status} />
                        </td>
                      </>
                    ) : resource === "projects" ? (
                      <>
                        <td>{str(r.district) || str(r.city) || "—"}</td>
                        <td>
                          <Badge value={r.status} />
                        </td>
                      </>
                    ) : resource === "leads" ? (
                      <>
                        <td>{str(r.phone) || "—"}</td>
                        <td>
                          <Badge value={r.status} />
                        </td>
                        <td>{date(r.viewingAt, true)}</td>
                      </>
                    ) : resource === "agents" ? (
                      <>
                        <td>{str(r.phone) || "—"}</td>
                        <td>{str(r.email) || "—"}</td>
                      </>
                    ) : resource === "categories" ? (
                      <>
                        <td>{str(r.slug)}</td>
                        <td>{date(r.updatedAt)}</td>
                      </>
                    ) : resource === "staff" ? (
                      <>
                        <td>
                          {roleNames[str(r.role) as keyof typeof roleNames]}
                        </td>
                        <td>
                          <span
                            className={
                              "ra-badge " +
                              (r.active ? "state-published" : "state-hidden")
                            }
                          >
                            {r.active ? "Hoạt động" : "Đã khóa"}
                          </span>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{date(r.updatedAt)}</td>
                        <td>
                          <Badge value={r.status} />
                        </td>
                      </>
                    )}
                    <td>
                      <div className="ra-rowtools">
                        <button
                          className="ra-icon"
                          title={write ? "Chỉnh sửa" : "Xem"}
                          aria-label={(write ? "Sửa " : "Xem ") + fieldTitle(r)}
                          onClick={() => void edit(r.id!)}
                        >
                          {write ? <Pencil size={15} /> : <Eye size={15} />}
                        </button>
                        {resource === "properties" && write && (
                          <button
                            className="ra-icon"
                            title="Nhân bản"
                            disabled={networkBusy}
                            aria-label={"Nhân bản " + fieldTitle(r)}
                            onClick={() => void duplicate(r)}
                          >
                            <Copy size={15} />
                          </button>
                        )}
                        {remove && (
                          <button
                            className="ra-icon danger"
                            title="Xóa"
                            aria-label={"Xóa " + fieldTitle(r)}
                            disabled={resource === "staff" && r.id === user.id}
                            onClick={() => {
                              setDeleting(r);
                              setActionError("");
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && (
          <div className="ra-pager">
            <span>
              {mode === "table" && total > 0
                ? (page - 1) * limit +
                  1 +
                  "–" +
                  Math.min(page * limit, total) +
                  " / "
                : ""}
              {number(total)} {singular[resource]}
            </span>
            {mode === "table" && (
              <div>
                <button
                  aria-label="Trang trước"
                  className="ra-icon"
                  disabled={page <= 1}
                  onClick={() => setPage((n) => n - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <span>
                  {page} / {Math.max(1, Math.ceil(total / limit))}
                </span>
                <button
                  aria-label="Trang sau"
                  className="ra-icon"
                  disabled={page * limit >= total}
                  onClick={() => setPage((n) => n + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}
      </section>
      {editing !== undefined && (
        <Editor
          key={editing?.id || "create"}
          resource={resource}
          initial={editing}
          user={user}
          locked={!write}
          onClose={close}
          onSaved={() => {
            close();
            refresh();
            notify("Đã lưu " + singular[resource] + ".");
          }}
        />
      )}
      {deleting && (
        <Dialog
          small
          title={"Xóa " + singular[resource] + "?"}
          onClose={() => {
            if (!networkBusy) setDeleting(null);
          }}
        >
          <div className="ra-dialog-body">
            <p>
              <b>{fieldTitle(deleting)}</b> sẽ bị xóa. Thao tác này không thể
              hoàn tác.
            </p>
            {actionError && <Failure message={actionError} />}
          </div>
          <div className="ra-dialog-actions">
            <button
              className="ra-btn"
              onClick={() => setDeleting(null)}
              disabled={networkBusy}
            >
              Hủy
            </button>
            <button
              className="ra-btn destructive"
              disabled={networkBusy}
              onClick={() =>
                void act(
                  async () => {
                    await api(
                      resource + "/" + encodeURIComponent(deleting.id!),
                      "DELETE",
                    );
                    setDeleting(null);
                  },
                  "Đã xóa " + singular[resource] + ".",
                )
              }
            >
              Xóa
            </button>
          </div>
        </Dialog>
      )}
      {upload && (
        <Dialog
          small
          title="Nhập danh sách CSV"
          onClose={() => {
            if (!networkBusy) setUpload(null);
          }}
        >
          <div className="ra-dialog-body">
            <p>
              Nhập <b>{upload.name}</b> vào kho tin. Dùng đúng tên cột của tệp
              Xuất CSV.
            </p>
            {actionError && <Failure message={actionError} />}
          </div>
          <div className="ra-dialog-actions">
            <button
              className="ra-btn"
              disabled={networkBusy}
              onClick={() => setUpload(null)}
            >
              Hủy
            </button>
            <button
              className="ra-btn primary"
              disabled={networkBusy}
              onClick={() =>
                void act(async () => {
                  await api(
                    "properties/import.csv",
                    "POST",
                    await upload.text(),
                  );
                  setUpload(null);
                }, "Đã nhập danh sách CSV.")
              }
            >
              Nhập tệp
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
