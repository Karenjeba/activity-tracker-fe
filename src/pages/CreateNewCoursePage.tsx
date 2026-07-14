import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { adminCourseApi, adminIngestionApi, documentApi, teamsApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import CreateCourseTabs from "../components/CreateCourseTabs";
import type { AuthoredCourse, ExtractedTemplateStyle } from "../types";

const WIZARD_PROGRESS_KEY = "create-course-wizard-progress";

interface WizardProgress {
  courseId: string;
  step: WizardStep;
  method: CreationMethod | null;
}

function saveWizardProgress(progress: WizardProgress) {
  sessionStorage.setItem(WIZARD_PROGRESS_KEY, JSON.stringify(progress));
}

function loadWizardProgress(): WizardProgress | null {
  const raw = sessionStorage.getItem(WIZARD_PROGRESS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as WizardProgress;
  } catch {
    return null;
  }
}

function clearWizardProgress() {
  sessionStorage.removeItem(WIZARD_PROGRESS_KEY);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function errorMessage(error: unknown, fallback: string): string {
  return error && typeof error === "object" && "response" in error
    ? ((error as { response?: { data?: { message?: string } } }).response?.data?.message ?? fallback)
    : fallback;
}

type WizardStep = 1 | 2 | 3 | 4 | 5;
type CreationMethod = "UPLOAD" | "AI_GENERATE";

const STEP_LABELS: Record<WizardStep, string> = {
  1: "Course Info",
  2: "Creation Method",
  3: "AI Processing",
  4: "Review & Edit",
  5: "Publish",
};

export default function CreateNewCoursePage() {
  const { role, employee } = useAuth();
  const navigate = useNavigate();
  const { courseId: routeCourseId } = useParams<{ courseId?: string }>();
  const uploaderId = role === "ADMIN" ? "admin" : employee?.id ?? "";
  const uploaderRole = role ?? "";
  const queryClient = useQueryClient();

  const { data: teams } = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.getAll(),
  });

  // Resolve which course (if any) we're resuming: explicit route param wins,
  // otherwise fall back to whatever was left in-progress in this browser tab.
  const resumeProgress = routeCourseId ? null : loadWizardProgress();
  const resumeCourseId = routeCourseId ?? resumeProgress?.courseId ?? null;

  const { data: resumedCourse, isLoading: resumingCourse } = useQuery({
    queryKey: ["authored-course-resume", resumeCourseId],
    queryFn: () => adminCourseApi.list().then((all) => all.find((c) => c.id === resumeCourseId) ?? null),
    enabled: !!resumeCourseId,
  });
  const { data: resumedModules } = useQuery({
    queryKey: ["course-modules", resumeCourseId],
    queryFn: () => adminCourseApi.getModules(resumeCourseId!),
    enabled: !!resumeCourseId,
  });

  const [step, setStep] = useState<WizardStep>(1);
  const [resumed, setResumed] = useState(false);

  // Step 1 — course info
  const [teamId, setTeamId] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("BEGINNER");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [course, setCourse] = useState<AuthoredCourse | null>(null);

  // Step 2 — creation method
  const [method, setMethod] = useState<CreationMethod | null>(null);

  useEffect(() => {
    if (!teamId && teams && teams.length > 0) {
      setTeamId(teams[0].id);
    }
  }, [teams, teamId]);

  // Once the in-progress course loads, drop the wizard back into the right
  // step instead of restarting at Step 1 — this is what "resuming a draft" means.
  useEffect(() => {
    if (resumed || !resumeCourseId || !resumedCourse || resumedModules === undefined) return;
    setCourse(resumedCourse);
    setTeamId(resumedCourse.team ?? "");
    setCourseTitle(resumedCourse.title);
    setCategory(resumedCourse.category ?? "");
    setDifficulty(resumedCourse.difficulty ?? "BEGINNER");
    setDescription(resumedCourse.description ?? "");
    setDurationMinutes(resumedCourse.estimatedDurationMinutes ? String(resumedCourse.estimatedDurationMinutes) : "");
    setTagsInput((resumedCourse.tags ?? []).join(", "));
    setThumbnailUrl(resumedCourse.thumbnailUrl ?? "");
    if (resumeProgress?.method) setMethod(resumeProgress.method);

    if (resumedModules.length > 0) {
      setStep(4);
    } else if (resumeProgress?.step) {
      setStep(resumeProgress.step);
    } else {
      setStep(2);
    }
    setResumed(true);
  }, [resumed, resumeCourseId, resumedCourse, resumedModules, resumeProgress]);

  // Persist progress for this course so a refresh/HMR reload can resume instead of restarting.
  useEffect(() => {
    if (!course) return;
    saveWizardProgress({ courseId: course.id, step, method });
  }, [course, step, method]);

  const createCourse = useMutation({
    mutationFn: () =>
      adminCourseApi.create(
        {
          title: courseTitle.trim(),
          team: teamId,
          category: category.trim() || undefined,
          difficulty,
          description: description.trim() || undefined,
          estimatedDurationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
          tags: tagsInput.trim() ? tagsInput.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
          thumbnailUrl: thumbnailUrl.trim() || undefined,
        },
        uploaderId
      ),
    onSuccess: (created) => {
      setCourse(created);
      queryClient.invalidateQueries({ queryKey: ["authored-courses"] });
      setStep(2);
    },
    onError: (error: unknown) => alert(errorMessage(error, "Failed to create course")),
  });

  // Step 5 — assign to teams
  const [assignedTeams, setAssignedTeams] = useState<string[]>([]);
  const assignTeams = useMutation({
    mutationFn: () => adminCourseApi.assignTeams(course!.id, [course!.team!, ...assignedTeams]),
    onSuccess: (updated) => {
      setCourse(updated);
      queryClient.invalidateQueries({ queryKey: ["authored-courses"] });
    },
    onError: (error: unknown) => alert(errorMessage(error, "Failed to assign teams")),
  });

  // Step 3 — upload + AI processing
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedForIngestion, setSelectedForIngestion] = useState<Set<string>>(new Set());
  const [generationStarted, setGenerationStarted] = useState(false);

  // Optional reference template (AI Generate path only) — extracted style hint, not a rendering skin
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [templateStyle, setTemplateStyle] = useState<ExtractedTemplateStyle | null>(null);

  const uploadTemplate = useMutation({
    mutationFn: async () => {
      await documentApi.upload([templateFile!], uploaderId, uploaderRole);
      return adminIngestionApi.extractTemplateStyle(templateFile!.name);
    },
    onSuccess: (style) => {
      setTemplateStyle(style);
      queryClient.invalidateQueries({ queryKey: ["staged-documents"] });
    },
    onError: (error: unknown) => alert(errorMessage(error, "Failed to read reference template")),
  });

  const { data: documents, isLoading: documentsLoading } = useQuery({
    queryKey: ["staged-documents"],
    queryFn: () => documentApi.list(),
  });

  const { data: ingestionStatus } = useQuery({
    queryKey: ["ingestion-status"],
    queryFn: () => adminIngestionApi.getStatus(),
    retry: false,
    enabled: generationStarted,
    refetchInterval: (query) =>
      query.state.data?.status === "RUNNING" || query.state.data?.status === "QUEUED" ? 2000 : false,
  });

  useEffect(() => {
    if (ingestionStatus?.status === "COMPLETED") {
      queryClient.invalidateQueries({ queryKey: ["authored-courses"] });
      setStep(4);
    }
  }, [ingestionStatus?.status, queryClient]);

  const upload = useMutation({
    mutationFn: () => documentApi.upload(selectedFiles, uploaderId, uploaderRole),
    onSuccess: () => {
      setSelectedFiles([]);
      queryClient.invalidateQueries({ queryKey: ["staged-documents"] });
    },
    onError: (error: unknown) => alert(errorMessage(error, "Upload failed")),
  });

  const deleteDocument = useMutation({
    mutationFn: (filename: string) => documentApi.delete(filename),
    onSuccess: (_data, filename) => {
      setSelectedForIngestion((prev) => {
        const next = new Set(prev);
        next.delete(filename);
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ["staged-documents"] });
    },
    onError: (error: unknown) => alert(errorMessage(error, "Delete failed")),
  });

  const runIngestion = useMutation({
    mutationFn: () =>
      adminIngestionApi.run(
        false,
        Array.from(selectedForIngestion),
        teamId,
        courseTitle.trim(),
        uploaderId,
        templateStyle?.styleInstruction
      ),
    onSuccess: () => {
      setGenerationStarted(true);
      setSelectedForIngestion(new Set());
      queryClient.invalidateQueries({ queryKey: ["ingestion-status"] });
    },
    onError: (error: unknown) => alert(errorMessage(error, "Failed to start ingestion")),
  });

  function toggleSelected(filename: string) {
    setSelectedForIngestion((prev) => {
      const next = new Set(prev);
      if (next.has(filename)) {
        next.delete(filename);
      } else {
        next.add(filename);
      }
      return next;
    });
  }

  const generating = ingestionStatus?.status === "RUNNING" || ingestionStatus?.status === "QUEUED";

  // Waiting on the resumed course to load — avoid flashing an empty Step 1 form.
  if (resumeCourseId && !resumed) {
    if (resumingCourse || resumedModules === undefined) {
      return (
        <div>
          <div className="page-header">
            <h2>Create New Course</h2>
          </div>
          <CreateCourseTabs />
          <div className="card">
            <p className="muted">Resuming your in-progress course…</p>
          </div>
        </div>
      );
    }
    if (!resumedCourse) {
      // Stale reference (e.g. course was deleted) — drop it and start fresh.
      clearWizardProgress();
      return <Navigate to="/create-course/new" replace />;
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Create New Course</h2>
        <p className="page-subtitle">Upload your content and let AI generate modules, lessons and quizzes.</p>
      </div>

      <CreateCourseTabs />

      {course && step > 1 && (
        <div className="card" style={{ background: "#f0f9ff", borderColor: "#bae6fd" }}>
          <p className="muted" style={{ margin: 0 }}>
            Continuing draft <strong>{course.title}</strong>. Your progress is saved automatically, so refreshing or
            navigating away won't lose it.
          </p>
        </div>
      )}

      <WizardSteps current={step} />

      {step === 1 && (
        <div className="card">
          <p className="pt-section-label">Step 1 — Course information</p>
          <div className="grid grid-2">
            <div className="form-group">
              <label>Team *</label>
              <select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                {teams?.map((team) => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Course title *</label>
              <input
                type="text"
                required
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="e.g. Cloud Security Fundamentals"
              />
            </div>
            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Security, DevOps, Onboarding"
              />
            </div>
            <div className="form-group">
              <label>Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>
            <div className="form-group">
              <label>Estimated duration (minutes)</label>
              <input
                type="text"
                inputMode="numeric"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="e.g. 90"
              />
            </div>
            <div className="form-group">
              <label>Tags (comma separated)</label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="e.g. security, cloud, aws"
              />
            </div>
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will learners take away from this course?"
              rows={3}
            />
          </div>
          <div className="form-group">
            <label>Thumbnail URL</label>
            <input
              type="text"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="https://…"
            />
          </div>
          <div className="wizard-nav-row">
            <span />
            <button
              className="btn"
              disabled={!teamId || !courseTitle.trim() || createCourse.isPending}
              onClick={() => createCourse.mutate()}
            >
              {createCourse.isPending ? "Creating…" : "Continue →"}
            </button>
          </div>
        </div>
      )}

      {step === 2 && course && (
        <div className="card">
          <p className="pt-section-label">Step 2 — Select creation method</p>
          <div className="method-card-grid">
            <div
              className={`method-card${method === "UPLOAD" ? " method-card-selected" : ""}`}
              onClick={() => setMethod("UPLOAD")}
            >
              <div className="method-card-icon">📤</div>
              <div className="method-card-title">Upload Existing Presentation</div>
              <p className="method-card-desc">Use when a presentation deck is already prepared.</p>
              <ul className="method-card-features">
                <li>Upload PPTX</li>
                <li>Slides are kept as-is — no AI rewrite</li>
                <li>AI generates the quiz only</li>
              </ul>
            </div>
            <div
              className={`method-card${method === "AI_GENERATE" ? " method-card-selected" : ""}`}
              onClick={() => setMethod("AI_GENERATE")}
            >
              <div className="method-card-icon">✨</div>
              <div className="method-card-title">AI Generate Presentation</div>
              <p className="method-card-desc">Use when only supporting documents are available.</p>
              <ul className="method-card-features">
                <li>Upload PDF, DOCX, Markdown, or plain text</li>
                <li>AI analyzes and structures content</li>
                <li>Generate modules and lessons</li>
                <li>Generate quizzes with AI</li>
              </ul>
            </div>
          </div>
          <div className="wizard-nav-row">
            <button className="btn-link" onClick={() => setStep(1)}>← Back</button>
            <button className="btn" disabled={!method} onClick={() => setStep(3)}>
              Continue →
            </button>
          </div>
        </div>
      )}

      {step === 3 && course && (
        <>
          <div className="card">
            <p className="pt-section-label">Step 3 — Upload files</p>
            <div className="form-group">
              <input
                type="file"
                multiple
                accept={method === "UPLOAD" ? ".pptx" : ".md,.txt,.docx,.pdf"}
                onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
              />
              <p className="muted">
                {method === "UPLOAD"
                  ? "Upload your PowerPoint (.pptx) deck — slides are kept as-is, AI only generates the quiz."
                  : "Supported: Markdown, plain text (.txt), Word (.docx), PDF"}
              </p>
            </div>
            {selectedFiles.length > 0 && <p className="muted">{selectedFiles.length} file(s) selected</p>}
            <button
              className="btn"
              onClick={() => upload.mutate()}
              disabled={selectedFiles.length === 0 || upload.isPending}
            >
              {upload.isPending ? "Uploading..." : "Upload"}
            </button>
          </div>

          <div className="card">
            <p className="pt-section-label">Reference template (optional)</p>
            <p className="muted">
              Upload a different company deck to steer the AI's tone and branding. This isn't skinned onto the
              generated slides — it's used as a style reference in the AI prompt.
              {method === "UPLOAD" && " Use this if you'd like the summarized lessons to match another deck's tone, separate from the content deck uploaded above."}
            </p>
            <div className="form-group">
              <input
                type="file"
                accept=".pptx"
                onChange={(e) => {
                  setTemplateFile(e.target.files?.[0] ?? null);
                  setTemplateStyle(null);
                }}
              />
            </div>
            <button
              className="btn"
              onClick={() => uploadTemplate.mutate()}
              disabled={!templateFile || uploadTemplate.isPending}
            >
              {uploadTemplate.isPending ? "Reading template…" : "Use as style reference"}
            </button>
            {templateStyle && (
              <p className="muted" style={{ marginTop: "10px" }}>
                ✅ Style captured{templateStyle.titleSlideTitle ? ` from "${templateStyle.titleSlideTitle}"` : ""}
                {templateStyle.slideCount > 0 ? ` (${templateStyle.slideCount} slides)` : ""}.
              </p>
            )}
          </div>

          {documentsLoading && <p>Loading...</p>}

          <div className="card">
            <p className="pt-section-label">Generate with AI</p>
            <p className="muted">Select staged documents below, then generate modules, lessons, and quizzes with AI.</p>
            <button
              className="btn"
              onClick={() => runIngestion.mutate()}
              disabled={runIngestion.isPending || generating || selectedForIngestion.size === 0}
            >
              ✨ Generate Course from Selected ({selectedForIngestion.size})
            </button>

            {generationStarted && ingestionStatus && (
              <AiProcessingStages status={ingestionStatus.status} generating={generating} />
            )}
            {generationStarted && ingestionStatus?.status === "COMPLETED" && (
              <p>✅ Generation complete — continue to review your course.</p>
            )}
            {generationStarted && ingestionStatus?.status === "FAILED" && (
              <div className="card" style={{ background: "#fef2f2", borderColor: "#fecaca", marginTop: "10px" }}>
                <p style={{ margin: 0, fontWeight: 600, color: "#991b1b" }}>❌ Generation failed</p>
                {ingestionStatus.failures.length > 0 ? (
                  <ul style={{ margin: "8px 0 0", paddingLeft: "18px", color: "#991b1b" }}>
                    {ingestionStatus.failures.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted" style={{ marginBottom: 0 }}>
                    No details were reported. Check that the selected files are readable and try again.
                  </p>
                )}
                <button
                  className="btn"
                  style={{ marginTop: "10px" }}
                  onClick={() => setGenerationStarted(false)}
                >
                  Try again
                </button>
              </div>
            )}

            <table>
              <thead>
                <tr>
                  <th></th>
                  <th>Filename</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Uploaded By</th>
                  <th>Uploaded At</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {documents?.map((doc) => (
                  <tr key={doc.filename}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedForIngestion.has(doc.filename)}
                        onChange={() => toggleSelected(doc.filename)}
                      />
                    </td>
                    <td>{doc.filename}</td>
                    <td>{doc.contentType ?? "—"}</td>
                    <td>{formatBytes(doc.sizeBytes)}</td>
                    <td>{doc.uploaderRole ? `${doc.uploaderRole} (${doc.uploaderId})` : "—"}</td>
                    <td>{new Date(doc.uploadedAt).toLocaleString()}</td>
                    <td>
                      <button
                        className="btn-link"
                        onClick={() => {
                          if (confirm(`Delete ${doc.filename}?`)) {
                            deleteDocument.mutate(doc.filename);
                          }
                        }}
                        disabled={deleteDocument.isPending}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {documents?.length === 0 && <p>No documents staged yet.</p>}

            <div className="wizard-nav-row">
              <button className="btn-link" onClick={() => setStep(2)}>← Back</button>
              <button
                className="btn"
                disabled={ingestionStatus?.status !== "COMPLETED"}
                onClick={() => setStep(4)}
              >
                Continue to review →
              </button>
            </div>
          </div>
        </>
      )}

      {step === 4 && course && (
        <div className="card">
          <p className="pt-section-label">Step 4 — Review & edit</p>
          <p className="muted">
            Your course has been generated. Review modules, lessons, and quizzes, reorder content, and make edits
            before publishing.
          </p>
          <Link
            className="btn"
            to={`/create-course/drafts/${course.id}`}
            style={{ display: "inline-block", textDecoration: "none" }}
            onClick={clearWizardProgress}
          >
            Open course draft →
          </Link>
          <div className="wizard-nav-row">
            <button className="btn-link" onClick={() => setStep(3)}>← Back</button>
            <button className="btn" onClick={() => setStep(5)}>
              Continue to publish →
            </button>
          </div>
        </div>
      )}

      {step === 5 && course && (
        <div className="card">
          <p className="pt-section-label">Step 5 — Publish</p>
          <p className="muted">
            Publish this course now, or leave it as a draft and publish later from the Drafts tab once you've
            finished reviewing.
          </p>

          <div className="form-group">
            <label>Assign to teams</label>
            <p className="muted" style={{ marginTop: 0 }}>
              This course is always visible to its home team ({course.team}). Select any additional teams that
              should also have access.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              {teams?.map((t) => (
                <label key={t.id} style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 400 }}>
                  <input
                    type="checkbox"
                    checked={t.id === course.team || assignedTeams.includes(t.id)}
                    disabled={t.id === course.team}
                    onChange={() =>
                      setAssignedTeams((prev) =>
                        prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                      )
                    }
                  />
                  {t.name}
                </label>
              ))}
            </div>
            <button
              className="btn-link"
              style={{ marginTop: "10px" }}
              disabled={assignTeams.isPending}
              onClick={() => assignTeams.mutate()}
            >
              {assignTeams.isPending ? "Saving…" : "Save team assignment"}
            </button>
          </div>

          <div className="wizard-nav-row">
            <button
              className="btn-link"
              onClick={() => {
                clearWizardProgress();
                navigate("/create-course/drafts");
              }}
            >
              Save as draft — publish later
            </button>
            <button
              className="btn"
              onClick={() => {
                clearWizardProgress();
                navigate(`/create-course/drafts/${course.id}`);
              }}
            >
              Review & publish →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function WizardSteps({ current }: { current: WizardStep }) {
  const steps: WizardStep[] = [1, 2, 3, 4, 5];
  return (
    <div className="wizard-steps">
      {steps.map((s, i) => (
        <div key={s} style={{ display: "flex", alignItems: "center", flex: i === steps.length - 1 ? "0 0 auto" : 1 }}>
          <div className={`wizard-step${s === current ? " wizard-step-active" : ""}${s < current ? " wizard-step-done" : ""}`}>
            <div className="wizard-step-dot">{s < current ? "✓" : s}</div>
            <div className="wizard-step-label">{STEP_LABELS[s]}</div>
          </div>
          {i < steps.length - 1 && (
            <div className={`wizard-step-connector${s < current ? " wizard-step-connector-done" : ""}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function AiProcessingStages({ status, generating }: { status: string; generating: boolean }) {
  const stages = ["Reading documents", "Extracting content", "Generating modules & lessons", "Generating quiz"];
  const activeIndex = generating ? Math.min(stages.length - 1, 2) : status === "COMPLETED" ? stages.length : -1;

  return (
    <div className="wizard-stage-list">
      {stages.map((stage, i) => {
        const done = status === "COMPLETED" || i < activeIndex;
        const active = !done && i === activeIndex;
        return (
          <div
            key={stage}
            className={`wizard-stage-row${active ? " wizard-stage-row-active" : ""}${done ? " wizard-stage-row-done" : ""}`}
          >
            <span className="wizard-stage-icon">{done ? "✓" : active ? "⏳" : "○"}</span>
            {stage}
          </div>
        );
      })}
    </div>
  );
}
