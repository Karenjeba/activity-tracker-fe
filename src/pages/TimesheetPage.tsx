import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, useEffect } from "react";
import { timesheetApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { Timesheet } from "../types";

const ENTRY_OPTIONS = ["", "8", "4", "L", "HL", "FL", "B"];

const ENTRY_LABELS: Record<string, string> = {
  "": "—",
  "8": "8h",
  "4": "4h",
  L: "Leave",
  HL: "Half Leave",
  FL: "Float Leave",
  B: "Bench",
};

function isWeekend(year: number, month: number, day: number) {
  const d = new Date(year, month - 1, day).getDay();
  return d === 0 || d === 6;
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function calcSummary(entries: Record<string, string>, year: number, month: number) {
  let billHrs = 0;
  let leaveDays = 0;
  let benchDays = 0;
  let flDays = 0;

  const total = daysInMonth(year, month);
  for (let d = 1; d <= total; d++) {
    if (isWeekend(year, month, d)) continue;
    const val = entries[String(d)] ?? "";
    if (val === "L") leaveDays++;
    else if (val === "HL") { billHrs += 4; leaveDays += 0.5; }
    else if (val === "FL") flDays++;
    else if (val === "B") benchDays++;
    else if (val !== "") billHrs += Number(val) || 0;
  }
  return { billHrs, leaveDays, benchDays, flDays };
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function TimesheetPage() {
  const { employee } = useAuth();
  const queryClient = useQueryClient();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [localEntries, setLocalEntries] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const { data: timesheet, isLoading } = useQuery({
    queryKey: ["timesheet", employee?.id, year, month],
    queryFn: () => timesheetApi.getByEmployeeAndMonth(employee!.id, year, month),
    enabled: !!employee,
  });

  useEffect(() => {
    setLocalEntries(timesheet?.dailyEntries ?? {});
    setSaved(false);
  }, [timesheet]);

  const mutation = useMutation({
    mutationFn: (entries: Record<string, string>) =>
      timesheetApi.save({
        id: timesheet?.id,
        employeeId: employee!.id,
        year,
        month,
        dailyEntries: entries,
      } as Timesheet),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["timesheet", employee?.id, year, month] });
      setSaved(true);
    },
  });

  const totalDays = daysInMonth(year, month);
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);
  const workDays = days.filter((d) => !isWeekend(year, month, d));

  const summary = useMemo(() => calcSummary(localEntries, year, month), [localEntries, year, month]);

  function setEntry(day: number, val: string) {
    setSaved(false);
    setLocalEntries((prev) => ({ ...prev, [String(day)]: val }));
  }

  if (!employee) return null;

  return (
    <div>
      <div className="page-header">
        <h2>My Timesheet</h2>
        <p className="page-subtitle">Log your daily hours for the selected month</p>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div className="form-group" style={{ margin: 0, minWidth: 160 }}>
            <label>Month</label>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS.map((m, i) => (
                <option key={i + 1} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0, minWidth: 100 }}>
            <label>Year</label>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div style={{ marginTop: 20, display: "flex", gap: 10, alignItems: "center" }}>
            <button
              className="btn"
              onClick={() => mutation.mutate(localEntries)}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Saving…" : "Save Timesheet"}
            </button>
            {saved && <span className="success-text">Saved successfully</span>}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>{MONTHS[month - 1]} {year}</h3>
        {isLoading ? (
          <p>Loading…</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="timesheet-table">
              <thead>
                <tr>
                  <th style={{ minWidth: 120, textAlign: "left" }}>Day</th>
                  {days.map((d) => (
                    <th
                      key={d}
                      className={isWeekend(year, month, d) ? "ts-weekend" : ""}
                    >
                      {String(d).padStart(2, "0")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: 600, fontSize: 13 }}>{employee.name}</td>
                  {days.map((d) => {
                    const weekend = isWeekend(year, month, d);
                    const val = localEntries[String(d)] ?? "";
                    return (
                      <td key={d} className={weekend ? "ts-weekend" : ""}>
                        {weekend ? (
                          <span style={{ color: "#d1d5db", fontSize: 11 }}>—</span>
                        ) : (
                          <select
                            className={`ts-select ts-${val || "empty"}`}
                            value={val}
                            onChange={(e) => setEntry(d, e.target.value)}
                          >
                            {ENTRY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>{opt || "—"}</option>
                            ))}
                          </select>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card grid grid-4">
        <div className="stat">
          <div className="value">{summary.billHrs}</div>
          <div className="label">Billable Hours</div>
        </div>
        <div className="stat">
          <div className="value">{summary.leaveDays}</div>
          <div className="label">Leave Days</div>
        </div>
        <div className="stat">
          <div className="value">{summary.flDays}</div>
          <div className="label">Float Leave Days</div>
        </div>
        <div className="stat">
          <div className="value">{summary.benchDays}</div>
          <div className="label">Bench Days</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 10 }}>Legend</h3>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {Object.entries(ENTRY_LABELS).filter(([k]) => k !== "").map(([code, label]) => (
            <span key={code} className={`ts-badge ts-${code}`}>
              {code} — {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
