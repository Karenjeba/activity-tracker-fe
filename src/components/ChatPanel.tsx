import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chatApi, documentApi } from "../api/client";

interface Props {
  sessionId: string;
}

export default function ChatPanel({ sessionId }: Props) {
  const [text, setText] = useState("");
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading } = useQuery({
    queryKey: ["chat-messages", sessionId],
    queryFn: () => chatApi.getMessages(sessionId),
  });

  const sendMessage = useMutation({
    mutationFn: (messageText: string) => chatApi.sendMessage(sessionId, messageText),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chat-messages", sessionId] });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sendMessage.isPending]);

  const handleSend = () => {
    if (!text.trim() || sendMessage.isPending) return;
    sendMessage.mutate(text);
    setText("");
  };

  return (
    <div className="chat-panel">
      <h3>Ask a question</h3>

      <div className="chat-messages">
        {isLoading && <p className="muted">Loading...</p>}
        {messages?.map((message) => (
          <div key={message.id} className={`chat-message chat-message-${message.role.toLowerCase()}`}>
            <p>{message.text}</p>
            {message.citations.length > 0 && (
              <div className="chat-citations">
                {message.citations.map((citation, i) => (
                  <a
                    className="badge chat-citation-link"
                    key={i}
                    href={documentApi.contentUrl(citation.sourceFileName)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View source document"
                  >
                    {citation.sourceFileName} → {citation.heading}
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        {messages?.length === 0 && <p className="muted">Ask a question about the onboarding docs.</p>}
        {sendMessage.isPending && (
          <div className="chat-typing">
            <span />
            <span />
            <span />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-row">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Ask a question..."
          disabled={sendMessage.isPending}
        />
        <button className="btn" onClick={handleSend} disabled={!text.trim() || sendMessage.isPending}>
          {sendMessage.isPending ? "Sending..." : "Send"}
        </button>
      </div>
    </div>
  );
}
