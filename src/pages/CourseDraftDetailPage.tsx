import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { adminCourseApi, adminModuleReviewApi } from "../api/client";
import CreateCourseTabs, { useAuthoredCoursesFilter } from "../components/CreateCourseTabs";
import { deleteCourseWithConfirm } from "../components/deleteCourse";
import type { OnboardingLesson, OnboardingModule, OnboardingQuizQuestion } from "../types";

export default function CourseDraftDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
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

  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);

  useEffect(() => {
    if (modules) setOrderedIds(modules.map((m) => m.id));
  }, [modules]);

  const serverOrder = modules?.map((m) => m.id) ?? [];
  const orderChanged = orderedIds.join("|") !== serverOrder.join("|");

  const modulesById = new Map<string, OnboardingModule>((modules ?? []).map((m) => [m.id, m]));
  const orderedModules = orderedIds.map((id) => modulesById.get(id)).filter((m): m is OnboardingModule => !!m);
  const unpublishedCount = orderedModules.filter((m) => !m.published).length;

  function move(index: number, delta: number) {
    setOrderedIds((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["course-modules", courseId] });
    queryClient.invalidateQueries({ queryKey: ["authored-courses"] });
    queryClient.invalidateQueries({ queryKey: ["pending-review-modules"] });
  }

  const saveOrder = useMutation({
    mutationFn: () => adminCourseApi.reorderModules(courseId!, orderedIds),
    onSuccess: invalidate,
    onError: () => alert("Failed to save module order"),
  });

  const publishModule = useMutation({
    mutationFn: (moduleId: string) => adminModuleReviewApi.publish(moduleId),
    onSuccess: invalidate,
    onError: () => alert("Failed to publish module"),
  });

  const publishCourse = useMutation({
    mutationFn: () => adminCourseApi.publishCourse(courseId!),
    onSuccess: () => {
      invalidate();
      alert("Course published! It is now live in the Knowledge Hub.");
      navigate("/create-course");
    },
    onError: () => alert("Failed to publish course"),
  });

  const [scheduleDraft, setScheduleDraft] = useState("");
  const schedulePublish = useMutation({
    mutationFn: () => adminCourseApi.schedulePublish(courseId!, new Date(scheduleDraft).toISOString()),
    onSuccess: () => {
      invalidate();
      setScheduleDraft("");
    },
    onError: () => alert("Failed to schedule publish"),
  });
  const cancelSchedule = useMutation({
    mutationFn: () => adminCourseApi.cancelScheduledPublish(courseId!),
    onSuccess: invalidate,
    onError: () => alert("Failed to cancel scheduled publish"),
  });

  const deleteCourse = useMutation({
    mutationFn: ({ force }: { courseId: string; force: boolean }) => adminCourseApi.delete(courseId ?? "", force),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["authored-courses"] });
      navigate("/create-course/drafts");
    },
  });

  return (
    <div>
      <div className="page-header">
        <p className="page-subtitle">
          <Link className="link-action" to="/create-course/drafts">← All drafts</Link>
        </p>
        <h2>{course?.title ?? "Course draft"}</h2>
        <p className="page-subtitle">
          Organize the AI-generated modules, review and edit their lessons and quizzes, then publish.
        </p>
      </div>

      <CreateCourseTabs />

      {isLoading && <p>Loading...</p>}

      {modules && (
        <>
          <div className="card">
            <div className="draft-module-row">
              <button
                className="btn"
                onClick={() => saveOrder.mutate()}
                disabled={!orderChanged || saveOrder.isPending}
              >
                {saveOrder.isPending ? "Saving..." : "Save module order"}
              </button>
              <button
                className="btn"
                onClick={() => {
                  if (confirm("Publish the whole course? All modules become visible to learners.")) {
                    publishCourse.mutate();
                  }
                }}
                disabled={publishCourse.isPending || modules.length === 0}
              >
                🚀 Publish course
              </button>
              <Link className="btn-link" to={`/create-course/drafts/${courseId}/preview`}>
                👁️ Preview employee experience
              </Link>
              <button
                className="btn-link"
                disabled={deleteCourse.isPending}
                onClick={() =>
                  course && deleteCourseWithConfirm(course.title, deleteCourse.mutateAsync, courseId!)
                }
              >
                🗑️ Delete course
              </button>
              <span className="muted">
                {unpublishedCount === 0
                  ? "All modules published."
                  : `${unpublishedCount} of ${modules.length} module(s) still unpublished.`}
                {orderChanged && " Unsaved order changes — click Save module order."}
              </span>
            </div>

            <div className="draft-module-row" style={{ marginTop: "10px" }}>
              {course?.scheduledPublishAt ? (
                <>
                  <span className="pt-badge" style={{ background: "#e0e7ff", color: "#3730a3" }}>
                    ⏰ Scheduled to publish {new Date(course.scheduledPublishAt).toLocaleString()}
                  </span>
                  <button
                    className="btn-link"
                    onClick={() => cancelSchedule.mutate()}
                    disabled={cancelSchedule.isPending}
                  >
                    Cancel schedule
                  </button>
                </>
              ) : (
                <>
                  <input
                    type="datetime-local"
                    value={scheduleDraft}
                    onChange={(e) => setScheduleDraft(e.target.value)}
                    style={{ width: "auto" }}
                  />
                  <button
                    className="btn-link"
                    onClick={() => schedulePublish.mutate()}
                    disabled={!scheduleDraft || schedulePublish.isPending || modules.length === 0}
                  >
                    {schedulePublish.isPending ? "Scheduling..." : "⏰ Schedule publish"}
                  </button>
                </>
              )}
            </div>
          </div>

          {orderedModules.map((module, index) => (
            <ModuleRow
              key={module.id}
              module={module}
              position={index + 1}
              total={orderedModules.length}
              expanded={expandedModuleId === module.id}
              onToggle={() => setExpandedModuleId(expandedModuleId === module.id ? null : module.id)}
              onMoveUp={() => move(index, -1)}
              onMoveDown={() => move(index, 1)}
              onPublish={() => publishModule.mutate(module.id)}
              publishing={publishModule.isPending}
              onChanged={invalidate}
            />
          ))}

          {modules.length === 0 && (
            <div className="card">
              <p className="muted">
                No modules generated yet. If ingestion is still running, check back shortly — or add content via{" "}
                <Link className="link-action" to="/create-course/new">Create New</Link>.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ModuleRow({
  module,
  position,
  total,
  expanded,
  onToggle,
  onMoveUp,
  onMoveDown,
  onPublish,
  publishing,
  onChanged,
}: {
  module: OnboardingModule;
  position: number;
  total: number;
  expanded: boolean;
  onToggle: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onPublish: () => void;
  publishing: boolean;
  onChanged: () => void;
}) {
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(module.title);

  const { data: review } = useQuery({
    queryKey: ["module-review", module.id],
    queryFn: () => adminModuleReviewApi.getReview(module.id),
    enabled: expanded,
  });

  function invalidateReview() {
    queryClient.invalidateQueries({ queryKey: ["module-review", module.id] });
    onChanged();
  }

  const rename = useMutation({
    mutationFn: () => adminModuleReviewApi.rename(module.id, titleDraft.trim()),
    onSuccess: () => {
      setRenaming(false);
      invalidateReview();
    },
    onError: () => alert("Failed to rename module"),
  });

  const [lessonOrder, setLessonOrder] = useState<string[]>([]);
  useEffect(() => {
    if (review) setLessonOrder(review.lessons.map((l) => l.id));
  }, [review]);

  const serverLessonOrder = review?.lessons.map((l) => l.id) ?? [];
  const lessonOrderChanged = lessonOrder.join("|") !== serverLessonOrder.join("|");

  function moveLesson(index: number, delta: number) {
    setLessonOrder((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  const saveLessonOrder = useMutation({
    mutationFn: () => adminModuleReviewApi.reorderLessons(module.id, lessonOrder),
    onSuccess: invalidateReview,
    onError: () => alert("Failed to save lesson order"),
  });

  const lessonsById = new Map((review?.lessons ?? []).map((l) => [l.id, l]));
  const orderedLessons = lessonOrder.map((id) => lessonsById.get(id)).filter((l): l is OnboardingLesson => !!l);

  return (
    <div className="card">
      <div className="draft-module-row">
        <span className="pt-badge" style={{ background: "#f1f3f7", color: "#6b7280" }}>#{position}</span>
        <span className="draft-move-group">
          <button className="draft-move-btn" onClick={onMoveUp} disabled={position === 1} title="Move up">▲</button>
          <button className="draft-move-btn" onClick={onMoveDown} disabled={position === total} title="Move down">▼</button>
        </span>

        {renaming ? (
          <span className="draft-inline-edit">
            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && titleDraft.trim() && rename.mutate()}
              autoFocus
            />
            <button className="btn" onClick={() => rename.mutate()} disabled={!titleDraft.trim() || rename.isPending}>
              Save
            </button>
            <button
              className="draft-move-btn"
              onClick={() => {
                setRenaming(false);
                setTitleDraft(module.title);
              }}
            >
              Cancel
            </button>
          </span>
        ) : (
          <>
            <button className="btn-link" onClick={onToggle} style={{ fontWeight: 600 }}>
              {expanded ? "▼" : "▶"} {module.title}
            </button>
            <button className="draft-move-btn" title="Rename module" onClick={() => setRenaming(true)}>✏️</button>
          </>
        )}

        <span
          className="pt-badge"
          style={module.published ? { background: "#dcfce7", color: "#166534" } : { background: "#fef3c7", color: "#92400e" }}
        >
          {module.published ? "Published" : "Draft"}
        </span>
        <span className="muted">
          {module.lessonIds.length} lesson{module.lessonIds.length !== 1 ? "s" : ""} · {module.quiz.length} quiz question
          {module.quiz.length !== 1 ? "s" : ""}
        </span>
        {!module.published && (
          <button className="btn" style={{ marginLeft: "auto" }} onClick={onPublish} disabled={publishing}>
            Publish module
          </button>
        )}
      </div>

      {expanded && review && (
        <div className="draft-review">
          <p className="pt-section-label">Lessons</p>
          {orderedLessons.length > 1 && (
            <div className="draft-module-row" style={{ marginBottom: "10px" }}>
              <button
                className="draft-move-btn"
                onClick={() => saveLessonOrder.mutate()}
                disabled={!lessonOrderChanged || saveLessonOrder.isPending}
              >
                {saveLessonOrder.isPending ? "Saving..." : "Save lesson order"}
              </button>
              {lessonOrderChanged && <span className="muted">Unsaved lesson order changes</span>}
            </div>
          )}
          {orderedLessons.map((lesson, index) => (
            <LessonEditor
              key={lesson.id}
              lesson={lesson}
              position={index + 1}
              total={orderedLessons.length}
              onMoveUp={() => moveLesson(index, -1)}
              onMoveDown={() => moveLesson(index, 1)}
              onSaved={invalidateReview}
            />
          ))}
          {review.lessons.length === 0 && <p className="muted">No lessons in this module.</p>}

          <p className="pt-section-label">Module quiz</p>
          <QuizEditor moduleId={module.id} quiz={review.module.quiz} onSaved={invalidateReview} />
        </div>
      )}
    </div>
  );
}

function LessonEditor({
  lesson,
  position,
  total,
  onMoveUp,
  onMoveDown,
  onSaved,
}: {
  lesson: OnboardingLesson;
  position: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(lesson.title);
  const [summary, setSummary] = useState(lesson.summary);
  const [difficulty, setDifficulty] = useState(lesson.difficulty || "Beginner");
  const [bulletPoints, setBulletPoints] = useState(lesson.bulletPoints);

  const save = useMutation({
    mutationFn: () =>
      adminModuleReviewApi.updateLesson(lesson.id, {
        title: title.trim(),
        summary,
        difficulty,
        bulletPoints: bulletPoints.map((b) => b.trim()).filter(Boolean),
      }),
    onSuccess: () => {
      setEditing(false);
      onSaved();
    },
    onError: () => alert("Failed to save lesson"),
  });

  function patchBullet(index: number, value: string) {
    setBulletPoints((prev) => prev.map((b, i) => (i === index ? value : b)));
  }

  function removeBullet(index: number) {
    setBulletPoints((prev) => prev.filter((_, i) => i !== index));
  }

  const regenerate = useMutation({
    mutationFn: (instruction?: string) => adminModuleReviewApi.regenerateLesson(lesson.id, instruction),
    onSuccess: onSaved,
    onError: () => alert("Failed to regenerate lesson"),
  });

  function handleRegenerate() {
    const instruction = prompt(
      "Optional instruction to steer the regeneration (e.g. \"make this shorter\", \"focus on X\"). Leave blank to just retry.",
      ""
    );
    if (instruction === null) return; // cancelled
    regenerate.mutate(instruction || undefined);
  }

  if (!editing) {
    return (
      <div className="card">
        <div className="draft-module-row">
          <span className="draft-move-group">
            <button className="draft-move-btn" onClick={onMoveUp} disabled={position === 1} title="Move up">▲</button>
            <button className="draft-move-btn" onClick={onMoveDown} disabled={position === total} title="Move down">▼</button>
          </span>
          <h4 style={{ margin: 0 }}>{lesson.title}</h4>
          <span className="pt-badge" style={{ background: "#e0e7ff", color: "#3730a3" }}>{lesson.difficulty}</span>
          <button
            className="draft-move-btn"
            style={{ marginLeft: "auto" }}
            onClick={handleRegenerate}
            disabled={regenerate.isPending}
            title="Regenerate this lesson with AI"
          >
            {regenerate.isPending ? "Regenerating…" : "🔄 Regenerate"}
          </button>
          <button className="draft-move-btn" onClick={() => setEditing(true)}>
            ✏️ Edit
          </button>
        </div>
        {lesson.bulletPoints.length > 0 ? (
          <ul style={{ margin: "0 0 8px", paddingLeft: "18px" }}>
            {lesson.bulletPoints.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
        ) : null}
        <p className="muted" style={{ marginBottom: 0 }}>{lesson.summary}</p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="form-group">
        <label>Lesson title</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="form-group">
        <label>Difficulty</label>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option>Beginner</option>
          <option>Intermediate</option>
          <option>Advanced</option>
        </select>
      </div>
      <div className="form-group">
        <label>Slide bullet points</label>
        {bulletPoints.map((point, i) => (
          <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
            <input type="text" value={point} onChange={(e) => patchBullet(i, e.target.value)} />
            <button className="draft-move-btn" onClick={() => removeBullet(i)} title="Remove bullet">✕</button>
          </div>
        ))}
        {bulletPoints.length < 6 && (
          <button className="draft-move-btn" onClick={() => setBulletPoints((prev) => [...prev, ""])}>
            + Add bullet
          </button>
        )}
      </div>
      <div className="form-group">
        <label>Summary</label>
        <textarea rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} />
      </div>
      <div className="draft-module-row">
        <button className="btn" onClick={() => save.mutate()} disabled={!title.trim() || save.isPending}>
          {save.isPending ? "Saving..." : "Save lesson"}
        </button>
        <button
          className="draft-move-btn"
          onClick={() => {
            setEditing(false);
            setTitle(lesson.title);
            setSummary(lesson.summary);
            setDifficulty(lesson.difficulty || "Beginner");
            setBulletPoints(lesson.bulletPoints);
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function QuizEditor({
  moduleId,
  quiz,
  onSaved,
}: {
  moduleId: string;
  quiz: OnboardingQuizQuestion[];
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<OnboardingQuizQuestion[]>(quiz);

  useEffect(() => {
    if (!editing) setDraft(quiz);
  }, [quiz, editing]);

  const save = useMutation({
    mutationFn: () => adminModuleReviewApi.updateQuiz(moduleId, draft),
    onSuccess: () => {
      setEditing(false);
      onSaved();
    },
    onError: () => alert("Failed to save quiz"),
  });

  const regenerateQuestion = useMutation({
    mutationFn: ({ index, instruction }: { index: number; instruction?: string }) =>
      adminModuleReviewApi.regenerateQuizQuestion(moduleId, index, instruction),
    onSuccess: onSaved,
    onError: () => alert("Failed to regenerate quiz question"),
  });

  function handleRegenerateQuestion(index: number) {
    const instruction = prompt(
      "Optional instruction to steer the regeneration (e.g. \"make it harder\", \"focus on X\"). Leave blank to just retry.",
      ""
    );
    if (instruction === null) return; // cancelled
    regenerateQuestion.mutate({ index, instruction: instruction || undefined });
  }

  function patchQuestion(index: number, patch: Partial<OnboardingQuizQuestion>) {
    setDraft((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function patchOption(qIndex: number, oIndex: number, value: string) {
    setDraft((prev) =>
      prev.map((q, i) =>
        i === qIndex ? { ...q, options: q.options.map((o, j) => (j === oIndex ? value : o)) } : q
      )
    );
  }

  if (quiz.length === 0) {
    return <p className="muted">This module has no quiz.</p>;
  }

  if (!editing) {
    return (
      <div className="card">
        {quiz.map((q, i) => (
          <div key={i} className="draft-module-row" style={{ marginBottom: "6px" }}>
            <span>
              {q.type === "MCQ"
                ? `${q.question} — correct: ${q.options[q.correctIndex]}`
                : `${q.question} — model answer: ${q.modelAnswer}`}
            </span>
            <button
              className="draft-move-btn"
              style={{ marginLeft: "auto" }}
              onClick={() => handleRegenerateQuestion(i)}
              disabled={regenerateQuestion.isPending}
              title="Regenerate this question with AI"
            >
              {regenerateQuestion.isPending ? "Regenerating…" : "🔄"}
            </button>
          </div>
        ))}
        <button className="draft-move-btn" style={{ marginTop: "6px" }} onClick={() => setEditing(true)}>
          ✏️ Edit quiz
        </button>
      </div>
    );
  }

  const valid = draft.every(
    (q) =>
      q.question.trim() &&
      (q.type !== "MCQ" || (q.options.every((o) => o.trim()) && q.correctIndex >= 0 && q.correctIndex < q.options.length))
  );

  return (
    <div className="card">
      {draft.map((q, qIndex) => (
        <div key={qIndex} className="form-group" style={{ borderBottom: "1px solid #f1f3f7", paddingBottom: "12px" }}>
          <label>Question {qIndex + 1} ({q.type === "MCQ" ? "multiple choice" : "short answer"})</label>
          <input type="text" value={q.question} onChange={(e) => patchQuestion(qIndex, { question: e.target.value })} />

          {q.type === "MCQ" ? (
            <>
              {q.options.map((option, oIndex) => (
                <div key={oIndex} style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px" }}>
                  <input
                    type="radio"
                    name={`correct-${moduleId}-${qIndex}`}
                    checked={q.correctIndex === oIndex}
                    onChange={() => patchQuestion(qIndex, { correctIndex: oIndex })}
                    title="Mark as correct answer"
                  />
                  <input type="text" value={option} onChange={(e) => patchOption(qIndex, oIndex, e.target.value)} />
                </div>
              ))}
              <p className="muted" style={{ marginTop: "4px" }}>Select the radio button next to the correct answer.</p>
            </>
          ) : (
            <div style={{ marginTop: "6px" }}>
              <label>Model answer</label>
              <input
                type="text"
                value={q.modelAnswer}
                onChange={(e) => patchQuestion(qIndex, { modelAnswer: e.target.value })}
              />
            </div>
          )}

          <div style={{ marginTop: "6px" }}>
            <label>Explanation (shown after answering)</label>
            <input
              type="text"
              value={q.explanation}
              onChange={(e) => patchQuestion(qIndex, { explanation: e.target.value })}
            />
          </div>
        </div>
      ))}

      <div className="draft-module-row">
        <button className="btn" onClick={() => save.mutate()} disabled={!valid || save.isPending}>
          {save.isPending ? "Saving..." : "Save quiz"}
        </button>
        <button
          className="draft-move-btn"
          onClick={() => {
            setEditing(false);
            setDraft(quiz);
          }}
        >
          Cancel
        </button>
        {!valid && <span className="muted">Questions and options must not be empty.</span>}
      </div>
    </div>
  );
}
