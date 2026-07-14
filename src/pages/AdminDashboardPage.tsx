import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { reportsApi, trainingsApi } from "../api/client";
import type { AdminOverviewRow } from "../types";
import AssessmentDetailModal from "../components/AssessmentDetailModal";

const statusLabel: Record<string, string> = {
  ENROLLED: "Enrolled",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  DROPPED: "Dropped",
};

const COLORS = ["#1d4ed8", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed"];

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState("");
  const [trainingFilter, setTrainingFilter] = useState("");
  const [modalRow, setModalRow] = useState<AdminOverviewRow | null>(null);
  const [modalTab, setModalTab] = useState<"hot" | "cold">("hot");

  const { data: overview, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: reportsApi.getOverview,
  });

  const { data: trainings } = useQuery({
    queryKey: ["trainings"],
    queryFn: () => trainingsApi.getAll(),
  });

  const filtered = useMemo(() => {
    return (overview ?? []).filter((row) => {
      if (statusFilter && row.enrollment.status !== statusFilter) return false;
      if (trainingFilter && row.training?.id !== trainingFilter) return false;
      return true;
    });
  }, [overview, statusFilter, trainingFilter]);

  const stats = useMemo(() => {
    const total = overview?.length ?? 0;
    const completed = overview?.filter((r) => r.enrollment.status === "COMPLETED").length ?? 0;
    const hotSubmitted = overview?.filter((r) => r.hotAssessment).length ?? 0;
    const coldSubmitted = overview?.filter((r) => r.coldAssessment).length ?? 0;
    return { total, completed, hotSubmitted, coldSubmitted };
  }, [overview]);

  const scoreChartData = useMemo(() => {
    const hotRows = (overview ?? []).filter((r) => r.hotAssessment);
    if (hotRows.length === 0) return [];
    const avgTrainer = hotRows.reduce((s, r) => s + (r.hotAssessment?.overallTrainerScore ?? 0), 0) / hotRows.length;
    const avgTraining = hotRows.reduce((s, r) => s + (r.hotAssessment?.overallTrainingScore ?? 0), 0) / hotRows.length;
    return [
      { name: "Avg Trainer Score", value: Number(avgTrainer.toFixed(2)) },
      { name: "Avg Training Score", value: Number(avgTraining.toFixed(2)) },
    ];
  }, [overview]);

  const applicationChartData = useMemo(() => {
    const coldRows = (overview ?? []).filter((r) => r.coldAssessment);
    if (coldRows.length === 0) return [];
    const applied = coldRows.filter((r) => r.coldAssessment?.appliedKnowledge).length;
    const notApplied = coldRows.length - applied;
    return [
      { name: "Applied Knowledge", value: applied },
      { name: "Did Not Apply", value: notApplied },
    ];
  }, [overview]);

  return (
    <div>
      <div className="page-header">
        <h2>Training Dashboard</h2>
        <p className="page-subtitle">Overview of all employees, training progress, and assessment feedback</p>
      </div>

      <div className="grid grid-2" style={{ marginBottom: "16px" }}>
        <div className="stat-clickable card stat" onClick={() => navigate("/knowledge-hub")} style={{ cursor: "pointer" }}>
          <div className="value">📚</div>
          <div className="label">Knowledge Hub</div>
          <div className="stat-link">Home · My Learning · Library →</div>
        </div>
        <div className="stat-clickable card stat" onClick={() => navigate("/create-course")} style={{ cursor: "pointer" }}>
          <div className="value">🛠️</div>
          <div className="label">Create Courses</div>
          <div className="stat-link">My Courses · Drafts · Create New →</div>
        </div>
      </div>

      <div className="card grid grid-4">
        <div className="stat">
          <div className="value">{stats.total}</div>
          <div className="label">Total Enrollments</div>
        </div>
        <div className="stat">
          <div className="value">{stats.completed}</div>
          <div className="label">Completed</div>
        </div>
        <div className="stat stat-clickable" onClick={() => navigate("/hot-assessments")}>
          <div className="value">{stats.hotSubmitted}</div>
          <div className="label">Hot Feedback Submitted</div>
          <div className="stat-link">View Analysis →</div>
        </div>
        <div className="stat stat-clickable" onClick={() => navigate("/cold-assessments")}>
          <div className="value">{stats.coldSubmitted}</div>
          <div className="label">Cold Feedback Submitted</div>
          <div className="stat-link">View Analysis →</div>
        </div>
      </div>

      

      <div className="card">
        <div className="filter-row">
          <div className="form-group">
            <label>Filter by status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="ENROLLED">Enrolled</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="DROPPED">Dropped</option>
            </select>
          </div>
          <div className="form-group">
            <label>Filter by training</label>
            <select value={trainingFilter} onChange={(e) => setTrainingFilter(e.target.value)}>
              <option value="">All trainings</option>
              {trainings?.map((t) => (
                <option key={t.id} value={t.id}>{t.heading}</option>
              ))}
            </select>
          </div>
        </div>

        {isLoading && <p>Loading...</p>}

        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Training</th>
              <th>Status</th>
              <th>Hot Feedback</th>
              <th>Cold Feedback</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.enrollment.id}>
                <td>
                  <div className="employee-cell">
                    <div className="avatar">{row.employee?.name?.charAt(0)}</div>
                    <div>
                      <div className="employee-name">{row.employee?.name}</div>
                      <div className="employee-role">{row.employee?.role}</div>
                    </div>
                  </div>
                </td>
                <td>{row.training?.heading}</td>
                <td>
                  <span className={`badge badge-${row.enrollment.status.toLowerCase()}`}>
                    {statusLabel[row.enrollment.status]}
                  </span>
                </td>
                <td>
                  {row.hotAssessment ? (
                    <button className="link-action" onClick={() => { setModalRow(row); setModalTab("hot"); }}>
                      View Feedback
                    </button>
                  ) : (
                    <span className="muted">Not submitted</span>
                  )}
                </td>
                <td>
                  {row.coldAssessment ? (
                    <button className="link-action" onClick={() => { setModalRow(row); setModalTab("cold"); }}>
                      View Feedback
                    </button>
                  ) : (
                    <span className="muted">Not submitted</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && !isLoading && <p>No enrollments match this filter.</p>}
      </div>

      {modalRow && (
        <AssessmentDetailModal row={modalRow} initialTab={modalTab} onClose={() => setModalRow(null)} />
      )}
    </div>
  );
}
