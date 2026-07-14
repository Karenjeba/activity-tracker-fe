import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { adminCourseApi, adminModuleReviewApi } from "../api/client";
import CreateCourseTabs, { useAuthoredCoursesFilter } from "../components/CreateCourseTabs";
import type { OnboardingModule } from "../types";

export default function CoursePreviewPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const createdBy = useAuthoredCoursesFilter();

  const { data: courses } = useQuery({
    queryKey: ["authored-courses", createdBy ?? "all"],
    queryFn: () => adminCourseApi.list(createdBy),
  });
  const course = courses?.find((c) => c.id === courseId);

  const { data: modules, isLoading } = useQuery({
    queryKey: ["course-modules", courseId],
    queryFn: () => adminCourseApi.getModules(courseId!),
    enabled: !!courseId,
  });

  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const activeModule = modules?.find((m) => m.id === activeModuleId) ?? null;

  return (
    <div>
      <div className="page-header">
        <p className="page-subtitle">
          <Link className="link-action" to={`/create-course/drafts/${courseId}`}>← Back to draft</Link>
        </p>
        <h2>👁️ Preview: {course?.title ?? "Course"}</h2>
        <p className="page-subtitle">
          This is a read-only walkthrough of what learners will see — including unpublished modules.
        </p>
      </div>

      <CreateCourseTabs />

      {isLoading && <p>Loading...</p>}

      {!activeModule && modules && (
        <div className="grid grid-3">
          {modules.map((module) => (
            <div className="card" key={module.id}>
              <h3>{module.title}</h3>
              <p className="badge" style={module.published ? { background: "#dcfce7", color: "#166534" } : { background: "#fef3c7", color: "#92400e" }}>
                {module.published ? "Published" : "Draft"}
              </p>
              <p className="muted">
                {module.lessonIds.length} lesson{module.lessonIds.length !== 1 ? "s" : ""} · {module.quiz.length} quiz question
                {module.quiz.length !== 1 ? "s" : ""}
              </p>
              <button className="link-action" onClick={() => setActiveModuleId(module.id)}>
                Preview module →
              </button>
            </div>
          ))}
          {modules.length === 0 && <p className="muted">No modules yet.</p>}
        </div>
      )}

      {activeModule && (
        <ModulePreview module={activeModule} onExit={() => setActiveModuleId(null)} />
      )}
    </div>
  );
}

function ModulePreview({ module, onExit }: { module: OnboardingModule; onExit: () => void }) {
  const { data: review, isLoading } = useQuery({
    queryKey: ["module-review", module.id],
    queryFn: () => adminModuleReviewApi.getReview(module.id),
  });

  const [slideIndex, setSlideIndex] = useState(0);
  const [showQuiz, setShowQuiz] = useState(false);

  const lessons = useMemo(() => {
    if (!review) return [];
    const byId = new Map(review.lessons.map((l) => [l.id, l]));
    return module.lessonIds.map((id) => byId.get(id)).filter((l): l is (typeof review.lessons)[number] => !!l);
  }, [review, module.lessonIds]);

  const lesson = lessons[slideIndex];
  const isLast = slideIndex === lessons.length - 1;

  return (
    <div>
      <button className="btn-link" onClick={onExit} style={{ marginBottom: "12px" }}>← All modules</button>

      {isLoading && <p>Loading...</p>}

      {!showQuiz && lesson && (
        <>
          <div className="page-header">
            <p className="page-subtitle">Slide {slideIndex + 1} of {lessons.length}</p>
            <h2>{lesson.title}</h2>
            <p className="page-subtitle">{lesson.difficulty}</p>
          </div>
          <div className="slide-card">
            {lesson.bulletPoints.length > 0 ? (
              <ul className="slide-bullets">
                {lesson.bulletPoints.map((point, i) => (
                  <li key={i}>
                    <span className="slide-bullet-dot" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{lesson.summary}</p>
            )}
            {lesson.bulletPoints.length > 0 && <p className="slide-summary">{lesson.summary}</p>}
          </div>
          <div className="draft-module-row" style={{ justifyContent: "space-between" }}>
            <button className="btn" onClick={() => setSlideIndex((i) => Math.max(0, i - 1))} disabled={slideIndex === 0}>
              ← Previous
            </button>
            <button
              className="btn"
              onClick={() => (isLast ? setShowQuiz(true) : setSlideIndex((i) => i + 1))}
            >
              {isLast ? "Take quiz →" : "Next →"}
            </button>
          </div>
        </>
      )}

      {!showQuiz && lessons.length === 0 && !isLoading && (
        <div className="card">
          <p className="muted">This module has no lessons yet.</p>
          {module.quiz.length > 0 && (
            <button className="btn" onClick={() => setShowQuiz(true)}>Take quiz →</button>
          )}
        </div>
      )}

      {showQuiz && (
        <>
          <div className="page-header">
            <h2>Quiz: {module.title}</h2>
            <p className="page-subtitle">Preview only — correct answers are shown, nothing is submitted or graded.</p>
          </div>
          <div className="card">
            {module.quiz.map((q, i) => (
              <div className="form-group" key={i}>
                <label>{q.question}</label>
                {q.type === "MCQ" ? (
                  <ul style={{ margin: "6px 0 0", paddingLeft: "18px" }}>
                    {q.options.map((option, oIndex) => (
                      <li key={oIndex} style={oIndex === q.correctIndex ? { fontWeight: 700, color: "#166534" } : undefined}>
                        {option} {oIndex === q.correctIndex && "✓"}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted" style={{ marginTop: "6px" }}>Model answer: {q.modelAnswer}</p>
                )}
                <p className="muted" style={{ marginTop: "6px" }}>{q.explanation}</p>
              </div>
            ))}
            {module.quiz.length === 0 && <p className="muted">This module has no quiz.</p>}
            <button className="btn-link" onClick={() => setShowQuiz(false)}>← Back to lessons</button>
          </div>
        </>
      )}
    </div>
  );
}
