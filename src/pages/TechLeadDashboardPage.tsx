import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { projectApi, timesheetApi, reportsApi } from "../api/client";

const NOW = new Date();

export default function TechLeadDashboardPage() {
  const { employee } = useAuth();
  const navigate = useNavigate();
  const team = employee?.team ?? "";

  const { data: overviews } = useQuery({
    queryKey: ["projectOverview", team],
    queryFn: () => projectApi.getOverview(team),
    enabled: !!team,
  });

  const { data: timesheets } = useQuery({
    queryKey: ["timesheetOverview", NOW.getFullYear(), NOW.getMonth() + 1, team],
    queryFn: () => timesheetApi.getOverview(NOW.getFullYear(), NOW.getMonth() + 1, team),
    enabled: !!team,
  });

  const { data: trainingRows } = useQuery({
    queryKey: ["adminOverview"],
    queryFn: reportsApi.getOverview,
  });

  const teamTrainings = (trainingRows ?? []).filter((r) => r.employee.team === team);
  const activeProjects = (overviews ?? []).filter((o) => o.project.status === "ACTIVE").length;
  const activeSprints = (overviews ?? []).filter((o) => o.currentSprint?.status === "ACTIVE").length;
  const membersLogged = (timesheets ?? []).filter((r) => r.timesheet !== null).length;
  const totalMembers = timesheets?.length ?? 0;
  const completedTrainings = teamTrainings.filter((r) => r.enrollment.status === "COMPLETED").length;

  return (
    <div>
      <div className="page-header">
        <h2>{team} — Tech Lead Dashboard</h2>
        <p className="page-subtitle">
          Welcome, {employee?.name}. Overview of your team's activity.
        </p>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 16 }}>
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

      {/* Stats */}
      <div className="card grid grid-4" style={{ marginBottom: 20 }}>
        <div className="stat stat-clickable" onClick={() => navigate("/project-tracker")}>
          <div className="value" style={{ color: "#4f46e5" }}>{activeProjects}</div>
          <div className="label">Active Projects</div>
          <div className="stat-link">View Projects →</div>
        </div>
        <div className="stat stat-clickable" onClick={() => navigate("/project-tracker")}>
          <div className="value" style={{ color: "#059669" }}>{activeSprints}</div>
          <div className="label">Active Sprints</div>
          <div className="stat-link">View Sprints →</div>
        </div>
        <div className="stat stat-clickable" onClick={() => navigate("/tl/timesheet")}>
          <div className="value" style={{ color: "#d97706" }}>
            {membersLogged}/{totalMembers}
          </div>
          <div className="label">Timesheets Filed</div>
          <div className="stat-link">Manage Timesheets →</div>
        </div>
        <div className="stat stat-clickable" onClick={() => navigate("/tl/trainings")}>
          <div className="value" style={{ color: "#7c3aed" }}>{completedTrainings}</div>
          <div className="label">Trainings Completed</div>
          <div className="stat-link">View Trainings →</div>
        </div>
      </div>

      {/* Project snapshot */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 16 }}>Projects at a Glance</h3>
        {!overviews || overviews.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: 13 }}>No projects found for your team.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Current Sprint</th>
                <th>Sprint Progress</th>
                <th>Sprints</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {overviews.map((o) => {
                const pct = o.currentSprint
                  ? Math.round((o.currentSprint.completedStoryPoints / (o.currentSprint.totalStoryPoints || 1)) * 100)
                  : 0;
                return (
                  <tr key={o.project.id}>
                    <td style={{ fontWeight: 600 }}>{o.project.name}</td>
                    <td>
                      <span className="pt-badge" style={
                        o.project.status === "ACTIVE"
                          ? { background: "#dcfce7", color: "#166534" }
                          : { background: "#e5e7eb", color: "#374151" }
                      }>
                        {o.project.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 13 }}>{o.currentSprint?.name ?? "—"}</td>
                    <td style={{ minWidth: 140 }}>
                      <div className="pt-progress-bar" style={{ marginBottom: 2 }}>
                        <div className="pt-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span style={{ fontSize: 11, color: "#9ca3af" }}>{pct}%</span>
                    </td>
                    <td style={{ fontSize: 13, color: "#6b7280" }}>
                      {o.completedSprints}/{o.totalSprints}
                    </td>
                    <td>
                      <button
                        className="link-action"
                        onClick={() => navigate(`/project-tracker/${o.project.id}`)}
                      >
                        Manage →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Team members */}
      <div className="card">
        <h3 style={{ marginBottom: 16 }}>
          Team Members
          <span style={{ fontWeight: 400, fontSize: 13, color: "#9ca3af", marginLeft: 8 }}>
            {totalMembers} members
          </span>
        </h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Timesheet (this month)</th>
            </tr>
          </thead>
          <tbody>
            {(timesheets ?? []).map((row) => (
              <tr key={row.employee.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="avatar small">{row.employee.name.charAt(0)}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{row.employee.name}</div>
                      {row.employee.systemRole === "TECH_LEAD" && (
                        <div style={{ fontSize: 11, color: "#4f46e5", fontWeight: 600 }}>Tech Lead</div>
                      )}
                    </div>
                  </div>
                </td>
                <td style={{ fontSize: 13, color: "#6b7280" }}>{row.employee.role}</td>
                <td>
                  {row.timesheet ? (
                    <span className="pt-badge" style={{ background: "#dcfce7", color: "#166534" }}>
                      Submitted
                    </span>
                  ) : (
                    <span className="pt-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
                      Pending
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
