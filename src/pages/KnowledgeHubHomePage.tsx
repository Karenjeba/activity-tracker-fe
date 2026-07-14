import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { courseApi, progressApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import KnowledgeHubTabs from "../components/KnowledgeHubTabs";
import type { CourseSummary, UserProgress } from "../types";

export interface LearningEntry {
  course: CourseSummary;
  passed: number;
  total: number;
  pct: number;
  lastActivityAt: string | null;
}

/** Joins the user's progress records with the courses they can access. */
export function useLearningEntries(userId: string) {
  const { data: courses } = useQuery({
    queryKey: ["courses", "all", userId],
    queryFn: () => courseApi.list(userId),
    enabled: !!userId,
  });

  const { data: progressList, isLoading } = useQuery({
    queryKey: ["progress-list", userId],
    queryFn: () => progressApi.listForUser(userId),
    enabled: !!userId,
  });

  const entries: LearningEntry[] = (progressList ?? [])
    .map((progress: UserProgress) => {
      const course = courses?.find((c) => c.id === progress.courseId);
      if (!course) return null;
      const total = progress.moduleProgress.length;
      const passed = progress.moduleProgress.filter((mp) => mp.status === "PASSED").length;
      return {
        course,
        passed,
        total,
        pct: total > 0 ? Math.round((passed / total) * 100) : 0,
        lastActivityAt: progress.lastActivityAt,
      };
    })
    .filter((e): e is LearningEntry => e !== null)
    .sort((a, b) => (b.lastActivityAt ?? "").localeCompare(a.lastActivityAt ?? ""));

  return {
    entries,
    isLoading: isLoading || (!!progressList?.length && !courses),
    inProgress: entries.filter((e) => e.total === 0 || e.passed < e.total),
    completed: entries.filter((e) => e.total > 0 && e.passed === e.total),
  };
}

export function courseLink(course: CourseSummary): string {
  return course.team ? `/knowledge-hub/library/${course.team}/courses/${course.id}` : "/knowledge-hub/library";
}

export default function KnowledgeHubHomePage() {
  const { role, employee } = useAuth();
  const userId = role === "ADMIN" ? "admin" : employee?.id ?? "";
  const firstName = role === "ADMIN" ? "Admin" : employee?.name?.split(" ")[0] ?? "";

  const { entries, inProgress, completed } = useLearningEntries(userId);
  const modulesPassed = entries.reduce((sum, e) => sum + e.passed, 0);

  return (
    <div>
      <div className="page-header">
        <h2>Knowledge Hub</h2>
        <p className="page-subtitle">Welcome back{firstName ? `, ${firstName}` : ""} — pick up where you left off.</p>
      </div>

      <KnowledgeHubTabs />

      <div className="grid grid-3">
        <div className="card stat">
          <div className="value">{entries.length}</div>
          <div className="label">Courses started</div>
        </div>
        <div className="card stat">
          <div className="value">{modulesPassed}</div>
          <div className="label">Modules passed</div>
        </div>
        <div className="card stat">
          <div className="value">{completed.length}</div>
          <div className="label">Courses completed</div>
        </div>
      </div>

      <h3 style={{ margin: "24px 0 12px" }}>Continue learning</h3>
      {inProgress.length === 0 ? (
        <div className="card">
          <p className="muted">
            Nothing in progress yet. Head to the <Link className="link-action" to="/knowledge-hub/library">Library</Link>{" "}
            to start a course.
          </p>
        </div>
      ) : (
        <div className="pt-projects-grid">
          {inProgress.slice(0, 4).map((entry) => (
            <Link key={entry.course.id} className="pt-project-card" to={courseLink(entry.course)}>
              <div className="pt-card-accent" style={{ background: "linear-gradient(180deg, #4f46e5, #7c3aed)" }} />
              <div className="pt-card-body">
                <div className="pt-card-header">
                  <div className="pt-card-title">{entry.course.title}</div>
                  <div className="pt-card-arrow">→</div>
                </div>
                <div className="pt-progress-bar">
                  <div className="pt-progress-fill" style={{ width: `${entry.pct}%` }} />
                </div>
                <p className="pt-progress-label">
                  {entry.passed} of {entry.total} modules passed ({entry.pct}%)
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <h3 style={{ margin: "24px 0 12px" }}>Explore</h3>
      <div className="pt-projects-grid">
        <Link className="pt-project-card" to="/knowledge-hub/my-learning">
          <div className="pt-card-accent" style={{ background: "linear-gradient(180deg, #0ea5e9, #6366f1)" }} />
          <div className="pt-card-body">
            <div className="pt-card-header">
              <div className="pt-card-title">🎯 My Learning</div>
              <div className="pt-card-arrow">→</div>
            </div>
            <p className="pt-card-desc">All your courses in one place — progress, scores and what's next.</p>
          </div>
        </Link>
        <Link className="pt-project-card" to="/knowledge-hub/library">
          <div className="pt-card-accent" style={{ background: "linear-gradient(180deg, #10b981, #0ea5e9)" }} />
          <div className="pt-card-body">
            <div className="pt-card-header">
              <div className="pt-card-title">📚 Library</div>
              <div className="pt-card-arrow">→</div>
            </div>
            <p className="pt-card-desc">Browse every course available to your team and start something new.</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
