import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { projectApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { Sprint, SprintTask, TaskStatus } from "../types";

const TEAM_COLOR: Record<string, string> = {
  "Airbus-IT": "#4f46e5",
  "Airbus-CS": "#059669",
  "Thales": "#d97706",
};

const SPRINT_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  ACTIVE: { bg: "#e0e7ff", color: "#3730a3" },
  COMPLETED: { bg: "#dcfce7", color: "#166534" },
  PLANNED: { bg: "#f3f4f6", color: "#6b7280" },
};

const TASK_STATUS_COLOR: Record<string, string> = {
  TODO: "#e5e7eb",
  IN_PROGRESS: "#fde68a",
  DONE: "#6ee7b7",
  BLOCKED: "#fca5a5",
};

const TASK_TYPE_STYLE: Record<string, { bg: string; color: string }> = {
  FEATURE: { bg: "#e0e7ff", color: "#3730a3" },
  BUG: { bg: "#fee2e2", color: "#991b1b" },
  TASK: { bg: "#f3f4f6", color: "#374151" },
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function computeIdealBurndown(startDate: string, endDate: string, totalPoints: number) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  const result: { date: string; ideal: number }[] = [];
  for (let i = 0; i <= totalDays; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split("T")[0];
    const ideal = Math.round(totalPoints * (1 - i / totalDays));
    result.push({ date: dateStr, ideal });
  }
  return result;
}

function buildBurndownData(sprint: Sprint) {
  const ideal = computeIdealBurndown(sprint.startDate, sprint.endDate, sprint.totalStoryPoints);
  const actualMap = Object.fromEntries(
    sprint.burndownActual.map((e) => [e.date, e.remainingPoints])
  );
  return ideal.map((d) => ({
    date: formatDate(d.date),
    ideal: d.ideal,
    actual: actualMap[d.date] ?? null,
  }));
}

function MetricCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="card" style={{ textAlign: "center", padding: "18px 16px" }}>
      <div style={{ fontSize: 28, fontWeight: 800, color: color ?? "#1e2330" }}>{value}</div>
      <div style={{ fontSize: 11.5, color: "#8b8f9a", textTransform: "uppercase", letterSpacing: "0.03em", marginTop: 2 }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function BurndownChart({ sprint }: { sprint: Sprint }) {
  const data = useMemo(() => buildBurndownData(sprint), [sprint]);
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f7" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9ca3af" }} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #eef0f3" }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line
          type="monotone"
          dataKey="ideal"
          name="Ideal"
          stroke="#d1d5db"
          strokeDasharray="5 5"
          dot={false}
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="actual"
          name="Actual"
          stroke="#4f46e5"
          dot={{ r: 3, fill: "#4f46e5" }}
          strokeWidth={2}
          connectNulls={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function VelocityChart({ sprints, teamColor }: { sprints: Sprint[]; teamColor: string }) {
  const data = sprints.map((s) => ({
    name: `S${s.sprintNumber}`,
    Planned: s.totalStoryPoints,
    Completed: s.completedStoryPoints,
  }));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f7" />
        <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#9ca3af" }} />
        <YAxis tick={{ fontSize: 12, fill: "#9ca3af" }} />
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #eef0f3" }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="Planned" fill="#e0e7ff" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Completed" fill={teamColor} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function TaskPieChart({ tasks }: { tasks: SprintTask[] }) {
  const counts = tasks.reduce<Record<string, number>>((acc, t) => {
    acc[t.status] = (acc[t.status] ?? 0) + 1;
    return acc;
  }, {});
  const data = Object.entries(counts).map(([status, count]) => ({ name: status, value: count }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={3}
          dataKey="value"
          label={({ name, value }) => `${name}: ${value}`}
          labelLine={false}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={TASK_STATUS_COLOR[entry.name] ?? "#e5e7eb"} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #eef0f3" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function TaskTable({
  tasks,
  editable = false,
  onStatusChange,
}: {
  tasks: SprintTask[];
  editable?: boolean;
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
}) {
  const TASK_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE", "BLOCKED"];
  return (
    <table>
      <thead>
        <tr>
          <th>Task</th>
          <th>Type</th>
          <th>Assignee</th>
          <th style={{ textAlign: "center" }}>Points</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((t) => {
          const typeStyle = TASK_TYPE_STYLE[t.type] ?? { bg: "#f3f4f6", color: "#374151" };
          return (
            <tr key={t.id}>
              <td style={{ fontWeight: 500, fontSize: 13.5 }}>{t.title}</td>
              <td>
                <span className="pt-badge" style={{ background: typeStyle.bg, color: typeStyle.color, fontSize: 11 }}>
                  {t.type}
                </span>
              </td>
              <td>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div className="avatar small" style={{ width: 26, height: 26, fontSize: 11, borderRadius: 7 }}>
                    {t.assigneeName.charAt(0)}
                  </div>
                  <span style={{ fontSize: 13 }}>{t.assigneeName}</span>
                </div>
              </td>
              <td style={{ textAlign: "center", fontWeight: 700 }}>{t.storyPoints}</td>
              <td>
                {editable ? (
                  <select
                    value={t.status}
                    onChange={(e) => onStatusChange?.(t.id, e.target.value as TaskStatus)}
                    style={{
                      padding: "4px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                      border: "1px solid #dadde3", cursor: "pointer",
                      background: TASK_STATUS_COLOR[t.status] ?? "#e5e7eb",
                    }}
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace("_", " ")}</option>
                    ))}
                  </select>
                ) : (
                  <span
                    className="pt-badge"
                    style={{
                      background: TASK_STATUS_COLOR[t.status] ?? "#e5e7eb",
                      color: t.status === "TODO" ? "#374151" : "#1f2937",
                      fontSize: 11,
                    }}
                  >
                    {t.status.replace("_", " ")}
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { role } = useAuth();
  const isTechLead = role === "TECH_LEAD";
  const queryClient = useQueryClient();

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectApi.getById(projectId!),
    enabled: !!projectId,
  });

  const { data: sprints, isLoading } = useQuery({
    queryKey: ["projectSprints", projectId],
    queryFn: () => projectApi.getSprints(projectId!),
    enabled: !!projectId,
  });

  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null);
  const [editedTasks, setEditedTasks] = useState<Record<string, TaskStatus>>({});
  const [sprintStatusEdit, setSprintStatusEdit] = useState<string | null>(null);

  const sprintSaveMutation = useMutation({
    mutationFn: (sprint: Sprint) => {
      const updatedTasks = sprint.tasks.map((t) => ({
        ...t,
        status: editedTasks[t.id] ?? t.status,
      }));
      const donePoints = updatedTasks
        .filter((t) => t.status === "DONE")
        .reduce((sum, t) => sum + t.storyPoints, 0);
      return projectApi.updateSprint(sprint.id, {
        ...sprint,
        tasks: updatedTasks,
        status: (sprintStatusEdit ?? sprint.status) as Sprint["status"],
        completedStoryPoints: donePoints,
      });
    },
    onSuccess: () => {
      setEditedTasks({});
      setSprintStatusEdit(null);
      queryClient.invalidateQueries({ queryKey: ["projectSprints", projectId] });
      queryClient.invalidateQueries({ queryKey: ["projectOverview"] });
    },
  });

  const activeSprint = useMemo(() => {
    if (!sprints) return null;
    if (selectedSprintId) return sprints.find((s) => s.id === selectedSprintId) ?? null;
    return (
      sprints.find((s) => s.status === "ACTIVE") ??
      (sprints.length > 0 ? sprints[sprints.length - 1] : null)
    );
  }, [sprints, selectedSprintId]);

  const teamColor = project ? (TEAM_COLOR[project.team] ?? "#4f46e5") : "#4f46e5";
  const sprintStatusStyle = activeSprint
    ? (SPRINT_STATUS_STYLE[activeSprint.status] ?? { bg: "#f3f4f6", color: "#6b7280" })
    : null;

  const doneTasks = activeSprint?.tasks.filter((t) => t.status === "DONE").length ?? 0;
  const totalTasks = activeSprint?.tasks.length ?? 0;
  const completionPct = activeSprint
    ? Math.round((activeSprint.completedStoryPoints / (activeSprint.totalStoryPoints || 1)) * 100)
    : 0;

  const avgVelocity = useMemo(() => {
    if (!sprints) return 0;
    const completed = sprints.filter((s) => s.status === "COMPLETED");
    if (completed.length === 0) return 0;
    return Math.round(completed.reduce((sum, s) => sum + s.completedStoryPoints, 0) / completed.length);
  }, [sprints]);

  return (
    <div>
      {/* Back nav */}
      <button
        className="btn-link"
        style={{ color: "#4f46e5", fontSize: 13, fontWeight: 600, marginBottom: 16, padding: 0 }}
        onClick={() => navigate("/project-tracker")}
      >
        ← Back to Project Tracker
      </button>

      {/* Project header */}
      <div className="card" style={{ marginBottom: 20, borderLeft: `4px solid ${teamColor}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>{project?.name ?? "Loading…"}</h2>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              {project && (
                <>
                  <span
                    className="pt-badge"
                    style={{ background: `${teamColor}20`, color: teamColor }}
                  >
                    {project.team}
                  </span>
                  <span
                    className="pt-badge"
                    style={
                      project.status === "ACTIVE"
                        ? { background: "#dcfce7", color: "#166534" }
                        : { background: "#e5e7eb", color: "#374151" }
                    }
                  >
                    {project.status}
                  </span>
                </>
              )}
            </div>
            <p style={{ color: "#6b7280", fontSize: 13.5, margin: 0 }}>{project?.description}</p>
          </div>

          {/* Sprint selector */}
          {sprints && sprints.length > 0 && (
            <div>
              <label style={{ display: "block", fontSize: 11, color: "#8b8f9a", fontWeight: 600, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                Sprint
              </label>
              <select
                value={activeSprint?.id ?? ""}
                onChange={(e) => setSelectedSprintId(e.target.value)}
                style={{ minWidth: 200, padding: "8px 10px", borderRadius: 8, border: "1px solid #dadde3", fontSize: 13 }}
              >
                {sprints.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="card" style={{ textAlign: "center", padding: 60, color: "#8b8f9a" }}>
          Loading sprint data…
        </div>
      ) : !activeSprint ? (
        <div className="card" style={{ textAlign: "center", padding: 60, color: "#8b8f9a" }}>
          No sprint data available.
        </div>
      ) : (
        <>
          {/* Sprint title + status */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>{activeSprint.name}</h3>
            {isTechLead ? (
              <select
                value={sprintStatusEdit ?? activeSprint.status}
                onChange={(e) => setSprintStatusEdit(e.target.value)}
                style={{ padding: "4px 10px", borderRadius: 8, border: "1px solid #dadde3", fontSize: 12, fontWeight: 600 }}
              >
                <option value="PLANNED">PLANNED</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            ) : (
              sprintStatusStyle && (
                <span className="pt-badge" style={{ background: sprintStatusStyle.bg, color: sprintStatusStyle.color }}>
                  {activeSprint.status}
                </span>
              )
            )}
            <span style={{ fontSize: 12, color: "#9ca3af" }}>
              {formatDate(activeSprint.startDate)} – {formatDate(activeSprint.endDate)}
            </span>
            {isTechLead && (
              <button
                className="btn"
                style={{ marginLeft: "auto", padding: "7px 18px", fontSize: 13 }}
                disabled={sprintSaveMutation.isPending}
                onClick={() => sprintSaveMutation.mutate(activeSprint)}
              >
                {sprintSaveMutation.isPending ? "Saving…" : sprintSaveMutation.isSuccess ? "✓ Saved" : "Save Changes"}
              </button>
            )}
          </div>

          {/* Key metrics */}
          <div className="grid grid-4" style={{ marginBottom: 20 }}>
            <MetricCard
              label="Total Story Points"
              value={activeSprint.totalStoryPoints}
              color={teamColor}
            />
            <MetricCard
              label="Completed Points"
              value={activeSprint.completedStoryPoints}
              color="#059669"
            />
            <MetricCard
              label="Sprint Completion"
              value={`${completionPct}%`}
              sub={`${doneTasks}/${totalTasks} tasks done`}
              color={completionPct >= 80 ? "#059669" : completionPct >= 50 ? "#d97706" : "#dc2626"}
            />
            <MetricCard
              label="Avg Velocity"
              value={avgVelocity}
              sub="pts / completed sprint"
              color="#4f46e5"
            />
          </div>

          {/* Charts row 1: burndown + pie */}
          <div className="grid grid-2" style={{ marginBottom: 20 }}>
            <div className="card">
              <h3>Burndown Chart</h3>
              <BurndownChart sprint={activeSprint} />
            </div>
            <div className="card">
              <h3>Task Status Distribution</h3>
              {activeSprint.tasks.length > 0 ? (
                <TaskPieChart tasks={activeSprint.tasks} />
              ) : (
                <div style={{ textAlign: "center", padding: 40, color: "#9ca3af", fontSize: 13 }}>
                  No tasks in this sprint.
                </div>
              )}
              {/* Legend */}
              <div style={{ display: "flex", justifyContent: "center", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
                {Object.entries(TASK_STATUS_COLOR).map(([s, c]) => (
                  <div key={s} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#6b7280" }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: c, display: "inline-block" }} />
                    {s.replace("_", " ")}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sprint velocity (all sprints) */}
          {sprints && sprints.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <h3>Sprint Velocity</h3>
              <p style={{ fontSize: 12, color: "#9ca3af", margin: "-10px 0 16px" }}>
                Planned vs completed story points across all sprints
              </p>
              <VelocityChart sprints={sprints} teamColor={teamColor} />
            </div>
          )}

          {/* Task list */}
          <div className="card">
            <h3 style={{ marginBottom: 16 }}>
              Tasks — {activeSprint.name}
              <span style={{ fontWeight: 400, color: "#8b8f9a", fontSize: 13, marginLeft: 8 }}>
                ({activeSprint.tasks.length} total)
              </span>
            </h3>
            {activeSprint.tasks.length > 0 ? (
              <TaskTable
                tasks={activeSprint.tasks.map((t) => ({
                  ...t,
                  status: (editedTasks[t.id] ?? t.status) as TaskStatus,
                }))}
                editable={isTechLead}
                onStatusChange={(taskId, status) =>
                  setEditedTasks((prev) => ({ ...prev, [taskId]: status }))
                }
              />
            ) : (
              <div style={{ textAlign: "center", padding: 40, color: "#9ca3af", fontSize: 13 }}>
                No tasks found.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
