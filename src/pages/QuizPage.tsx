import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { moduleApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { QuizAnswer, QuizResult } from "../types";

export default function QuizPage() {
  const { moduleId } = useParams<{ moduleId: string }>();
  const { role, employee } = useAuth();
  const userId = role === "ADMIN" ? "admin" : employee?.id ?? "";

  const [selectedIndexes, setSelectedIndexes] = useState<Record<number, number>>({});
  const [textAnswers, setTextAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);

  const { data: moduleQuiz, isLoading } = useQuery({
    queryKey: ["module-quiz", moduleId, userId],
    queryFn: () => moduleApi.getQuiz(moduleId!, userId),
    enabled: !!moduleId && !!userId,
  });

  const submit = useMutation({
    mutationFn: () => {
      const answers: QuizAnswer[] = moduleQuiz!.quiz.map((q, i) =>
        q.type === "MCQ"
          ? { selectedIndex: selectedIndexes[i] ?? null, text: null }
          : { selectedIndex: null, text: textAnswers[i] ?? "" }
      );
      return moduleApi.submitQuiz(moduleId!, userId, answers);
    },
    onSuccess: (data) => {
      setResult(data);
      if (data.nextModuleUnlocked) {
        alert("Quiz passed! The next module has been unlocked.");
      }
    },
  });

  const allAnswered = moduleQuiz
    ? moduleQuiz.quiz.every((q, i) =>
        q.type === "MCQ" ? selectedIndexes[i] != null : !!textAnswers[i]?.trim()
      )
    : false;

  return (
    <div>
      {isLoading && <p>Loading...</p>}

      {moduleQuiz && (
        <>
          <div className="page-header">
            <h2>Quiz: {moduleQuiz.moduleTitle}</h2>
          </div>

          <div className="card">
            {moduleQuiz.quiz.map((question, qIndex) => {
              const questionResult = result?.questionResults[qIndex];
              return (
                <div className="form-group" key={qIndex}>
                  <label>{question.question}</label>

                  {question.type === "MCQ" ? (
                    question.options.map((option, oIndex) => (
                      <div key={oIndex}>
                        <label>
                          <input
                            type="radio"
                            name={`question-${qIndex}`}
                            checked={selectedIndexes[qIndex] === oIndex}
                            disabled={!!result}
                            onChange={() => setSelectedIndexes((prev) => ({ ...prev, [qIndex]: oIndex }))}
                          />
                          {option}
                        </label>
                      </div>
                    ))
                  ) : (
                    <textarea
                      value={textAnswers[qIndex] ?? ""}
                      disabled={!!result}
                      onChange={(e) => setTextAnswers((prev) => ({ ...prev, [qIndex]: e.target.value }))}
                      placeholder="Type your answer..."
                      rows={3}
                    />
                  )}

                  {questionResult && (
                    <p className={questionResult.correct ? "badge badge-completed" : "badge badge-dropped"}>
                      {questionResult.correct ? "Correct" : "Incorrect"} —{" "}
                      {questionResult.feedback ?? questionResult.explanation}
                    </p>
                  )}
                </div>
              );
            })}

            {!result && (
              <button
                className="btn"
                disabled={!allAnswered || submit.isPending}
                onClick={() => submit.mutate()}
              >
                {submit.isPending ? "Grading..." : "Submit Quiz"}
              </button>
            )}

            {result && (
              <div>
                <p>
                  Score: {Math.round(result.score * 100)}% — {result.passed ? "Passed ✓" : "Not passed, try again"}
                </p>
                {!result.passed && (
                  <button
                    className="btn"
                    onClick={() => {
                      setResult(null);
                      setSelectedIndexes({});
                      setTextAnswers({});
                    }}
                  >
                    Retry
                  </button>
                )}
                <Link className="link-action" to="/knowledge-hub" style={{ marginLeft: "1rem" }}>
                  Back to Knowledge Hub
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
