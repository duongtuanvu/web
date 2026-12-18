"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Eye,
  House,
  UsersRound,
} from "lucide-react";
import { api, leadStates, number, readRoles, type User } from "../../lib/admin";
import { Failure, Spinner } from "./console";
type Stats = {
  properties: number;
  projects: number;
  views: number;
  leads: number;
  consultations?: number;
  viewings: number;
  byStatus: Record<string, number>;
  daily: { date: string; views: number; leads: number }[];
  topProperties: { id: string; title: string; views: number }[];
};
export default function Dashboard({ user }: { user: User }) {
  const [s, setS] = useState<Stats | null>(null),
    [err, setErr] = useState(""),
    [period, setPeriod] = useState(7);
  const load = useCallback(async () => {
    setErr("");
    try {
      setS(await api<Stats>("stats"));
    } catch (e) {
      setErr((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const points = (s?.daily ?? []).slice(-period),
    max = Math.max(1, ...points.flatMap((x) => [x.views, x.leads])),
    sum = Object.values(s?.byStatus ?? {}).reduce((a, b) => a + b, 0);
  return (
    <>
      <div className="ra-pagehead">
        <div>
          <p className="ra-eyebrow">TRUNG TÂM ĐIỀU HÀNH</p>
          <h1>Tổng quan</h1>
          <p>Hoạt động và dữ liệu trong phạm vi bạn phụ trách.</p>
        </div>
        <Link className="ra-btn" href="/admin/properties">
          <House size={16} />
          Kho tin đăng
        </Link>
      </div>
      {err ? (
        <Failure message={err} retry={() => void load()} />
      ) : !s ? (
        <Spinner />
      ) : (
        <>
          <div className="ra-metrics">
            {[
              {
                name: "Bất động sản",
                v: s.properties,
                icon: House,
                color: "mint",
              },
              { name: "Dự án", v: s.projects, icon: Building2, color: "sand" },
              { name: "Lượt xem tin", v: s.views, icon: Eye, color: "sky" },
              {
                name: s.consultations == null ? "Khách hàng" : "Yêu cầu tư vấn",
                v: s.consultations ?? s.leads,
                icon: UsersRound,
                color: "lilac",
              },
              {
                name: "Lịch xem nhà",
                v: s.viewings,
                icon: CalendarDays,
                color: "rose",
              },
            ].map((c) => (
              <div className="ra-metric" key={c.name}>
                <span className={"ra-stat-icon " + c.color}>
                  <c.icon size={19} />
                </span>
                <b>{number(c.v)}</b>
                <span>{c.name}</span>
              </div>
            ))}
          </div>
          <div className="ra-dashboard-grid">
            <section className="ra-panel">
              <div className="ra-panelhead">
                <div>
                  <p className="ra-eyebrow">HIỆU QUẢ</p>
                  <h2>Hoạt động theo ngày</h2>
                </div>
                <label className="ra-a11y" htmlFor="ra-range">
                  Khoảng thời gian biểu đồ
                </label>
                <select
                  id="ra-range"
                  value={period}
                  onChange={(e) => setPeriod(+e.target.value)}
                >
                  <option value={7}>7 ngày gần nhất</option>
                  <option value={14}>14 ngày gần nhất</option>
                </select>
              </div>
              <div className="ra-legend">
                <i />
                Lượt xem
                <i />
                Yêu cầu
              </div>
              {points.length ? (
                <div
                  className="ra-chart"
                  role="img"
                  aria-label={
                    "Biểu đồ lượt xem và yêu cầu, " +
                    points.length +
                    " ngày; dữ liệu chi tiết ở bảng bên dưới."
                  }
                >
                  <div className="ra-scale">
                    <span>{number(max)}</span>
                    <span>{number(Math.round(max / 2))}</span>
                    <span>0</span>
                  </div>
                  <div className="ra-plot">
                    {points.map((d, i) => (
                      <div
                        key={d.date}
                        className="ra-barcol"
                        title={
                          d.date +
                          ": " +
                          number(d.views) +
                          " lượt xem, " +
                          number(d.leads) +
                          " yêu cầu"
                        }
                      >
                        <div className="ra-bars">
                          <i style={{ height: (100 * d.views) / max + "%" }} />
                          <i style={{ height: (100 * d.leads) / max + "%" }} />
                        </div>
                        <small>
                          {i === points.length - 1 ||
                          i % Math.ceil(points.length / 7) === 0
                            ? d.date.slice(8, 10) + "/" + d.date.slice(5, 7)
                            : ""}
                        </small>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="ra-state">
                  <ChartNoAxesCombined size={24} />
                  Chưa có hoạt động trong kỳ.
                </div>
              )}
              {points.length > 0 && (
                <details className="ra-chartdata">
                  <summary>Xem số liệu</summary>
                  <table>
                    <thead>
                      <tr>
                        <th>Ngày</th>
                        <th>Lượt xem</th>
                        <th>Yêu cầu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {points.map((d) => (
                        <tr key={d.date}>
                          <td>{d.date}</td>
                          <td>{number(d.views)}</td>
                          <td>{number(d.leads)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              )}
            </section>
            <section className="ra-panel">
              <div className="ra-panelhead">
                <div>
                  <p className="ra-eyebrow">MINI CRM</p>
                  <h2>Tiến độ khách hàng</h2>
                </div>
              </div>
              <div className="ra-stages">
                {Object.entries(leadStates).map(([k, v]) => (
                  <div key={k}>
                    <span>{v}</span>
                    <div>
                      <i
                        style={{
                          width:
                            (sum ? (100 * (s.byStatus[k] || 0)) / sum : 0) +
                            "%",
                        }}
                      />
                    </div>
                    <b>{number(s.byStatus[k] || 0)}</b>
                  </div>
                ))}
              </div>
              {readRoles[user.role].includes("leads") && (
                <Link href="/admin/leads" className="ra-text-link">
                  Mở CRM <ArrowRight size={14} />
                </Link>
              )}
            </section>
          </div>
          <section className="ra-panel">
            <div className="ra-panelhead">
              <div>
                <p className="ra-eyebrow">DANH MỤC</p>
                <h2>Tin được quan tâm nhất</h2>
              </div>
            </div>
            {s.topProperties?.length ? (
              <ol className="ra-rank">
                {s.topProperties.map((p, i) => (
                  <li key={p.id}>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <Link
                      href={
                        "/admin/properties?edit=" + encodeURIComponent(p.id)
                      }
                    >
                      {p.title}
                    </Link>
                    <b>
                      {number(p.views)} <Eye size={14} />
                    </b>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="ra-muted">Chưa có lượt xem được ghi nhận.</p>
            )}
          </section>
        </>
      )}
    </>
  );
}
