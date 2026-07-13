import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminIngestionApi, adminModuleReviewApi } from "../api/client";

export default function ReviewAndPublishSection({ teamId, courseTitle }: { teamId?: string; courseTitle?: string }) {
  const queryClient = useQueryClient();
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);

  const { data: pendingModules, isLoading } = useQuery({
    queryKey: ["pending-review-modules"],
    queryFn: () => adminModuleReviewApi.getPendingReview(),
  });

  const { data: ingestionStatus } = useQuery({
    queryKey: ["ingestion-status"],
    queryFn: () => adminIngestionApi.getStatus(),
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "RUNNING" ? 2000 : false),
  });

  const runIngestion = useMutation({
    mutationFn: (forceReingest: boolean) => adminIngestionApi.run(forceReingest, undefined, teamId, courseTitle),
    onSuccess: () => {
      alert("Ingestion started");
      queryClient.invalidateQueries({ queryKey: ["ingestion-status"] });
    },
  });

  const publish = useMutation({
    mutationFn: (moduleId: string) => adminModuleReviewApi.publish(moduleId),
    onSuccess: () => {
      alert("Module published");
      queryClient.invalidateQueries({ queryKey: ["pending-review-modules"] });
    },
  });

  return (
    <div>
      <div className="card">
        <h3>Content Review</h3>
        <p className="muted">Review generated lessons and quizzes before publishing to learners.</p>
        {(!teamId || !courseTitle) && (
          <p className="muted">
            Select a team and enter a course title above to re-run ingestion into that course.
          </p>
        )}
        <button
          className="btn"
          onClick={() => runIngestion.mutate(false)}
          disabled={runIngestion.isPending || !teamId || !courseTitle}
        >
          🔄 Re-run Ingestion
        </button>
        <button
          className="btn"
          onClick={() => {
            if (confirm("Force re-ingest all documents, even ones already ingested?")) {
              runIngestion.mutate(true);
            }
          }}
          disabled={runIngestion.isPending || !teamId || !courseTitle}
        >
          ⚠️ Force Re-ingest All
        </button>
        {ingestionStatus && (
          <p className="muted">
            Last run: {ingestionStatus.status} — {ingestionStatus.chunksCreated} chunks, {ingestionStatus.lessonsGenerated} lessons,{" "}
            {ingestionStatus.modulesGenerated} modules
            {ingestionStatus.failures.length > 0 && ` (${ingestionStatus.failures.length} failures)`}
          </p>
        )}
      </div>

      {isLoading && <p>Loading...</p>}

      <div className="card">
        {pendingModules?.length === 0 && <p>No modules pending review.</p>}
        {pendingModules?.map((module) => (
          <ModuleReviewRow
            key={module.id}
            moduleId={module.id}
            title={module.title}
            expanded={expandedModuleId === module.id}
            onToggle={() => setExpandedModuleId(expandedModuleId === module.id ? null : module.id)}
            onPublish={() => publish.mutate(module.id)}
            publishing={publish.isPending}
          />
        ))}
      </div>
    </div>
  );
}

function ModuleReviewRow({
  moduleId,
  title,
  expanded,
  onToggle,
  onPublish,
  publishing,
}: {
  moduleId: string;
  title: string;
  expanded: boolean;
  onToggle: () => void;
  onPublish: () => void;
  publishing: boolean;
}) {
  const { data: review } = useQuery({
    queryKey: ["module-review", moduleId],
    queryFn: () => adminModuleReviewApi.getReview(moduleId),
    enabled: expanded,
  });

  return (
    <div className="review-row">
      <div className="review-row-header">
        <button className="btn-link" onClick={onToggle}>
          {expanded ? "▼" : "▶"} {title}
        </button>
        <button className="btn" onClick={onPublish} disabled={publishing}>
          Publish
        </button>
      </div>

      {expanded && review && (
        <div className="review-detail">
          {review.lessons.map((lesson) => (
            <div key={lesson.id} className="card">
              <h4>{lesson.title}</h4>
              <p>{lesson.summary}</p>
            </div>
          ))}

          {review.module.quiz.length > 0 && (
            <div className="card">
              <h4>Module Quiz</h4>
              <ul>
                {review.module.quiz.map((q, i) => (
                  <li key={i}>
                    {q.type === "MCQ"
                      ? `${q.question} — correct: ${q.options[q.correctIndex]}`
                      : `${q.question} — model answer: ${q.modelAnswer}`}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
