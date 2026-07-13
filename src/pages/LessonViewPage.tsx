import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { chatApi, lessonApi } from "../api/client";
import ChatPanel from "../components/ChatPanel";
import { useAuth } from "../auth/AuthContext";

export default function LessonViewPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { role, employee } = useAuth();
  const userId = role === "ADMIN" ? "admin" : employee?.id ?? "";
  const [chatOpen, setChatOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const { data: lesson, isLoading } = useQuery({
    queryKey: ["lesson", lessonId],
    queryFn: () => lessonApi.getById(lessonId!),
    enabled: !!lessonId,
  });

  const startSession = useMutation({
    mutationFn: () => chatApi.startSession(userId, lessonId),
    onSuccess: (session) => {
      setSessionId(session.id);
      setChatOpen(true);
    },
  });

  const openChat = () => {
    if (sessionId) {
      setChatOpen(true);
    } else {
      startSession.mutate();
    }
  };

  return (
    <div>
      {isLoading && <p>Loading...</p>}

      {lesson && (
        <>
          <div className="page-header">
            <h2>{lesson.title}</h2>
            <p className="page-subtitle">{lesson.difficulty}</p>
          </div>

          <div className="card">
            <p>{lesson.summary}</p>
          </div>

          <div className="card">
            <button className="btn" onClick={openChat}>💬 Ask about this</button>
          </div>
        </>
      )}

      {chatOpen && sessionId && (
        <div className="modal-overlay" onClick={() => setChatOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div />
              <button className="modal-close" onClick={() => setChatOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <ChatPanel sessionId={sessionId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
