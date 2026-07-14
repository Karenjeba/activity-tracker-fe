import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { teamsApi } from "../api/client";
import KnowledgeHubTabs from "../components/KnowledgeHubTabs";

export default function KnowledgeHubTeamsPage() {
  const { employee } = useAuth();

  const { data: teams, isLoading } = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.getAll(),
  });

  function canAccessTeam(teamId: string): boolean {
    if (!employee?.team) return true; // admin has no employee record — full access
    return employee.team === teamId;
  }

  return (
    <div>
      <div className="page-header">
        <h2>Library</h2>
        <p className="page-subtitle">Select a team to browse its courses.</p>
      </div>

      <KnowledgeHubTabs />

      {isLoading && <p>Loading...</p>}

      <div className="pt-projects-grid">
        {teams?.map((team) => {
          const accessible = canAccessTeam(team.id);
          const cardBody = (
            <>
              <div className="pt-card-accent" style={{ background: "linear-gradient(180deg, #4f46e5, #7c3aed)" }} />
              <div className="pt-card-body">
                <div className="pt-card-header">
                  <div className="pt-card-title">{team.name}</div>
                  <div className="pt-card-arrow">{accessible ? "→" : "🔒"}</div>
                </div>
                <p className="pt-card-desc">
                  {accessible ? "Courses, modules and quizzes for this team." : "You don't have access to this team's content."}
                </p>
              </div>
            </>
          );

          return accessible ? (
            <Link key={team.id} className="pt-project-card" to={`/knowledge-hub/library/${team.id}`}>
              {cardBody}
            </Link>
          ) : (
            <div key={team.id} className="pt-project-card pt-project-card-locked">
              {cardBody}
            </div>
          );
        })}
      </div>
    </div>
  );
}
