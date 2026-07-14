import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import KnowledgeHubTabs from "../components/KnowledgeHubTabs";
import { courseLink, useLearningEntries, type LearningEntry } from "./KnowledgeHubHomePage";

function LearningCard({ entry, done }: { entry: LearningEntry; done?: boolean }) {
  return (
    <Link className="pt-project-card" to={courseLink(entry.course)}>
      <div
        className="pt-card-accent"
        style={{ background: done ? "linear-gradient(180deg, #10b981, #059669)" : "linear-gradient(180deg, #4f46e5, #7c3aed)" }}
      />
      <div className="pt-card-body">
        <div className="pt-card-header">
          <div className="pt-card-title">{entry.course.title}</div>
          <div className="pt-card-arrow">{done ? "✓" : "→"}</div>
        </div>
        <div className="pt-progress-bar">
          <div className="pt-progress-fill" style={{ width: `${entry.pct}%` }} />
        </div>
        <p className="pt-progress-label">
          {entry.passed} of {entry.total} modules passed ({entry.pct}%)
          {entry.lastActivityAt && ` · last activity ${new Date(entry.lastActivityAt).toLocaleDateString()}`}
        </p>
      </div>
    </Link>
  );
}

export default function MyLearningPage() {
  const { role, employee } = useAuth();
  const userId = role === "ADMIN" ? "admin" : employee?.id ?? "";

  const { isLoading, inProgress, completed, entries } = useLearningEntries(userId);

  return (
    <div>
      <div className="page-header">
        <h2>My Learning</h2>
        <p className="page-subtitle">Courses you've started, and what you've already finished.</p>
      </div>

      <KnowledgeHubTabs />

      {isLoading && <p>Loading...</p>}

      {!isLoading && entries.length === 0 && (
        <div className="card">
          <p className="muted">
            You haven't started any courses yet. Browse the{" "}
            <Link className="link-action" to="/knowledge-hub/library">Library</Link> to get going.
          </p>
        </div>
      )}

      {inProgress.length > 0 && (
        <>
          <h3 style={{ margin: "8px 0 12px" }}>In progress</h3>
          <div className="pt-projects-grid">
            {inProgress.map((entry) => (
              <LearningCard key={entry.course.id} entry={entry} />
            ))}
          </div>
        </>
      )}

      {completed.length > 0 && (
        <>
          <h3 style={{ margin: "24px 0 12px" }}>Completed</h3>
          <div className="pt-projects-grid">
            {completed.map((entry) => (
              <LearningCard key={entry.course.id} entry={entry} done />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
