import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { adminCourseApi } from "../api/client";
import CreateCourseTabs, { useAuthoredCoursesFilter } from "../components/CreateCourseTabs";
import { deleteCourseWithConfirm } from "../components/deleteCourse";

export default function CourseDraftsPage() {
  const createdBy = useAuthoredCoursesFilter();
  const queryClient = useQueryClient();

  const { data: courses, isLoading } = useQuery({
    queryKey: ["authored-courses", createdBy ?? "all"],
    queryFn: () => adminCourseApi.list(createdBy),
  });

  const deleteCourse = useMutation({
    mutationFn: ({ courseId, force }: { courseId: string; force: boolean }) =>
      adminCourseApi.delete(courseId, force),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["authored-courses"] }),
  });

  const drafts = courses?.filter((c) => c.status === "DRAFT") ?? [];

  return (
    <div>
      <div className="page-header">
        <h2>Drafts</h2>
        <p className="page-subtitle">Generated courses awaiting review — organize modules, then publish.</p>
      </div>

      <CreateCourseTabs />

      {isLoading && <p>Loading...</p>}

      {!isLoading && drafts.length === 0 && (
        <div className="card">
          <p className="muted">
            No drafts right now. <Link className="link-action" to="/create-course/new">Create a new course</Link> and
            AI-generated modules will land here for review.
          </p>
        </div>
      )}

      <div className="pt-projects-grid">
        {drafts.map((course) => {
          const pct = course.moduleCount > 0 ? Math.round((course.publishedModuleCount / course.moduleCount) * 100) : 0;
          const needsContent = course.moduleCount === 0;
          return (
            <Link
              key={course.id}
              className="pt-project-card"
              to={needsContent ? `/create-course/new/${course.id}` : `/create-course/drafts/${course.id}`}
            >
              <div className="pt-card-accent" style={{ background: "linear-gradient(180deg, #f59e0b, #f97316)" }} />
              <div className="pt-card-body">
                <div className="pt-card-header">
                  <div className="pt-card-title">{course.title}</div>
                  <span className="pt-badge" style={{ background: "#fef3c7", color: "#92400e" }}>Draft</span>
                  <button
                    className="btn-link"
                    title="Delete course"
                    disabled={deleteCourse.isPending}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      deleteCourseWithConfirm(course.title, deleteCourse.mutateAsync, course.id);
                    }}
                  >
                    🗑️
                  </button>
                </div>
                <p className="pt-card-desc">
                  {course.team ? `Team: ${course.team} · ` : ""}
                  {course.moduleCount} module{course.moduleCount !== 1 ? "s" : ""} · {course.lessonCount} lesson
                  {course.lessonCount !== 1 ? "s" : ""}
                </p>
                {needsContent ? (
                  <p className="pt-progress-label">No content generated yet — continue setup →</p>
                ) : (
                  <>
                    <div className="pt-progress-bar">
                      <div className="pt-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="pt-progress-label">
                      {course.publishedModuleCount} of {course.moduleCount} modules published — organize & publish →
                    </p>
                  </>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
