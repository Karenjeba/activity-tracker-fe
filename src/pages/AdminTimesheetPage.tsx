import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { timesheetApi } from "../api/client";
import type { TimesheetOverviewRow } from "../types";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const TEAM_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  "Airbus-IT": { bg: "#dbeafe", border: "#93c5fd", text: "#1e3a8a" },
  "Thales":    { bg: "#dcfce7", border: "#86efac", text: "#14532d" },
};
function teamStyle(team: string) {
  return TEAM_COLORS[team] ?? { bg: "#f3f4f6", border: "#d1d5db", text: "#374151" };
}

function isWeekend(year: number, month: number, day: number) {
  const d = new Date(year, month - 1, day).getDay();
  return d === 0 || d === 6;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function entryBillable(val: string): number {
  if (!val || val === "L" || val === "FL" || val === "B") return 0;
  if (val === "HL") return 4;
  return Number(val) || 0;
}

function calcSummary(entries: Record<string, string> | undefined, year: number, month: number) {
  if (!entries) return { billHrs: 0, leaveDays: 0, benchDays: 0 };
  let billHrs = 0, leaveDays = 0, benchDays = 0;
  const total = daysInMonth(year, month);
  for (let d = 1; d <= total; d++) {
    if (isWeekend(year, month, d)) continue;
    const val = entries[String(d)] ?? "";
    if (val === "L" || val === "FL") leaveDays++;
    else if (val === "HL") { billHrs += 4; leaveDays += 0.5; }
    else if (val === "B") benchDays++;
    else if (val !== "") billHrs += Number(val) || 0;
  }
  return { billHrs, leaveDays, benchDays };
}

function calcTeamDayTotal(rows: TimesheetOverviewRow[], day: number): number {
  return rows.reduce((sum, { timesheet }) => {
    const val = timesheet?.dailyEntries?.[String(day)] ?? "";
    return sum + entryBillable(val);
  }, 0);
}

function calcTeamSummary(rows: TimesheetOverviewRow[], year: number, month: number) {
  return rows.reduce(
    (acc, { timesheet }) => {
      const s = calcSummary(timesheet?.dailyEntries, year, month);
      return { billHrs: acc.billHrs + s.billHrs, leaveDays: acc.leaveDays + s.leaveDays, benchDays: acc.benchDays + s.benchDays };
    },
    { billHrs: 0, leaveDays: 0, benchDays: 0 }
  );
}

export default function AdminTimesheetPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [collapsedTeams, setCollapsedTeams] = useState<Set<string>>(new Set());

  const { data: rows, isLoading } = useQuery({
    queryKey: ["timesheet-overview", year, month],
    queryFn: () => timesheetApi.getOverview(year, month),
  });

  const totalDays = daysInMonth(year, month);
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);

  const groupedByTeam = useMemo(() => {
    const groups: Record<string, TimesheetOverviewRow[]> = {};
    for (const row of rows ?? []) {
      const team = row.employee.team ?? "Unassigned";
      if (!groups[team]) groups[team] = [];
      groups[team].push(row);
    }
    return groups;
  }, [rows]);

  const overallTotals = useMemo(() => {
    if (!rows) return { billHrs: 0, leaveDays: 0, benchDays: 0 };
    return rows.reduce(
      (acc, { timesheet }) => {
        const s = calcSummary(timesheet?.dailyEntries, year, month);
        return { billHrs: acc.billHrs + s.billHrs, leaveDays: acc.leaveDays + s.leaveDays, benchDays: acc.benchDays + s.benchDays };
      },
      { billHrs: 0, leaveDays: 0, benchDays: 0 }
    );
  }, [rows, year, month]);

  function toggleTeam(team: string) {
    setCollapsedTeams((prev) => {
      const next = new Set(prev);
      if (next.has(team)) next.delete(team); else next.add(team);
      return next;
    });
  }

  const stickyName: React.CSSProperties = {
    position: "sticky", left: 0, zIndex: 1, background: "inherit",
  };

  return (
    <div>
      <div className="page-header">
        <h2>Team Timesheets</h2>
        <p className="page-subtitle">Monthly time entries grouped by project team</p>
      </div>

      {/* Overall summary */}
      <div className="card grid grid-3" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="value">{overallTotals.billHrs}</div>
          <div className="label">Total Billable Hours</div>
        </div>
        <div className="stat">
          <div className="value">{overallTotals.leaveDays}</div>
          <div className="label">Total Leave Days</div>
        </div>
        <div className="stat">
          <div className="value">{overallTotals.benchDays}</div>
          <div className="label">Total Bench Days</div>
        </div>
      </div>

      {/* Month / year picker */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          <div className="form-group" style={{ margin: 0, minWidth: 160 }}>
            <label>Month</label>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0, minWidth: 100 }}>
            <label>Year</label>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {[2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div style={{ marginTop: 20, fontSize: 12, color: "#8b8f9a" }}>
            {Object.keys(groupedByTeam).length} teams · {rows?.length ?? 0} employees
          </div>
          <button className="btn btn-primary" style={{ marginTop: 20, marginLeft: 20 }} onClick={() => {
            const csvContent = [
              ["Team", "Employee", ...days.map((d) => String(d).padStart(2, "0")), "Bill Hrs", "Leave", "Bench"],
              ...Object.entries(groupedByTeam).flatMap(([teamName, teamRows]) => {
                const teamSummary = calcTeamSummary(teamRows, year, month);
                const teamRow = [teamName, "", ...days.map((d) => ""), teamSummary.billHrs, teamSummary.leaveDays || "", teamSummary.benchDays || ""];
                const memberRows = teamRows.map(({ employee, timesheet }) => {
                  const entries = timesheet?.dailyEntries ?? {};
                  const summary = calcSummary(entries, year, month);
                  return [
                    "", employee.name, ...days.map((d) => entries[String(d)] ?? ""),
                    summary.billHrs, summary.leaveDays || "", summary.benchDays || ""
                  ];
                });
                return [teamRow, ...memberRows];
              })
            ].map((row) => row.join(",")).join("\n");
            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `timesheet-${year}-${String(month).padStart(2, "0")}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}>
            ⬇ Export as Excel
          </button>
        </div>

        {isLoading && <p>Loading…</p>}

        <div style={{ overflowX: "auto" }}>
          <table className="timesheet-table">
            <thead>
              <tr>
                <th style={{ minWidth: 190, textAlign: "left", ...stickyName, background: "#fff" }}>
                  Team / Employee
                </th>
                {days.map((d) => (
                  <th key={d} className={isWeekend(year, month, d) ? "ts-weekend" : ""}>
                    {String(d).padStart(2, "0")}
                  </th>
                ))}
                <th className="ts-summary-col">Bill Hrs</th>
                <th className="ts-summary-col">Leave</th>
                <th className="ts-summary-col">Bench</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(groupedByTeam).flatMap(([teamName, teamRows]) => {
                const collapsed = collapsedTeams.has(teamName);
                const style = teamStyle(teamName);
                const teamSummary = calcTeamSummary(teamRows, year, month);

                const teamRow = (
                  <tr
                    key={`team-${teamName}`}
                    className="ts-team-row"
                    style={{ background: style.bg, borderLeft: `4px solid ${style.border}` }}
                    onClick={() => toggleTeam(teamName)}
                  >
                    <td style={{ ...stickyName, background: style.bg, borderLeft: `4px solid ${style.border}` }}>
                      <span style={{ marginRight: 8, fontSize: 10, color: style.text }}>
                        {collapsed ? "▶" : "▼"}
                      </span>
                      <strong style={{ color: style.text }}>{teamName}</strong>
                      <span style={{ marginLeft: 8, fontSize: 11, color: style.text, opacity: 0.7 }}>
                        ({teamRows.length})
                      </span>
                    </td>
                    {days.map((d) => {
                      const weekend = isWeekend(year, month, d);
                      const total = weekend ? 0 : calcTeamDayTotal(teamRows, d);
                      return (
                        <td key={d} className={weekend ? "ts-weekend" : ""} style={{ color: style.text, fontWeight: 600, fontSize: 11 }}>
                          {weekend ? "—" : (total > 0 ? total : <span style={{ opacity: 0.35 }}>—</span>)}
                        </td>
                      );
                    })}
                    <td className="ts-summary-col" style={{ fontWeight: 700, color: style.text }}>{teamSummary.billHrs}</td>
                    <td className="ts-summary-col" style={{ color: style.text }}>{teamSummary.leaveDays || "—"}</td>
                    <td className="ts-summary-col" style={{ color: style.text }}>{teamSummary.benchDays || "—"}</td>
                  </tr>
                );

                const memberRows = collapsed ? [] : teamRows.map(({ employee, timesheet }) => {
                  const entries = timesheet?.dailyEntries ?? {};
                  const summary = calcSummary(entries, year, month);
                  return (
                    <tr key={employee.id}>
                      <td style={{ ...stickyName, background: "#fff", paddingLeft: 28 }}>
                        <div className="employee-cell">
                          <div className="avatar small">{employee.name.charAt(0)}</div>
                          <div>
                            <div className="employee-name">{employee.name}</div>
                            <div className="employee-role">{employee.role}</div>
                          </div>
                        </div>
                      </td>
                      {days.map((d) => {
                        const weekend = isWeekend(year, month, d);
                        const val = entries[String(d)] ?? "";
                        return (
                          <td key={d} className={weekend ? "ts-weekend" : ""}>
                            {weekend
                              ? <span style={{ color: "#e5e7eb" }}>—</span>
                              : <span className={val ? `ts-badge ts-${val}` : "muted"}>{val || "—"}</span>
                            }
                          </td>
                        );
                      })}
                      <td className="ts-summary-col" style={{ fontWeight: 700 }}>{summary.billHrs}</td>
                      <td className="ts-summary-col">{summary.leaveDays || "—"}</td>
                      <td className="ts-summary-col">{summary.benchDays || "—"}</td>
                    </tr>
                  );
                });

                return [teamRow, ...memberRows];
              })}

              {Object.keys(groupedByTeam).length === 0 && !isLoading && (
                <tr>
                  <td colSpan={totalDays + 4} style={{ textAlign: "center" }}>
                    <span className="muted">No employees found.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div style={{ marginTop: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: "#8b8f9a", fontWeight: 600 }}>Legend:</span>
          {[
            { code: "8", label: "8h" }, { code: "4", label: "4h" },
            { code: "L", label: "Leave" }, { code: "HL", label: "Half Leave" },
            { code: "FL", label: "Float Leave" }, { code: "B", label: "Bench" },
          ].map(({ code, label }) => (
            <span key={code} className={`ts-badge ts-${code}`} style={{ fontSize: 11 }}>
              {code} — {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
