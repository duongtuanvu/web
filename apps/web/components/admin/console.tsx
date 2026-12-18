"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronRight,
  ContactRound,
  Eye,
  EyeOff,
  Globe2,
  House,
  KeyRound,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Newspaper,
  Palette,
  ShieldCheck,
  Users,
  X,
  Tags,
  type LucideIcon,
} from "lucide-react";
import {
  api,
  initials,
  readRoles,
  roleNames,
  sectionFrom,
  sections,
  type Section,
  type User,
} from "../../lib/admin";
import Dashboard from "./dashboard";
import ResourceView from "./resource";
import Settings from "./settings";
const icons: Record<Section, LucideIcon> = {
  dashboard: LayoutDashboard,
  properties: House,
  projects: Building2,
  leads: ContactRound,
  articles: Newspaper,
  categories: Tags,
  pages: BookOpen,
  agents: BriefcaseBusiness,
  staff: Users,
  settings: Palette,
};
const navGroups: { label: string; items: Section[] }[] = [
  {
    label: "ĐIỀU HÀNH",
    items: ["dashboard", "properties", "projects", "leads"],
  },
  { label: "NỘI DUNG", items: ["articles", "categories", "pages", "agents"] },
  { label: "HỆ THỐNG", items: ["staff", "settings"] },
];
export function Brand() {
  return (
    <div className="ra-brand">
      <span className="ra-monogram" aria-hidden="true">
        <Building2 size={24} />
      </span>
      <span>
        LinhSumi<span className="ra-suffix">REALTY</span>
      </span>
    </div>
  );
}
export function Spinner() {
  return (
    <div className="ra-state" role="status">
      <LoaderCircle className="ra-spin" size={22} />
      Đang tải…
    </div>
  );
}
export function Failure({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="ra-problem" role="alert">
      <span>{message}</span>
      {retry && (
        <button className="ra-btn sm" onClick={retry}>
          Thử lại
        </button>
      )}
    </div>
  );
}
function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState(""),
    [pw, setPw] = useState(""),
    [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const v = await api<{ user: User }>("login", "POST", {
        email: email.trim(),
        password: pw,
      });
      onLogin(v.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="ra ra-login">
      <aside className="ra-login-visual">
        <Brand />
        <div className="ra-hero-copy">
          <p className="ra-eyebrow">REALTY WORKSPACE</p>
          <h2>
            Không gian
            <br />
            quản trị.
          </h2>
          <p>
            Tin đăng, dự án và những cuộc hẹn
            <br />
            trong cùng một nơi.
          </p>
        </div>
        <svg className="ra-skyline" viewBox="0 0 550 430" aria-hidden="true">
          <defs>
            <pattern
              id="rgrid"
              width="18"
              height="22"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 0 H18 V22"
                fill="none"
                stroke="#f2ddab"
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <g fill="url(#rgrid)" stroke="#e2c586" strokeWidth="1.6">
            <path d="M8 415V258L98 210V415ZM71 415V160L149 120V415ZM134 415V205L208 166V415ZM190 415V98L298 42V415ZM282 415V163L359 124V415ZM346 415V226L443 181V415ZM423 415V263L515 221V415Z" />
          </g>
        </svg>
        <small>LINHSUMI REALTY · STUDIO</small>
      </aside>
      <div className="ra-login-main">
        <div className="ra-login-box">
          <span className="ra-square">
            <KeyRound size={24} />
          </span>
          <p className="ra-eyebrow">KHU VỰC NỘI BỘ</p>
          <h1>Đăng nhập</h1>
          <p className="ra-muted">
            Sử dụng tài khoản được cấp để vào trang quản trị.
          </p>
          <form onSubmit={submit}>
            <label className="ra-field">
              Email đăng nhập
              <input
                autoComplete="username"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@realty.test"
              />
            </label>
            <label className="ra-field">
              Mật khẩu
              <span className="ra-pass">
                <input
                  autoComplete="current-password"
                  type={visible ? "text" : "password"}
                  required
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                />
                <button
                  aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  aria-pressed={visible}
                  type="button"
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            {error && <Failure message={error} />}
            <button className="ra-btn primary full" disabled={busy}>
              {busy ? "Đang đăng nhập…" : "Đăng nhập"} <ArrowRight size={17} />
            </button>
          </form>
          <p className="ra-demo-text">
            <ShieldCheck size={17} /> Bản demo: chỉ sử dụng dữ liệu minh họa.
          </p>
          <Link href="/" className="ra-text-link">
            <ArrowLeft size={15} />
            Về trang khách hàng
          </Link>
        </div>
      </div>
    </main>
  );
}
export default function AdminConsole() {
  const path = usePathname(),
    section = sectionFrom(path),
    [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [initError, setInitError] = useState(""),
    [open, setOpen] = useState(false),
    [toast, setToast] = useState(""),
    t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reload = useCallback(async () => {
    setLoading(true);
    setInitError("");
    try {
      const v = await api<{ user: User | null }>("session");
      setUser(v.user);
    } catch (err) {
      if ((err as { status?: number }).status === 401) setUser(null);
      else setInitError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
    return () => {
      if (t.current) clearTimeout(t.current);
    };
  }, [reload]);
  useEffect(() => {
    setOpen(false);
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const side = document.getElementById("ra-side");
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () =>
      Array.from(
        side?.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)") ??
          [],
      ).filter((node) => node.offsetParent !== null);
    focusables()[0]?.focus();
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab") return;
      const nodes = focusables();
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    const resized = () => {
      if (window.innerWidth > 900) setOpen(false);
    };
    window.addEventListener("keydown", esc);
    window.addEventListener("resize", resized);
    return () => {
      window.removeEventListener("keydown", esc);
      window.removeEventListener("resize", resized);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open]);
  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setToast(""), 4800);
  }, []);
  if (loading)
    return (
      <main className="ra">
        <Spinner />
      </main>
    );
  if (initError)
    return (
      <main className="ra ra-gate">
        <Failure message={initError} retry={() => void reload()} />
      </main>
    );
  if (!user) return <Login onLogin={setUser} />;
  const allowed = readRoles[user.role] ?? [],
    logout = async () => {
      try {
        await api("logout", "POST");
        setOpen(false);
        setUser(null);
      } catch (e) {
        notify((e as Error).message);
      }
    };
  return (
    <div className="ra ra-layout">
      {open && (
        <button
          type="button"
          aria-label="Đóng menu"
          className="ra-scrim"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        id="ra-side"
        aria-label="Điều hướng quản trị"
        className={"ra-sidebar " + (open ? "is-open" : "")}
      >
        <div className="ra-brandrow">
          <Brand />
          <button
            aria-label="Đóng điều hướng"
            className="ra-icon mobile-only"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Quản trị">
          {navGroups.map((g) => {
            const items = g.items.filter((key) => allowed.includes(key));
            if (!items.length) return null;
            return (
              <div className="ra-navgroup" key={g.label}>
                <p>{g.label}</p>
                {items.map((key) => {
                  const Icon = icons[key];
                  return (
                    <Link
                      key={key}
                      className={key === section ? "active" : ""}
                      aria-current={key === section ? "page" : undefined}
                      href={key === "dashboard" ? "/admin" : "/admin/" + key}
                      onClick={() => setOpen(false)}
                    >
                      <Icon size={18} />
                      {sections[key]}
                      {key === section && <span className="ra-navdot" />}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <div className="ra-sidebottom">
          <Link href="/">
            <Globe2 size={17} />
            Xem website
            <ArrowUpRight size={14} />
          </Link>
          <button onClick={() => void logout()}>
            <LogOut size={17} />
            Đăng xuất
          </button>
        </div>
      </aside>
      <div className="ra-main">
        <header className="ra-bar">
          <div className="ra-crumb">
            <button
              aria-label="Mở điều hướng"
              aria-controls="ra-side"
              aria-expanded={open}
              className="ra-icon mobile-only"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={13} />
            <b>{section ? sections[section] : "Không tìm thấy"}</b>
          </div>
          <div className="ra-user">
            <span className="ra-demo-pill">
              <i />
              Demo
            </span>
            <span className="ra-avatar">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{roleNames[user.role]}</small>
            </div>
          </div>
        </header>
        <main className="ra-content" id="admin-main" key={section}>
          {!section || !allowed.includes(section) ? (
            <div className="ra-panel ra-empty">
              <ShieldCheck />
              <h1>
                {section ? "Không có quyền truy cập" : "Trang không tồn tại"}
              </h1>
              <Link className="ra-btn" href="/admin">
                Về tổng quan
              </Link>
            </div>
          ) : section === "dashboard" ? (
            <Dashboard user={user} />
          ) : section === "settings" ? (
            <Settings notify={notify} />
          ) : (
            <ResourceView resource={section} user={user} notify={notify} />
          )}
        </main>
        <footer className="ra-foot">
          <Activity size={13} /> LinhSumi Realty Studio <span>·</span> Không
          gian dữ liệu minh họa
        </footer>
      </div>
      {toast && (
        <div className="ra-toast" role="status">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
