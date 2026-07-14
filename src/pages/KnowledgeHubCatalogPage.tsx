import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { courseApi, teamsApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import KnowledgeHubTabs from "../components/KnowledgeHubTabs";

export default function KnowledgeHubCatalogPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const { role, employee } = useAuth();
  const userId = role === "ADMIN" ? "admin" : employee?.id ?? "";

  const { data: teams } = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.getAll(),
  });
  const team = teams?.find((t) => t.id === teamId);

  const { data: courses, isLoading, error } = useQuery({
    queryKey: ["courses", teamId, userId],
    queryFn: () => courseApi.list(userId, teamId),
    enabled: !!teamId && !!userId,
  });

  const forbidden = error && typeof error === "object" && "response" in error
    && (error as { response?: { status?: number } }).response?.status === 403;

  return (
    <div>
      <div className="page-header">
        <p className="page-subtitle">
          <Link className="link-action" to="/knowledge-hub/library">← All teams</Link>
        </p>
        <h2>{team?.name ?? teamId} Courses</h2>
        <p className="page-subtitle">Pick a course to see its modules.</p>
      </div>

      <KnowledgeHubTabs />

      {isLoading && <p>Loading...</p>}
      {forbidden && <p>You don't have access to this team's courses.</p>}

      <div className="pt-projects-grid">
        {courses?.map((course) => (
          <Link key={course.id} className="pt-project-card" to={`/knowledge-hub/library/${teamId}/courses/${course.id}`}>
            <div className="pt-card-accent" style={{ background: "linear-gradient(180deg, #4f46e5, #7c3aed)" }} />
            <div className="pt-card-body">
              <div className="pt-card-header">
                <div className="pt-card-title">{course.title}</div>
                <div className="pt-card-arrow">→</div>
              </div>
              <p className="pt-card-desc">Modules with quizzes covering this course's content.</p>
            </div>
          </Link>
        ))}
      </div>

      {courses?.length === 0 && <p>No courses available for this team yet.</p>}
    </div>
  );
}
