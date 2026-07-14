function errorMessage(error: unknown, fallback: string): string {
  return error && typeof error === "object" && "response" in error
    ? ((error as { response?: { data?: { message?: string } } }).response?.data?.message ?? fallback)
    : fallback;
}

/**
 * Runs the confirm → delete → (on progress conflict) confirm again with force flow.
 * The backend returns 400 with a message when learners have progress on the course;
 * we surface that message and let the admin explicitly force the deletion.
 */
export async function deleteCourseWithConfirm(
  courseTitle: string,
  mutate: (args: { courseId: string; force: boolean }) => Promise<unknown>,
  courseId: string
): Promise<void> {
  if (!confirm(`Delete "${courseTitle}"? This removes its modules, lessons, and quizzes permanently.`)) {
    return;
  }
  try {
    await mutate({ courseId, force: false });
  } catch (error) {
    const message = errorMessage(error, "Failed to delete course");
    if (message.toLowerCase().includes("progress")) {
      if (confirm(`${message}\n\nDelete anyway and discard that learner progress?`)) {
        try {
          await mutate({ courseId, force: true });
        } catch (retryError) {
          alert(errorMessage(retryError, "Failed to delete course"));
        }
      }
    } else {
      alert(message);
    }
  }
}
