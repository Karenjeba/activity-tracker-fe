import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { adminCourseApi } from "../api/client";
import CreateCourseTabs, { useAuthoredCoursesFilter } from "../components/CreateCourseTabs";
import { deleteCourseWithConfirm } from "../components/deleteCourse";

export default function MyCoursesPage() {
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

  const published = courses?.filter((c) => c.status === "PUBLISHED") ?? [];
  const draftCount = courses?.filter((c) => c.status === "DRAFT").length ?? 0;

  return (
    <div>
      <div className="page-header">
        <h2>Create Courses</h2>
        <p className="page-subtitle">Courses you've published, ready for learners in the Knowledge Hub.</p>
      </div>

      <CreateCourseTabs />

      {isLoading && <p>Loading...</p>}

      {!isLoading && published.length === 0 && (
        <div className="card">
          <p className="muted">
            No published courses yet.
            {draftCount > 0 ? (
              <> You have {draftCount} draft{draftCount > 1 ? "s" : ""} waiting in{" "}
                <Link className="link-action" to="/create-course/drafts">Drafts</Link>.</>
            ) : (
              <> Start with <Link className="link-action" to="/create-course/new">Create New</Link>.</>
            )}
          </p>
        </div>
      )}

      <div className="pt-projects-grid">
        {published.map((course) => (
          <div key={course.id} className="pt-project-card" style={{ cursor: "default" }}>
            <div className="pt-card-accent" style={{ background: "linear-gradient(180deg, #10b981, #059669)" }} />
            <div className="pt-card-body">
              <div className="pt-card-header">
                <div className="pt-card-title">{course.title}</div>
                <span className="pt-badge" style={{ background: "#dcfce7", color: "#166534" }}>Published</span>
                <button
                  className="btn-link"
                  title="Delete course"
                  disabled={deleteCourse.isPending}
                  onClick={() => deleteCourseWithConfirm(course.title, deleteCourse.mutateAsync, course.id)}
                >
                  🗑️
                </button>
              </div>
              <p className="pt-card-desc">
                {course.team ? `Team: ${course.team} · ` : ""}
                {course.moduleCount} module{course.moduleCount !== 1 ? "s" : ""} · {course.lessonCount} lesson
                {course.lessonCount !== 1 ? "s" : ""}
              </p>
              {course.team && (
                <Link className="link-action" to={`/knowledge-hub/library/${course.team}/courses/${course.id}`}>
                  View in Knowledge Hub →
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
