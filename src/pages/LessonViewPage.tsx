import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { lessonApi, moduleApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import OriginalPresentationViewer from "../components/OriginalPresentationViewer";

export default function LessonViewPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const { role, employee } = useAuth();
  const userId = role === "ADMIN" ? "admin" : employee?.id ?? "";

  const { data: lesson, isLoading: lessonLoading } = useQuery({
    queryKey: ["lesson", lessonId],
    queryFn: () => lessonApi.getById(lessonId!),
    enabled: !!lessonId,
  });

  const moduleId = lesson?.moduleId;

  const { data: lessons, isLoading: lessonsLoading } = useQuery({
    queryKey: ["module-lessons", moduleId, userId],
    queryFn: () => moduleApi.getLessons(moduleId!, userId),
    enabled: !!moduleId && !!userId,
  });

  const currentIndex = useMemo(
    () => lessons?.findIndex((l) => l.id === lessonId) ?? -1,
    [lessons, lessonId]
  );

  const total = lessons?.length ?? 0;
  const isFirst = currentIndex <= 0;
  const isLast = currentIndex >= 0 && currentIndex === total - 1;

  const goPrevious = () => {
    if (!lessons || currentIndex <= 0) return;
    navigate(`/knowledge-hub/lesson/${lessons[currentIndex - 1].id}`);
  };

  const goNext = () => {
    if (!lessons) return;
    if (isLast) {
      navigate(`/knowledge-hub/quiz/${moduleId}`);
    } else if (currentIndex >= 0) {
      navigate(`/knowledge-hub/lesson/${lessons[currentIndex + 1].id}`);
    }
  };

  const isLoading = lessonLoading || (!!moduleId && lessonsLoading);
  const hasSourceFile = !!lesson?.sourceFileName;

  return (
    <div>
      {isLoading && <p>Loading...</p>}

      {lesson && (
        <>
          {!hasSourceFile && (
            <div className="page-header">
              {total > 0 && currentIndex >= 0 && (
                <p className="page-subtitle">
                  Slide {currentIndex + 1} of {total}
                </p>
              )}
              <h2>{lesson.title}</h2>
              <p className="page-subtitle">{lesson.difficulty}</p>
            </div>
          )}

          {hasSourceFile ? (
            <OriginalPresentationViewer fileName={lesson.sourceFileName!} driveViewLink={lesson.driveViewLink} />
          ) : (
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
          )}

          <div className="draft-module-row" style={{ justifyContent: "space-between" }}>
            {hasSourceFile ? (
              <>
                <button className="btn" onClick={() => navigate(-1)}>
                  ← Back
                </button>
                <button className="btn" onClick={() => navigate(`/knowledge-hub/quiz/${moduleId}`)}>
                  Take quiz →
                </button>
              </>
            ) : (
              <>
                <button className="btn" onClick={goPrevious} disabled={isFirst}>
                  ← Previous
                </button>
                <button className="btn" onClick={goNext}>
                  {isLast ? "Take quiz →" : "Next →"}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
