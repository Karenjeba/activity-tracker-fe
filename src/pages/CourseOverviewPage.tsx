import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { courseApi, moduleApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";

const statusLabel: Record<string, string> = {
  LOCKED: "🔒 Locked",
  IN_PROGRESS: "▶ In Progress",
  PASSED: "✓ Passed",
};

export default function CourseOverviewPage() {
  const { role, employee } = useAuth();
  const { teamId, courseId } = useParams<{ teamId: string; courseId: string }>();
  const userId = role === "ADMIN" ? "admin" : employee?.id ?? "";

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", courseId, userId],
    queryFn: () => courseApi.get(courseId!, userId),
    enabled: !!userId && !!courseId,
  });

  const passedCount = course?.modules.filter((m) => m.status === "PASSED").length ?? 0;
  const totalCount = course?.modules.length ?? 0;
  const progressPct = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  const scoredModules = course?.modules.filter((m) => m.bestScore != null) ?? [];
  const overallScorePct =
    scoredModules.length > 0
      ? Math.round((scoredModules.reduce((sum, m) => sum + (m.bestScore ?? 0), 0) / scoredModules.length) * 100)
      : null;

  return (
    <div>
      <div className="page-header">
        <p className="page-subtitle">
          <Link className="link-action" to={`/knowledge-hub/library/${teamId}`}>← Back to courses</Link>
        </p>
        <h2>{course?.title ?? "Course"}</h2>
        <p className="page-subtitle">Complete each module to unlock the next.</p>
      </div>

      {isLoading && <p>Loading...</p>}

      {course && (
        <div className="card">
          <p>
            {passedCount} of {totalCount} modules completed ({progressPct}%)
          </p>
          {overallScorePct != null && (
            <p className="muted">Overall course score: {overallScorePct}%</p>
          )}
        </div>
      )}

      <div className="grid grid-3">
        {course?.modules.map((module) => {
          const locked = module.status === "LOCKED";
          return (
            <div className="card" key={module.id}>
              <h3>{module.title}</h3>
              <p className={`badge`}>{statusLabel[module.status]}</p>
              {module.bestScore != null && <p className="muted">Best score: {Math.round(module.bestScore * 100)}%</p>}
              {locked ? (
                <span className="muted">Complete the previous module to unlock</span>
              ) : (
                <>
                  <ModuleFirstLessonLink moduleId={module.id} userId={userId} />
                  <Link className="link-action" to={`/knowledge-hub/quiz/${module.id}`} style={{ marginLeft: "1rem" }}>
                    Take quiz →
                  </Link>
                </>
              )}
            </div>
          );
        })}
      </div>

      {course && course.modules.length === 0 && <p>No modules available yet.</p>}
    </div>
  );
}

function ModuleFirstLessonLink({ moduleId, userId }: { moduleId: string; userId: string }) {
  const { data: lessons } = useQuery({
    queryKey: ["module-lessons", moduleId, userId],
    queryFn: () => moduleApi.getLessons(moduleId, userId),
    enabled: !!userId,
  });

  const firstLesson = lessons?.[0];
  if (!firstLesson) return null;

  return (
    <Link className="link-action" to={`/knowledge-hub/lesson/${firstLesson.id}`}>
      Start module →
    </Link>
  );
}
