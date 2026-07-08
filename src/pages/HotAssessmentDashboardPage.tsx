import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { reportsApi } from "../api/client";
import type { AdminOverviewRow } from "../types";
import AssessmentDetailModal from "../components/AssessmentDetailModal";

export default function HotAssessmentDashboardPage() {
  const navigate = useNavigate();
  const [selectedTrainingId, setSelectedTrainingId] = useState<string | null>(null);
  const [modalRow, setModalRow] = useState<AdminOverviewRow | null>(null);

  const { data: overview, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: reportsApi.getOverview,
  });

  const hotRows = useMemo(() => (overview ?? []).filter((r) => r.hotAssessment), [overview]);

  const stats = useMemo(() => {
    if (hotRows.length === 0) return { total: 0, avgTrainer: "—", avgTraining: "—", metExpPct: "—" };
    const avgTrainer = hotRows.reduce((s, r) => s + (r.hotAssessment?.overallTrainerScore ?? 0), 0) / hotRows.length;
    const avgTraining = hotRows.reduce((s, r) => s + (r.hotAssessment?.overallTrainingScore ?? 0), 0) / hotRows.length;
    const metExpPct = (hotRows.filter((r) => r.hotAssessment?.metExpectations).length / hotRows.length) * 100;
    return {
      total: hotRows.length,
      avgTrainer: avgTrainer.toFixed(2),
      avgTraining: avgTraining.toFixed(2),
      metExpPct: `${Math.round(metExpPct)}%`,
    };
  }, [hotRows]);

  const courseData = useMemo(() => {
    const grouped: Record<string, { id: string; name: string; rows: typeof hotRows }> = {};
    for (const row of hotRows) {
      const id = row.training?.id ?? "unknown";
      if (!grouped[id]) grouped[id] = { id, name: row.training?.heading ?? "Unknown", rows: [] };
      grouped[id].rows.push(row);
    }
    return Object.values(grouped).map((g) => {
      const count = g.rows.length;
      const avgTrainer = g.rows.reduce((s, r) => s + (r.hotAssessment?.overallTrainerScore ?? 0), 0) / count;
      const avgTraining = g.rows.reduce((s, r) => s + (r.hotAssessment?.overallTrainingScore ?? 0), 0) / count;
      const metExpPct = Math.round((g.rows.filter((r) => r.hotAssessment?.metExpectations).length / count) * 100);
      const wantsMorePct = Math.round((g.rows.filter((r) => r.hotAssessment?.wantsAdditionalTraining).length / count) * 100);
      return {
        id: g.id,
        name: g.name,
        count,
        avgTrainer: Number(avgTrainer.toFixed(2)),
        avgTraining: Number(avgTraining.toFixed(2)),
        metExpPct,
        wantsMorePct,
        rows: g.rows,
      };
    });
  }, [hotRows]);

  const chartData = courseData.map((c) => ({
    name: c.name.length > 22 ? c.name.slice(0, 20) + "…" : c.name,
    "Avg Trainer Score": c.avgTrainer,
    "Avg Training Score": c.avgTraining,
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
        <h2>Hot Assessment Dashboard</h2>
        <p className="page-subtitle">Course-wise analysis of immediate post-training feedback</p>
      </div>

      <div className="card grid grid-4">
        <div className="stat">
          <div className="value">{stats.total}</div>
          <div className="label">Total Submitted</div>
        </div>
        <div className="stat">
          <div className="value">{stats.avgTrainer}</div>
          <div className="label">Avg Trainer Score</div>
        </div>
        <div className="stat">
          <div className="value">{stats.avgTraining}</div>
          <div className="label">Avg Training Score</div>
        </div>
        <div className="stat">
          <div className="value">{stats.metExpPct}</div>
          <div className="label">Met Expectations</div>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="card">
          <h3>Average Scores by Course</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 4, right: 10, left: 0, bottom: 70 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-30} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 5]} />
              <Tooltip />
              <Legend verticalAlign="top" />
              <Bar dataKey="Avg Trainer Score" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Avg Training Score" fill="#16a34a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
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
              <th>Avg Trainer Score</th>
              <th>Avg Training Score</th>
              <th>Met Expectations</th>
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
                <td>{c.avgTrainer} / 5</td>
                <td>{c.avgTraining} / 5</td>
                <td>{c.metExpPct}%</td>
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
          <p className="muted">No hot assessments submitted yet.</p>
        )}
      </div>

      {selectedTrainingId && selectedRows.length > 0 && (
        <div className="card">
          <h3>Individual Responses — {selectedCourseName}</h3>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Trainer</th>
                <th>Date</th>
                <th>Trainer Score</th>
                <th>Training Score</th>
                <th>Met Expectations</th>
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
                  <td>{row.hotAssessment?.trainerName || <span className="muted">—</span>}</td>
                  <td>{row.hotAssessment?.trainingDate}</td>
                  <td>{row.hotAssessment?.overallTrainerScore} / 5</td>
                  <td>{row.hotAssessment?.overallTrainingScore} / 5</td>
                  <td>
                    <span className={`badge ${row.hotAssessment?.metExpectations ? "badge-completed" : "badge-dropped"}`}>
                      {row.hotAssessment?.metExpectations ? "Yes" : "No"}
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
        <AssessmentDetailModal row={modalRow} initialTab="hot" onClose={() => setModalRow(null)} />
      )}
    </div>
  );
}
