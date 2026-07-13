import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminIngestionApi, documentApi, teamsApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import ReviewAndPublishSection from "../components/ReviewAndPublishSection";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type ContentSource = "DOCUMENTS" | "PPT";

export default function CreateCoursePage() {
  const { role, employee } = useAuth();
  const uploaderId = role === "ADMIN" ? "admin" : employee?.id ?? "";
  const uploaderRole = role ?? "";

  const { data: teams } = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamsApi.getAll(),
  });

  const [teamId, setTeamId] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [source, setSource] = useState<ContentSource>("DOCUMENTS");

  useEffect(() => {
    if (!teamId && teams && teams.length > 0) {
      setTeamId(teams[0].id);
    }
  }, [teams, teamId]);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedForIngestion, setSelectedForIngestion] = useState<Set<string>>(new Set());
  const queryClient = useQueryClient();

  const { data: documents, isLoading } = useQuery({
    queryKey: ["staged-documents"],
    queryFn: () => documentApi.list(),
  });

  function errorMessage(error: unknown, fallback: string): string {
    return error && typeof error === "object" && "response" in error
      ? ((error as { response?: { data?: { message?: string } } }).response?.data?.message ?? fallback)
      : fallback;
  }

  const upload = useMutation({
    mutationFn: () => documentApi.upload(selectedFiles, uploaderId, uploaderRole),
    onSuccess: () => {
      alert("Files uploaded");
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
      adminIngestionApi.run(false, Array.from(selectedForIngestion), teamId, courseTitle.trim()),
    onSuccess: () => {
      alert("Ingestion started — generated modules will appear in Content Review once complete.");
      setSelectedForIngestion(new Set());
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

  return (
    <div>
      <div className="page-header">
        <h2>Create Course</h2>
        <p className="page-subtitle">Set up a new course and let AI generate its modules and quizzes from your content.</p>
      </div>

      <div className="card">
        <h3>Course details</h3>
        <div className="form-group">
          <label>Team</label>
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
          {!courseTitle.trim() && (
            <p className="muted">Required — determines which course this content is ingested into.</p>
          )}
        </div>
      </div>

      <div className="pt-tabs">
        <button className={`pt-tab ${source === "DOCUMENTS" ? "pt-tab-active" : ""}`} onClick={() => setSource("DOCUMENTS")}>
          PDF / DOCX / MD
        </button>
        <button className={`pt-tab ${source === "PPT" ? "pt-tab-active" : ""}`} onClick={() => setSource("PPT")}>
          PPT
        </button>
      </div>

      {source === "PPT" && (
        <div className="card">
          <p className="muted">
            PPT upload, AI slide generation from a template, in-app slide editing, and slide regeneration are coming soon.
          </p>
          <button className="btn" disabled>Upload PPT (coming soon)</button>
        </div>
      )}

      {source === "DOCUMENTS" && (
        <>
          <div className="card">
            <div className="form-group">
              <input
                type="file"
                multiple
                accept=".md,.docx,.pdf"
                onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
              />
            </div>
            {selectedFiles.length > 0 && (
              <p className="muted">{selectedFiles.length} file(s) selected</p>
            )}
            <button
              className="btn"
              onClick={() => upload.mutate()}
              disabled={selectedFiles.length === 0 || upload.isPending}
            >
              Upload
            </button>
          </div>

          {isLoading && <p>Loading...</p>}

          <div className="card">
            <h3>Ingest Engine</h3>
            <button
              className="btn"
              onClick={() => runIngestion.mutate()}
              disabled={runIngestion.isPending || selectedForIngestion.size === 0 || !teamId || !courseTitle.trim()}
            >
              Generate Modules from Selected ({selectedForIngestion.size})
            </button>
            <p className="muted">
              {!courseTitle.trim()
                ? "Enter a course title above, then select staged documents to generate modules, lessons, and quizzes with AI."
                : "Select staged documents below, then generate modules, lessons, and quizzes with AI."}
            </p>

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
          </div>

          <ReviewAndPublishSection teamId={teamId} courseTitle={courseTitle.trim()} />
        </>
      )}
    </div>
  );
}
