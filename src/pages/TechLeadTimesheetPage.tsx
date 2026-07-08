import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { timesheetApi } from "../api/client";
import type { TimesheetOverviewRow } from "../types";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const OPTIONS = ["", "8", "4", "L", "HL", "FL", "B"];

function isWeekend(year: number, month: number, day: number) {
  const d = new Date(year, month - 1, day).getDay();
  return d === 0 || d === 6;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function billableHrs(val: string): number {
  if (!val || val === "L" || val === "FL" || val === "B") return 0;
  if (val === "HL") return 4;
  return Number(val) || 0;
}

function calcSummary(entries: Record<string, string>, year: number, month: number) {
  let billHrs = 0, leaveDays = 0, benchDays = 0;
  for (let d = 1; d <= daysInMonth(year, month); d++) {
    if (isWeekend(year, month, d)) continue;
    const v = entries[String(d)] ?? "";
    if (v === "L" || v === "FL") leaveDays++;
    else if (v === "HL") { billHrs += 4; leaveDays += 0.5; }
    else if (v === "B") benchDays++;
    else if (v) billHrs += Number(v) || 0;
  }
  return { billHrs, leaveDays, benchDays };
}

function MemberRow({
  row,
  year,
  month,
  days,
}: {
  row: TimesheetOverviewRow;
  year: number;
  month: number;
  days: number[];
}) {
  const queryClient = useQueryClient();
  const [entries, setEntries] = useState<Record<string, string>>(
    () => row.timesheet?.dailyEntries ?? {}
  );
  const [saved, setSaved] = useState(false);

  const save = useMutation({
    mutationFn: () =>
      timesheetApi.save({
        id: row.timesheet?.id,
        employeeId: row.employee.id,
        year,
        month,
        dailyEntries: entries,
      }),
    onSuccess: () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      queryClient.invalidateQueries({ queryKey: ["tl-timesheet-overview"] });
    },
  });

  const summary = useMemo(() => calcSummary(entries, year, month), [entries, year, month]);

  const stickyName: React.CSSProperties = {
    position: "sticky", left: 0, zIndex: 1, background: "#fff",
  };

  return (
    <tr>
      <td style={{ ...stickyName, minWidth: 200, paddingLeft: 12 }}>
        <div className="employee-cell">
          <div className="avatar small">{row.employee.name.charAt(0)}</div>
          <div>
            <div className="employee-name">{row.employee.name}</div>
            <div className="employee-role">{row.employee.role}</div>
          </div>
        </div>
      </td>
      {days.map((d) => {
        const weekend = isWeekend(year, month, d);
        const val = entries[String(d)] ?? "";
        return (
          <td key={d} className={weekend ? "ts-weekend" : ""} style={{ padding: "4px 3px" }}>
            {weekend ? (
              <span style={{ color: "#e5e7eb" }}>—</span>
            ) : (
              <select
                className={`ts-select${val ? ` ts-${val}` : ""}`}
                value={val}
                onChange={(e) => setEntries((prev) => ({ ...prev, [String(d)]: e.target.value }))}
              >
                {OPTIONS.map((o) => (
                  <option key={o} value={o}>{o || "—"}</option>
                ))}
              </select>
            )}
          </td>
        );
      })}
      <td className="ts-summary-col" style={{ fontWeight: 700 }}>{summary.billHrs}</td>
      <td className="ts-summary-col">{summary.leaveDays || "—"}</td>
      <td className="ts-summary-col">{summary.benchDays || "—"}</td>
      <td style={{ minWidth: 80, textAlign: "center" }}>
        <button
          className="btn"
          style={{ padding: "5px 12px", fontSize: 12 }}
          disabled={save.isPending}
          onClick={() => save.mutate()}
        >
          {save.isPending ? "…" : saved ? "✓ Saved" : "Save"}
        </button>
      </td>
    </tr>
  );
}

export default function TechLeadTimesheetPage() {
  const { employee } = useAuth();
  const team = employee?.team ?? "";
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const { data: rows, isLoading } = useQuery({
    queryKey: ["tl-timesheet-overview", year, month, team],
    queryFn: () => timesheetApi.getOverview(year, month, team),
    enabled: !!team,
  });

  const totalDays = daysInMonth(year, month);
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);

  const overallTotals = useMemo(() => {
    return (rows ?? []).reduce(
      (acc, { timesheet }) => {
        const s = calcSummary(timesheet?.dailyEntries ?? {}, year, month);
        return { billHrs: acc.billHrs + s.billHrs, leaveDays: acc.leaveDays + s.leaveDays, benchDays: acc.benchDays + s.benchDays };
      },
      { billHrs: 0, leaveDays: 0, benchDays: 0 }
    );
  }, [rows, year, month]);

  const stickyHeader: React.CSSProperties = {
    position: "sticky", left: 0, zIndex: 2, background: "#fff", textAlign: "left",
  };

  return (
    <div>
      <div className="page-header">
        <h2>Team Timesheets — {team}</h2>
        <p className="page-subtitle">Edit and save time entries for your team members</p>
      </div>

      <div className="card grid grid-3" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="value">{overallTotals.billHrs}</div>
          <div className="label">Billable Hours</div>
        </div>
        <div className="stat">
          <div className="value">{overallTotals.leaveDays}</div>
          <div className="label">Leave Days</div>
        </div>
        <div className="stat">
          <div className="value">{overallTotals.benchDays}</div>
          <div className="label">Bench Days</div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "flex-end" }}>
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
          <div style={{ fontSize: 12, color: "#8b8f9a", paddingBottom: 2 }}>
            {rows?.length ?? 0} members · Click a cell to edit, then Save
          </div>
        </div>

        {isLoading && <p>Loading…</p>}

        <div style={{ overflowX: "auto" }}>
          <table className="timesheet-table">
            <thead>
              <tr>
                <th style={{ minWidth: 200, ...stickyHeader }}>Employee</th>
                {days.map((d) => (
                  <th key={d} className={isWeekend(year, month, d) ? "ts-weekend" : ""}>
                    {String(d).padStart(2, "0")}
                  </th>
                ))}
                <th className="ts-summary-col">Bill Hrs</th>
                <th className="ts-summary-col">Leave</th>
                <th className="ts-summary-col">Bench</th>
                <th style={{ minWidth: 80 }}></th>
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map((row) => (
                <MemberRow
                  key={`${row.employee.id}-${year}-${month}`}
                  row={row}
                  year={year}
                  month={month}
                  days={days}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
