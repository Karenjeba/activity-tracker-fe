import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { reportsApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";

const statusLabel: Record<string, string> = {
  ENROLLED: "Enrolled",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  DROPPED: "Dropped",
};

export default function EmployeeDashboardPage() {
  const { employee } = useAuth();

  const { data: history, isLoading } = useQuery({
    queryKey: ["employee-history", employee?.id],
    queryFn: () => reportsApi.getEmployeeHistory(employee!.id),
    enabled: !!employee,
  });

  const completedCount = history?.filter((h) => h.enrollment.status === "COMPLETED").length ?? 0;
  const pendingHot = history?.filter((h) => h.enrollment.status === "COMPLETED" && !h.hotAssessment).length ?? 0;
  const pendingCold = history?.filter((h) => h.enrollment.status === "COMPLETED" && !h.coldAssessment).length ?? 0;

  return (
    <div>
      <div className="page-header">
        <h2>My Trainings</h2>
        <p className="page-subtitle">Welcome back, {employee?.name}</p>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
        <Link className="stat-clickable card stat" to="/knowledge-hub" style={{ textDecoration: "none" }}>
          <div className="value">📚</div>
          <div className="label">Knowledge Hub</div>
          <div className="stat-link">Home · My Learning · Library →</div>
        </Link>
        <Link className="stat-clickable card stat" to="/knowledge-hub/my-learning" style={{ textDecoration: "none" }}>
          <div className="value">🎯</div>
          <div className="label">My Learning</div>
          <div className="stat-link">Resume your courses →</div>
        </Link>
      </div>

      <div className="card grid grid-3">
        <div className="stat">
          <div className="value">{history?.length ?? 0}</div>
          <div className="label">Total Enrollments</div>
        </div>
        <div className="stat">
          <div className="value">{completedCount}</div>
          <div className="label">Completed</div>
        </div>
        <div className="stat">
          <div className="value">{pendingHot + pendingCold}</div>
          <div className="label">Feedback Pending</div>
        </div>
      </div>

      <div className="card">
        {isLoading && <p>Loading...</p>}
        <table>
          <thead>
            <tr>
              <th>Training</th>
              <th>Status</th>
              <th>Hot Assessment</th>
              <th>Cold Assessment</th>
            </tr>
          </thead>
          <tbody>
            {history?.map((h) => (
              <tr key={h.enrollment.id}>
                <td>
                  <div className="training-cell">
                    <span>{h.training?.heading}</span>
                    <a href={h.training?.url} target="_blank" rel="noreferrer" className="link-small">
                      Open course →
                    </a>
                  </div>
                </td>
                <td>
                  <span className={`badge badge-${h.enrollment.status.toLowerCase()}`}>
                    {statusLabel[h.enrollment.status]}
                  </span>
                </td>
                <td>
                  {h.enrollment.status !== "COMPLETED" ? (
                    <span className="muted">Available after completion</span>
                  ) : h.hotAssessment ? (
                    <span className="badge badge-completed">✓ Submitted</span>
                  ) : (
                    <Link className="link-action" to={`/enrollments/${h.enrollment.id}/hot-assessment`}>
                      Fill Form
                    </Link>
                  )}
                </td>
                <td>
                  {h.enrollment.status !== "COMPLETED" ? (
                    <span className="muted">Available after completion</span>
                  ) : h.coldAssessment ? (
                    <span className="badge badge-completed">✓ Submitted</span>
                  ) : (
                    <Link className="link-action" to={`/enrollments/${h.enrollment.id}/cold-assessment`}>
                      Fill Form
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {history?.length === 0 && <p>No trainings assigned yet.</p>}
      </div>
    </div>
  );
}
