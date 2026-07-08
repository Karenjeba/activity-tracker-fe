import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
} from "recharts";
import { reportsApi } from "../api/client";
import type { AdminOverviewRow } from "../types";
import AssessmentDetailModal from "../components/AssessmentDetailModal";

const PIE_COLORS = ["#1d4ed8", "#dc2626"];

export default function ColdAssessmentDashboardPage() {
  const navigate = useNavigate();
  const [selectedTrainingId, setSelectedTrainingId] = useState<string | null>(null);
  const [modalRow, setModalRow] = useState<AdminOverviewRow | null>(null);

  const { data: overview, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: reportsApi.getOverview,
  });

  const coldRows = useMemo(() => (overview ?? []).filter((r) => r.coldAssessment), [overview]);

  const stats = useMemo(() => {
    if (coldRows.length === 0) return { total: 0, appliedPct: "—", skillsPct: "—", effectivePct: "—" };
    const applied = coldRows.filter((r) => r.coldAssessment?.appliedKnowledge).length;
    const skills = coldRows.filter((r) => r.coldAssessment?.helpedDevelopSkills).length;
    const effective = coldRows.filter((r) => r.coldAssessment?.trainingEffective).length;
    return {
      total: coldRows.length,
      appliedPct: `${Math.round((applied / coldRows.length) * 100)}%`,
      skillsPct: `${Math.round((skills / coldRows.length) * 100)}%`,
      effectivePct: `${Math.round((effective / coldRows.length) * 100)}%`,
    };
  }, [coldRows]);

  const applicationPieData = useMemo(() => {
    if (coldRows.length === 0) return [];
    const applied = coldRows.filter((r) => r.coldAssessment?.appliedKnowledge).length;
    return [
      { name: "Applied Knowledge", value: applied },
      { name: "Did Not Apply", value: coldRows.length - applied },
    ];
  }, [coldRows]);

  const courseData = useMemo(() => {
    const grouped: Record<string, { id: string; name: string; rows: typeof coldRows }> = {};
    for (const row of coldRows) {
      const id = row.training?.id ?? "unknown";
      if (!grouped[id]) grouped[id] = { id, name: row.training?.heading ?? "Unknown", rows: [] };
      grouped[id].rows.push(row);
    }
    return Object.values(grouped).map((g) => {
      const count = g.rows.length;
      const appliedPct = Math.round((g.rows.filter((r) => r.coldAssessment?.appliedKnowledge).length / count) * 100);
      const skillsPct = Math.round((g.rows.filter((r) => r.coldAssessment?.helpedDevelopSkills).length / count) * 100);
      const effectivePct = Math.round((g.rows.filter((r) => r.coldAssessment?.trainingEffective).length / count) * 100);
      const wantsMorePct = Math.round((g.rows.filter((r) => r.coldAssessment?.wantsAdditionalTraining).length / count) * 100);
      return {
        id: g.id,
        name: g.name,
        count,
        appliedPct,
        skillsPct,
        effectivePct,
        wantsMorePct,
        rows: g.rows,
      };
    });
  }, [coldRows]);

  const barChartData = courseData.map((c) => ({
    name: c.name.length > 22 ? c.name.slice(0, 20) + "…" : c.name,
    "Applied Knowledge %": c.appliedPct,
    "Training Effective %": c.effectivePct,
  }));

  const selectedRows = selectedTrainingId
    ? courseData.find((c) => c.id === selectedTrainingId)?.rows ?? []
    : [];

  const selectedCourseName = courseData.find((c) => c.id === selectedTrainingId)?.name;

  return (
    <div>
      <div className="page-header">
        <button
          onClick={() => navigate("/")}
          style={{ background: "none", border: "none", color: "#4f46e5", cursor: "pointer", fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 8, display: "block" }}
        >
          ← Back to Dashboard
        </button>
        <h2>Cold Assessment Dashboard</h2>
        <p className="page-subtitle">Course-wise analysis of follow-up knowledge application feedback</p>
      </div>

      <div className="card grid grid-4">
        <div className="stat">
          <div className="value">{stats.total}</div>
          <div className="label">Total Submitted</div>
        </div>
        <div className="stat">
          <div className="value">{stats.appliedPct}</div>
          <div className="label">Applied Knowledge</div>
        </div>
        <div className="stat">
          <div className="value">{stats.skillsPct}</div>
          <div className="label">Helped Develop Skills</div>
        </div>
        <div className="stat">
          <div className="value">{stats.effectivePct}</div>
          <div className="label">Training Effective</div>
        </div>
      </div>

      {(applicationPieData.length > 0 || barChartData.length > 0) && (
        <div className="grid grid-2">
          {applicationPieData.length > 0 && (
            <div className="card">
              <h3>Overall Knowledge Application</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={applicationPieData} dataKey="value" nameKey="name" outerRadius={75} label>
                    {applicationPieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 8 }}>
                {applicationPieData.map((entry, i) => (
                  <span key={entry.name} style={{ fontSize: 12, color: "#6b7280", display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: PIE_COLORS[i], display: "inline-block" }} />
                    {entry.name} ({entry.value})
                  </span>
                ))}
              </div>
            </div>
          )}
          {barChartData.length > 0 && (
            <div className="card">
              <h3>Course-wise Effectiveness</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barChartData} margin={{ top: 4, right: 10, left: 0, bottom: 70 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-30} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Legend verticalAlign="top" />
                  <Bar dataKey="Applied Knowledge %" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Training Effective %" fill="#16a34a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <h3>Course-wise Breakdown</h3>
        {isLoading && <p>Loading...</p>}
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Submissions</th>
              <th>Applied Knowledge</th>
              <th>Helped Develop Skills</th>
              <th>Training Effective</th>
              <th>Wants More Training</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {courseData.map((c) => (
              <tr
                key={c.id}
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedTrainingId(selectedTrainingId === c.id ? null : c.id)}
              >
                <td style={{ fontWeight: 600 }}>{c.name}</td>
                <td>{c.count}</td>
                <td>{c.appliedPct}%</td>
                <td>{c.skillsPct}%</td>
                <td>{c.effectivePct}%</td>
                <td>{c.wantsMorePct}%</td>
                <td>
                  <span className="link-action">
                    {selectedTrainingId === c.id ? "Hide" : "View Responses"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {courseData.length === 0 && !isLoading && (
          <p className="muted">No cold assessments submitted yet.</p>
        )}
      </div>

      {selectedTrainingId && selectedRows.length > 0 && (
        <div className="card">
          <h3>Individual Responses — {selectedCourseName}</h3>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Manager</th>
                <th>Date</th>
                <th>Applied Knowledge</th>
                <th>Skills Developed</th>
                <th>Training Effective</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {selectedRows.map((row) => (
                <tr key={row.enrollment.id}>
                  <td>
                    <div className="employee-cell">
                      <div className="avatar small">{row.employee?.name?.charAt(0)}</div>
                      <div className="employee-name">{row.employee?.name}</div>
                    </div>
                  </td>
                  <td>{row.coldAssessment?.managerName || <span className="muted">—</span>}</td>
                  <td>{row.coldAssessment?.assessmentDate}</td>
                  <td>
                    <span className={`badge ${row.coldAssessment?.appliedKnowledge ? "badge-completed" : "badge-dropped"}`}>
                      {row.coldAssessment?.appliedKnowledge ? "Yes" : "No"}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${row.coldAssessment?.helpedDevelopSkills ? "badge-completed" : "badge-dropped"}`}>
                      {row.coldAssessment?.helpedDevelopSkills ? "Yes" : "No"}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${row.coldAssessment?.trainingEffective ? "badge-completed" : "badge-dropped"}`}>
                      {row.coldAssessment?.trainingEffective ? "Yes" : "No"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="link-action"
                      onClick={(e) => { e.stopPropagation(); setModalRow(row); }}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalRow && (
        <AssessmentDetailModal row={modalRow} initialTab="cold" onClose={() => setModalRow(null)} />
      )}
    </div>
  );
}
