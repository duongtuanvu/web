"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Link2,
  MessageSquare,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  api,
  date,
  defaults,
  groups,
  localDate,
  safeImage,
  singular,
  str,
  strings,
  type Entry,
  type Field,
  type List,
  type RefKey,
  type Resource,
  type User,
} from "../../lib/admin";
import { Failure } from "./console";
export function Dialog({
  title,
  onClose,
  children,
  small = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  small?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    closeRef = useRef(onClose),
    id = useId();
  closeRef.current = onClose;
  useEffect(() => {
    const prev =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null,
      overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      }
      if (e.key !== "Tab") return;
      const nodes = Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input:not(:disabled):not([type=hidden]),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
        ) ?? [],
      ).filter((x) => x.offsetParent !== null);
      if (!nodes.length) {
        e.preventDefault();
        return;
      }
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === ref.current)
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
      prev?.focus();
    };
  }, []);
  return (
    <div className="ra-dialog-overlay">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className={"ra-dialog" + (small ? " small" : "")}
      >
        <div className="ra-dialog-title">
          <div>
            <p className="ra-eyebrow">LINHSUMI STUDIO</p>
            <h2 id={id}>{title}</h2>
          </div>
          <button
            type="button"
            aria-label="Đóng"
            className="ra-icon"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export async function getRefs(
  type: RefKey,
  params: Record<string, string> = {},
) {
  let page = 1,
    all: Entry[] = [];
  for (; page <= 100; page++) {
    const result = await api<List>(
      type +
        "?" +
        new URLSearchParams({ limit: "100", page: String(page), ...params }),
    );
    all = all.concat(result.items);
    if (!result.items.length || all.length >= result.total) break;
  }
  return all;
}
function UploadImages({
  onUrls,
  multiple = false,
  disabled = false,
}: {
  onUrls: (urls: string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="ra-uploader">
      <input
        hidden
        ref={ref}
        type="file"
        multiple={multiple}
        disabled={disabled || busy}
        accept="image/jpeg,image/png,image/webp"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (!files.length) return;
          if (
            files.length > 8 ||
            files.some((f) => f.size > 5 * 1024 * 1024) ||
            files.reduce((n, f) => n + f.size, 0) > 11.9 * 1024 * 1024
          ) {
            setError(
              "Mỗi lượt tối đa 8 ảnh, 5 MB/ảnh và dưới 12 MB tổng cộng.",
            );
            return;
          }
          setBusy(true);
          setError("");
          try {
            const fd = new FormData();
            for (const file of files) fd.append("files", file);
            const r = await api<{ urls: string[] }>("uploads", "POST", fd);
            if (!r.urls?.length) throw Error("Không nhận được đường dẫn ảnh.");
            onUrls(r.urls);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
      <button
        type="button"
        disabled={disabled || busy}
        className="ra-btn sm"
        onClick={() => ref.current?.click()}
      >
        <Upload size={15} />
        {busy ? "Đang tải ảnh…" : multiple ? "Tải nhiều ảnh" : "Tải ảnh"}
      </button>
      {error && (
        <span role="alert" className="ra-error-text">
          {error}
        </span>
      )}
    </div>
  );
}
type ControlProps = {
  field: Field;
  value: unknown;
  onChange: (v: unknown) => void;
  refs?: Partial<Record<RefKey, Entry[]>>;
  locked?: boolean;
  creating?: boolean;
};
export function Control({
  field: f,
  value,
  onChange,
  refs = {},
  locked = false,
  creating = false,
}: ControlProps) {
  const id = useId(),
    help = useId(),
    shared = {
      id,
      disabled: locked,
      required: f.required || (f.key === "password" && creating),
      "aria-describedby": f.hint ? help : undefined,
    };
  if (f.type === "bool")
    return (
      <label className="ra-toggle">
        <input
          id={id}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          disabled={locked}
        />
        <span>{f.label}</span>
      </label>
    );
  const common = {
    ...shared,
    value: str(value),
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };
  return (
    <div className={"ra-field" + (f.wide ? " wide" : "")}>
      <label htmlFor={id}>
        {f.label}
        {shared.required && (
          <span className="ra-required" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {f.type === "select" || f.type === "ref" ? (
        <select {...common}>
          <option value="">Chọn {f.label.toLowerCase()}</option>
          {f.type === "select" ? (
            Object.entries(f.options ?? {}).map(([k, s]) => (
              <option key={k} value={k}>
                {s}
              </option>
            ))
          ) : (
            <>
              {str(value) &&
                !(refs[f.ref!] ?? []).some(
                  (r) => r[f.refValue || "id"] === value,
                ) && <option value={str(value)}>Mã: {str(value)}</option>}
              {(refs[f.ref!] ?? []).map((r) => (
                <option key={r.id} value={str(r[f.refValue || "id"])}>
                  {str(r.title) || str(r.name)}
                </option>
              ))}
            </>
          )}
        </select>
      ) : f.type === "textarea" || f.type === "list" ? (
        <textarea
          {...shared}
          value={
            f.type === "list" && Array.isArray(value)
              ? strings(value).join("\n")
              : str(value)
          }
          onChange={(e) => onChange(e.target.value)}
          rows={f.key === "body" ? 8 : 3}
        />
      ) : f.type === "image" ? (
        <div className="ra-imageinput">
          <input {...common} type="text" placeholder="URL hoặc đường dẫn ảnh" />
          <UploadImages disabled={locked} onUrls={(u) => onChange(u[0])} />
        </div>
      ) : f.type === "datetime" ? (
        <input {...common} type="datetime-local" />
      ) : (
        <input
          {...common}
          type={f.type ?? "text"}
          minLength={f.type === "password" ? 12 : undefined}
          maxLength={f.type === "password" ? 160 : undefined}
          min={f.min}
          max={f.max}
          step={f.step}
          autoComplete={f.type === "password" ? "new-password" : undefined}
        />
      )}
      {f.hint && <small id={help}>{f.hint}</small>}
    </div>
  );
}
function Gallery({
  v,
  patch,
  locked,
}: {
  v: Entry;
  patch: (values: Entry) => void;
  locked: boolean;
}) {
  const photos = strings(v.images),
    [url, setUrl] = useState(""),
    [error, setError] = useState("");
  function add(urls: string[]) {
    const result = Array.from(new Set([...photos, ...urls]));
    patch({ images: result, coverImage: str(v.coverImage) || result[0] || "" });
  }
  function reorder(i: number, dir: number) {
    const arr = photos.slice();
    [arr[i], arr[i + dir]] = [arr[i + dir], arr[i]];
    patch({ images: arr });
  }
  return (
    <section className="ra-formgroup">
      <h3>
        <ImagePlus size={17} />
        Album ảnh
      </h3>
      <div className="ra-gallery">
        {photos.map((src, i) => (
          <div key={src + "-" + i}>
            <img src={safeImage(src) || undefined} alt={"Ảnh " + (i + 1)} />
            {src === v.coverImage && <small>Ảnh bìa</small>}
            {!locked && (
              <div className="ra-phototools">
                <button
                  type="button"
                  aria-label={"Chọn ảnh " + (i + 1) + " làm bìa"}
                  title="Dùng làm bìa"
                  onClick={() => patch({ coverImage: src })}
                >
                  <Star size={13} />
                </button>
                <button
                  type="button"
                  title="Đưa lên"
                  aria-label={"Đưa ảnh " + (i + 1) + " lên"}
                  disabled={i === 0}
                  onClick={() => reorder(i, -1)}
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  title="Đưa xuống"
                  aria-label={"Đưa ảnh " + (i + 1) + " xuống"}
                  disabled={i === photos.length - 1}
                  onClick={() => reorder(i, 1)}
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  aria-label={"Bỏ ảnh " + (i + 1)}
                  title="Bỏ ảnh"
                  onClick={() => {
                    const arr = photos.filter((_, j) => i !== j);
                    patch({
                      images: arr,
                      ...(v.coverImage === src
                        ? { coverImage: arr[0] || "" }
                        : {}),
                    });
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {!locked && (
        <>
          <div className="ra-galleryadd">
            <label className="ra-field">
              <span>Đường dẫn ảnh</span>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://… hoặc /media/…"
              />
            </label>
            <button
              type="button"
              className="ra-btn sm"
              onClick={() => {
                const s = safeImage(url.trim());
                if (!s) {
                  setError("Dùng đường dẫn bắt đầu bằng /, https://.");
                  return;
                }
                setError("");
                add([s]);
                setUrl("");
              }}
            >
              <Plus size={15} />
              Thêm ảnh
            </button>
            <UploadImages multiple onUrls={add} />
          </div>
          {error && (
            <span className="ra-error-text" role="alert">
              {error}
            </span>
          )}
        </>
      )}
    </section>
  );
}
function LeadNotes({
  id,
  notes,
  update,
}: {
  id: string;
  notes: unknown;
  update: () => Promise<void>;
}) {
  const [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  return (
    <section className="ra-formgroup">
      <h3>
        <MessageSquare size={16} />
        Lịch sử chăm sóc
      </h3>
      <ul className="ra-notes">
        {Array.isArray(notes) && notes.length ? (
          notes.map((n, i) => (
            <li key={i}>
              <p>{str(n.text)}</p>
              <small>
                {str(n.by) || "Nhân viên"} · {date(n.at, true)}
              </small>
            </li>
          ))
        ) : (
          <li>Chưa có ghi chú.</li>
        )}
      </ul>
      <label className="ra-field">
        Ghi chú mới
        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      {err && <Failure message={err} />}
      <button
        type="button"
        className="ra-btn sm"
        disabled={busy || !note.trim()}
        onClick={async () => {
          setBusy(true);
          setErr("");
          try {
            await api("leads/" + encodeURIComponent(id) + "/notes", "POST", {
              text: note.trim(),
            });
            await update();
            setNote("");
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Plus size={14} />
        Thêm ghi chú
      </button>
    </section>
  );
}
export default function Editor({
  resource,
  initial,
  user,
  locked = false,
  onClose,
  onSaved,
}: {
  resource: Resource;
  initial: Entry | null;
  user: User;
  locked?: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const creating = !initial?.id,
    id = initial?.id,
    [v, setV] = useState<Entry>(() => ({
      ...defaults(resource),
      ...initial,
      ...(resource === "leads"
        ? { viewingAt: localDate(initial?.viewingAt) }
        : {}),
      ...(creating && user.role === "agent" ? { agentId: user.agentId } : {}),
    })),
    [refs, setRefs] = useState<Partial<Record<RefKey, Entry[]>>>({}),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notes, setNotes] = useState(initial?.notes),
    [refsError, setRefsError] = useState(""),
    [related, setRelated] = useState<Entry[]>([]);
  const p = (k: string, x: unknown) => setV((a) => ({ ...a, [k]: x }));
  useEffect(() => {
    let alive = true;
    const types = Array.from(
      new Set(
        groups[resource].flatMap((g) =>
          g.fields.map((f) => f.ref).filter((x): x is RefKey => !!x),
        ),
      ),
    );
    setRefsError("");
    for (const type of types)
      getRefs(type)
        .then((items) => {
          if (alive) setRefs((s) => ({ ...s, [type]: items }));
        })
        .catch(() => {
          if (alive)
            setRefsError(
              "Không tải được một danh sách liên kết. Đóng rồi mở lại để thử.",
            );
        });
    if (resource === "projects" && id)
      getRefs("properties", { projectId: id })
        .then((items) => {
          if (alive) setRelated(items);
        })
        .catch(() => {
          if (alive) setRefsError("Không tải được bất động sản thuộc dự án.");
        });
    return () => {
      alive = false;
    };
  }, [resource, id]);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (locked || busy) return;
    setError("");
    setBusy(true);
    try {
      const body: Entry = {};
      for (const { fields } of groups[resource])
        for (const f of fields) {
          let x = v[f.key];
          if (!creating && f.key === "password" && !x) continue;
          if (
            !creating &&
            f.type === "datetime" &&
            x === localDate(initial?.[f.key])
          )
            continue;
          if (
            (x === undefined || x === null || x === "") &&
            creating &&
            f.type !== "bool"
          )
            continue;
          if (f.type === "number") x = x == null || x === "" ? null : Number(x);
          else if (f.type === "datetime")
            x = x ? new Date(str(x)).toISOString() : null;
          else if (f.type === "list")
            x = Array.isArray(x)
              ? strings(x)
              : str(x)
                  .split(/\n|,/)
                  .map((s) => s.trim())
                  .filter(Boolean);
          else if (f.type === "bool") x = Boolean(x);
          else if (f.type === "ref") x = x || null;
          else if (typeof x === "string") x = x.trim();
          if (
            creating ||
            JSON.stringify(x) !== JSON.stringify(initial?.[f.key])
          )
            body[f.key] = x;
        }
      if (resource === "properties" || resource === "projects") {
        body.images = strings(v.images);
        body.coverImage = str(v.coverImage) || strings(v.images)[0] || "";
      }
      if (creating && user.role === "agent" && user.agentId)
        body.agentId = user.agentId;
      if (resource === "leads" && v.kind === "viewing" && !v.viewingAt)
        throw Error("Chọn thời gian cho lịch xem nhà.");
      if (resource === "staff" && v.role === "agent" && !v.agentId)
        throw Error("Chọn hồ sơ môi giới cho tài khoản này.");
      await api(
        resource + (id ? "/" + encodeURIComponent(id) : ""),
        id ? "PATCH" : "POST",
        body,
      );
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={
        (creating ? "Thêm " : locked ? "Xem " : "Chỉnh sửa ") +
        singular[resource]
      }
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form onSubmit={save} className="ra-editor">
        <div className="ra-dialog-body">
          {refsError && <Failure message={refsError} />}{" "}
          {groups[resource].map((g) => (
            <section className="ra-formgroup" key={g.title}>
              <h3>{g.title}</h3>
              <div className="ra-formgrid">
                {g.fields.map((f) => (
                  <Control
                    key={f.key}
                    field={f}
                    value={v[f.key]}
                    onChange={(val) => p(f.key, val)}
                    refs={refs}
                    locked={
                      locked || (user.role === "agent" && f.key === "agentId")
                    }
                    creating={creating}
                  />
                ))}
              </div>
            </section>
          ))}
          {(resource === "properties" || resource === "projects") && (
            <Gallery
              v={v}
              patch={(obj) => setV((old) => ({ ...old, ...obj }))}
              locked={locked}
            />
          )}
          {resource === "projects" && id && (
            <section className="ra-formgroup">
              <h3>
                <Link2 size={16} />
                Bất động sản thuộc dự án
              </h3>
              {related.length ? (
                <ul className="ra-related">
                  {related.map((r) => (
                    <li key={r.id}>
                      <a
                        href={
                          "/admin/properties?edit=" + encodeURIComponent(r.id!)
                        }
                      >
                        {str(r.title)}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ra-muted">
                  Chưa có tin thuộc dự án trong phạm vi bạn quản lý.
                </p>
              )}
            </section>
          )}
          {resource === "leads" && id && !locked && (
            <LeadNotes
              id={id}
              notes={notes}
              update={async () => {
                const fresh = await api("leads/" + encodeURIComponent(id));
                setNotes(fresh.notes);
              }}
            />
          )}
          {error && <Failure message={error} />}
        </div>
        <div className="ra-dialog-actions">
          <button
            className="ra-btn"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            {locked ? "Quay lại" : "Hủy"}
          </button>
          {!locked && (
            <button className="ra-btn primary" type="submit" disabled={busy}>
              <Save size={16} />
              {busy ? "Đang lưu…" : "Lưu thay đổi"}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
