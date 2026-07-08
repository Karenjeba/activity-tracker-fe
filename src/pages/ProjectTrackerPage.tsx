import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { projectApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { ProjectOverview } from "../types";

const TEAMS = ["All", "Airbus-IT", "Airbus-CS", "Thales"];

const TEAM_COLOR: Record<string, string> = {
  "Airbus-IT": "#4f46e5",
  "Airbus-CS": "#059669",
  "Thales": "#d97706",
};

const TEAM_BG: Record<string, string> = {
  "Airbus-IT": "#e0e7ff",
  "Airbus-CS": "#d1fae5",
  "Thales": "#fef3c7",
};

const PROJECT_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  ACTIVE: { bg: "#dcfce7", color: "#166534" },
  COMPLETED: { bg: "#e5e7eb", color: "#374151" },
  ON_HOLD: { bg: "#fef3c7", color: "#92400e" },
};

const SPRINT_STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  ACTIVE: { bg: "#e0e7ff", color: "#3730a3" },
  COMPLETED: { bg: "#dcfce7", color: "#166534" },
  PLANNED: { bg: "#f3f4f6", color: "#6b7280" },
};

function SprintProgress({ completed, total }: { completed: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  return (
    <div>
      <div className="pt-progress-bar">
        <div className="pt-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="pt-progress-label">
        {completed} / {total} sprints completed ({pct}%)
      </div>
    </div>
  );
}

function MemberAvatars({ members }: { members: ProjectOverview["members"] }) {
  return (
    <div className="pt-avatars">
      {members.slice(0, 5).map((m) => (
        <div key={m.id} className="pt-avatar" title={m.name}>
          {m.name.charAt(0)}
        </div>
      ))}
      {members.length > 5 && (
        <div className="pt-avatar pt-avatar-more">+{members.length - 5}</div>
      )}
    </div>
  );
}

function ProjectCard({ overview }: { overview: ProjectOverview }) {
  const navigate = useNavigate();
  const { project, members, currentSprint, totalSprints, completedSprints } = overview;
  const teamColor = TEAM_COLOR[project.team] ?? "#6b7280";
  const teamBg = TEAM_BG[project.team] ?? "#f3f4f6";
  const statusStyle = PROJECT_STATUS_STYLE[project.status] ?? { bg: "#f3f4f6", color: "#6b7280" };
  const sprintStyle = currentSprint
    ? SPRINT_STATUS_STYLE[currentSprint.status] ?? { bg: "#f3f4f6", color: "#6b7280" }
    : null;

  const sprintPct = currentSprint
    ? Math.round((currentSprint.completedStoryPoints / (currentSprint.totalStoryPoints || 1)) * 100)
    : 0;

  return (
    <div className="pt-project-card" onClick={() => navigate(`/project-tracker/${project.id}`)}>
      <div className="pt-card-accent" style={{ background: teamColor }} />
      <div className="pt-card-body">
        <div className="pt-card-header">
          <div>
            <div className="pt-card-title">{project.name}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <span
                className="pt-badge"
                style={{ background: teamBg, color: teamColor }}
              >
                {project.team}
              </span>
              <span
                className="pt-badge"
                style={{ background: statusStyle.bg, color: statusStyle.color }}
              >
                {project.status}
              </span>
            </div>
          </div>
          <div className="pt-card-arrow">→</div>
        </div>

        <p className="pt-card-desc">{project.description}</p>

        <div className="pt-section-label">Sprint Progress</div>
        <SprintProgress completed={completedSprints} total={totalSprints} />

        {currentSprint && (
          <div className="pt-current-sprint">
            <div className="pt-section-label" style={{ marginTop: 14 }}>Current Sprint</div>
            <div className="pt-sprint-row">
              <span className="pt-sprint-name">{currentSprint.name}</span>
              <span
                className="pt-badge"
                style={sprintStyle ? { background: sprintStyle.bg, color: sprintStyle.color } : {}}
              >
                {currentSprint.status}
              </span>
            </div>
            <div className="pt-sprint-meta">
              {currentSprint.completedStoryPoints} / {currentSprint.totalStoryPoints} pts &bull;{" "}
              {sprintPct}% complete
            </div>
            <div className="pt-sprint-bar">
              <div
                className="pt-sprint-fill"
                style={{ width: `${sprintPct}%`, background: teamColor }}
              />
            </div>
          </div>
        )}

        <div className="pt-card-footer">
          <MemberAvatars members={members} />
          <div className="pt-member-count">{members.length} member{members.length !== 1 ? "s" : ""}</div>
        </div>
      </div>
    </div>
  );
}

export default function ProjectTrackerPage() {
  const { role, employee } = useAuth();
  const isTechLead = role === "TECH_LEAD";
  const techLeadTeam = employee?.team ?? "";

  const [activeTeam, setActiveTeam] = useState(isTechLead ? techLeadTeam : "All");

  const { data: overviews, isLoading } = useQuery({
    queryKey: ["projectOverview", isTechLead ? techLeadTeam : null],
    queryFn: () => projectApi.getOverview(isTechLead ? techLeadTeam : undefined),
  });

  const filtered =
    isTechLead || activeTeam === "All"
      ? overviews ?? []
      : (overviews ?? []).filter((o) => o.project.team === activeTeam);

  const teamCounts = TEAMS.slice(1).reduce<Record<string, number>>((acc, t) => {
    acc[t] = (overviews ?? []).filter((o) => o.project.team === t).length;
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header">
        <h2>Project Dashboard</h2>
        <p className="page-subtitle">Sprint-level progress across all teams and projects</p>
      </div>

      {/* Summary bar */}
      <div className="card grid grid-4" style={{ marginBottom: 20 }}>
        {TEAMS.slice(1).map((team) => (
          <div key={team} className="stat" style={{ cursor: "pointer" }} onClick={() => setActiveTeam(team)}>
            <div className="value" style={{ color: TEAM_COLOR[team] }}>
              {teamCounts[team] ?? 0}
            </div>
            <div className="label">{team}</div>
          </div>
        ))}
        <div className="stat">
          <div className="value">{overviews?.length ?? 0}</div>
          <div className="label">Total Projects</div>
        </div>
      </div>

      {/* Team tabs — admin only */}
      {!isTechLead && (
      <div className="pt-tabs">
        {TEAMS.map((t) => (
          <button
            key={t}
            className={`pt-tab${activeTeam === t ? " pt-tab-active" : ""}`}
            style={
              activeTeam === t && t !== "All"
                ? { borderBottomColor: TEAM_COLOR[t], color: TEAM_COLOR[t] }
                : {}
            }
            onClick={() => setActiveTeam(t)}
          >
            {t !== "All" && (
              <span
                className="pt-tab-dot"
                style={{ background: TEAM_COLOR[t] ?? "#6b7280" }}
              />
            )}
            {t}
            {t !== "All" && (
              <span className="pt-tab-count">{teamCounts[t] ?? 0}</span>
            )}
          </button>
        ))}
      </div>
      )}

      {isLoading ? (
        <div className="card" style={{ textAlign: "center", padding: 60, color: "#8b8f9a" }}>
          Loading projects…
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 60, color: "#8b8f9a" }}>
          No projects found for this team.
        </div>
      ) : (
        <div className="pt-projects-grid">
          {filtered.map((ov) => (
            <ProjectCard key={ov.project.id} overview={ov} />
          ))}
        </div>
      )}
    </div>
  );
}
