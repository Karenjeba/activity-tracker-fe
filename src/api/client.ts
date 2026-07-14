import axios from "axios";
import type {
  Training,
  Employee,
  Enrollment,
  EnrollmentStatus,
  HotAssessment,
  ColdAssessment,
  TrainingSummary,
  EmployeeTrainingHistory,
  AdminOverviewRow,
  Timesheet,
  TimesheetOverviewRow,
  Project,
  Sprint,
  ProjectOverview,
  CourseDetail,
  CourseSummary,
  Team,
  LessonSummary,
  LessonDetail,
  ModuleQuiz,
  QuizAnswer,
  QuizResult,
  UserProgress,
  ChatSession,
  ChatMessage,
  IngestionRunSummary,
  OnboardingModule,
  OnboardingQuizQuestion,
  ModuleReview,
  UploadedDocument,
  AuthoredCourse,
  CreateCourseRequest,
  ExtractedTemplateStyle,
} from "../types";

const client = axios.create({
  baseURL: "http://localhost:8080/api",
});

export const trainingsApi = {
  getAll: (category?: string) =>
    client.get<Training[]>("/trainings", { params: { category } }).then((r) => r.data),
  getById: (id: string) => client.get<Training>(`/trainings/${id}`).then((r) => r.data),
  create: (training: Omit<Training, "id">) =>
    client.post<Training>("/trainings", training).then((r) => r.data),
};

export const employeesApi = {
  getAll: () => client.get<Employee[]>("/employees").then((r) => r.data),
  getById: (id: string) => client.get<Employee>(`/employees/${id}`).then((r) => r.data),
  create: (employee: Omit<Employee, "id">) =>
    client.post<Employee>("/employees", employee).then((r) => r.data),
};

export const enrollmentsApi = {
  getAll: (params?: { employeeId?: string; trainingId?: string }) =>
    client.get<Enrollment[]>("/enrollments", { params }).then((r) => r.data),
  getById: (id: string) => client.get<Enrollment>(`/enrollments/${id}`).then((r) => r.data),
  create: (enrollment: Partial<Enrollment>) =>
    client.post<Enrollment>("/enrollments", enrollment).then((r) => r.data),
  updateStatus: (id: string, status: EnrollmentStatus) =>
    client
      .patch<Enrollment>(`/enrollments/${id}/status`, null, { params: { status } })
      .then((r) => r.data),
};

export const hotAssessmentApi = {
  getByEnrollment: (enrollmentId: string) =>
    client
      .get<HotAssessment>(`/assessments/hot/by-enrollment/${enrollmentId}`)
      .then((r) => r.data)
      .catch(() => null),
  submit: (assessment: HotAssessment) =>
    client.post<HotAssessment>("/assessments/hot", assessment).then((r) => r.data),
};

export const coldAssessmentApi = {
  getByEnrollment: (enrollmentId: string) =>
    client
      .get<ColdAssessment>(`/assessments/cold/by-enrollment/${enrollmentId}`)
      .then((r) => r.data)
      .catch(() => null),
  submit: (assessment: ColdAssessment) =>
    client.post<ColdAssessment>("/assessments/cold", assessment).then((r) => r.data),
};

export const reportsApi = {
  getTrainingSummary: (trainingId: string) =>
    client.get<TrainingSummary>(`/reports/training/${trainingId}/summary`).then((r) => r.data),
  getEmployeeHistory: (employeeId: string) =>
    client
      .get<EmployeeTrainingHistory[]>(`/reports/employee/${employeeId}/history`)
      .then((r) => r.data),
  getOverview: () => client.get<AdminOverviewRow[]>("/reports/overview").then((r) => r.data),
};

export const timesheetApi = {
  getByEmployeeAndMonth: (employeeId: string, year: number, month: number) =>
    client
      .get<Timesheet | null>("/timesheets", { params: { employeeId, year, month } })
      .then((r) => r.data),
  save: (timesheet: Timesheet) =>
    client.put<Timesheet>("/timesheets", timesheet).then((r) => r.data),
  getOverview: (year: number, month: number, team?: string) =>
    client
      .get<TimesheetOverviewRow[]>("/timesheets/overview", { params: { year, month, ...(team ? { team } : {}) } })
      .then((r) => r.data),
};

export const projectApi = {
  getAll: (team?: string) =>
    client.get<Project[]>("/projects", { params: team ? { team } : undefined }).then((r) => r.data),
  getOverview: (team?: string) =>
    client
      .get<ProjectOverview[]>("/projects/overview", { params: team ? { team } : undefined })
      .then((r) => r.data),
  getById: (id: string) => client.get<Project>(`/projects/${id}`).then((r) => r.data),
  updateProject: (id: string, patch: Partial<Project>) =>
    client.put<Project>(`/projects/${id}`, patch).then((r) => r.data),
  getSprints: (id: string) => client.get<Sprint[]>(`/projects/${id}/sprints`).then((r) => r.data),
  updateSprint: (id: string, sprint: Partial<Sprint>) =>
    client.put<Sprint>(`/sprints/${id}`, sprint).then((r) => r.data),
};

export const courseApi = {
  list: (userId: string, team?: string) =>
    client.get<CourseSummary[]>("/courses", { params: { userId, ...(team ? { team } : {}) } }).then((r) => r.data),
  get: (courseId: string, userId: string) =>
    client.get<CourseDetail>(`/courses/${courseId}`, { params: { userId } }).then((r) => r.data),
};

export const teamsApi = {
  getAll: () => client.get<Team[]>("/teams").then((r) => r.data),
};

export const moduleApi = {
  getLessons: (moduleId: string, userId: string) =>
    client.get<LessonSummary[]>(`/modules/${moduleId}/lessons`, { params: { userId } }).then((r) => r.data),
  getQuiz: (moduleId: string, userId: string) =>
    client.get<ModuleQuiz>(`/modules/${moduleId}/quiz`, { params: { userId } }).then((r) => r.data),
  submitQuiz: (moduleId: string, userId: string, answers: QuizAnswer[]) =>
    client
      .post<QuizResult>(`/modules/${moduleId}/quiz/submit`, { answers }, { params: { userId } })
      .then((r) => r.data),
};

export const lessonApi = {
  getById: (lessonId: string) => client.get<LessonDetail>(`/lessons/${lessonId}`).then((r) => r.data),
};

export const progressApi = {
  get: (courseId: string, userId: string) =>
    client.get<UserProgress>(`/progress/${courseId}`, { params: { userId } }).then((r) => r.data),
  listForUser: (userId: string) =>
    client.get<UserProgress[]>("/progress", { params: { userId } }).then((r) => r.data),
};

export const chatApi = {
  startSession: (userId: string, lessonId?: string) =>
    client
      .post<ChatSession>("/chat/sessions", lessonId ? { lessonId } : null, { params: { userId } })
      .then((r) => r.data),
  sendMessage: (sessionId: string, text: string) =>
    client.post<ChatMessage>(`/chat/sessions/${sessionId}/messages`, { text }).then((r) => r.data),
  getMessages: (sessionId: string) =>
    client.get<ChatMessage[]>(`/chat/sessions/${sessionId}/messages`).then((r) => r.data),
};

export const adminIngestionApi = {
  run: (
    forceReingest = false,
    filenames?: string[],
    team?: string,
    courseTitle?: string,
    createdBy?: string,
    styleInstruction?: string
  ) => {
    const params = new URLSearchParams();
    params.set("forceReingest", String(forceReingest));
    (filenames ?? []).forEach((f) => params.append("filenames", f));
    if (team) params.set("team", team);
    if (courseTitle) params.set("courseTitle", courseTitle);
    if (createdBy) params.set("createdBy", createdBy);
    if (styleInstruction) params.set("styleInstruction", styleInstruction);
    return client
      .post<IngestionRunSummary>("/admin/ingestion/run", null, { params })
      .then((r) => r.data);
  },
  getStatus: () => client.get<IngestionRunSummary>("/admin/ingestion/status").then((r) => r.data),
  extractTemplateStyle: (filename: string) =>
    client
      .get<ExtractedTemplateStyle>("/admin/ingestion/template-style", { params: { filename } })
      .then((r) => r.data),
};

export const adminCourseApi = {
  list: (createdBy?: string) =>
    client
      .get<AuthoredCourse[]>("/admin/courses", { params: createdBy ? { createdBy } : undefined })
      .then((r) => r.data),
  create: (request: CreateCourseRequest, createdBy?: string) =>
    client
      .post<AuthoredCourse>("/admin/courses", request, { params: createdBy ? { createdBy } : undefined })
      .then((r) => r.data),
  getModules: (courseId: string) =>
    client.get<OnboardingModule[]>(`/admin/courses/${courseId}/modules`).then((r) => r.data),
  reorderModules: (courseId: string, moduleIds: string[]) =>
    client.put<void>(`/admin/courses/${courseId}/module-order`, moduleIds).then((r) => r.data),
  publishCourse: (courseId: string) =>
    client.post<void>(`/admin/courses/${courseId}/publish`).then((r) => r.data),
  assignTeams: (courseId: string, teams: string[]) =>
    client.put<AuthoredCourse>(`/admin/courses/${courseId}/teams`, teams).then((r) => r.data),
  schedulePublish: (courseId: string, publishAt: string) =>
    client
      .post<AuthoredCourse>(`/admin/courses/${courseId}/schedule-publish`, { publishAt })
      .then((r) => r.data),
  cancelScheduledPublish: (courseId: string) =>
    client.delete<AuthoredCourse>(`/admin/courses/${courseId}/schedule-publish`).then((r) => r.data),
  delete: (courseId: string, force = false) =>
    client.delete<void>(`/admin/courses/${courseId}`, { params: { force } }).then((r) => r.data),
};

export const adminModuleReviewApi = {
  getPendingReview: () => client.get<OnboardingModule[]>("/admin/modules/pending-review").then((r) => r.data),
  getReview: (moduleId: string) =>
    client.get<ModuleReview>(`/admin/modules/${moduleId}/review`).then((r) => r.data),
  publish: (moduleId: string) => client.post<void>(`/admin/modules/${moduleId}/publish`).then((r) => r.data),
  rename: (moduleId: string, title: string) =>
    client.put<void>(`/admin/modules/${moduleId}`, { title }).then((r) => r.data),
  updateQuiz: (moduleId: string, quiz: OnboardingQuizQuestion[]) =>
    client.put<void>(`/admin/modules/${moduleId}/quiz`, quiz).then((r) => r.data),
  updateLesson: (
    lessonId: string,
    patch: { title: string; summary: string; difficulty: string; bulletPoints: string[] }
  ) => client.put<void>(`/admin/lessons/${lessonId}`, patch).then((r) => r.data),
  reorderLessons: (moduleId: string, lessonIds: string[]) =>
    client.put<void>(`/admin/modules/${moduleId}/lesson-order`, lessonIds).then((r) => r.data),
  regenerateLesson: (lessonId: string, instruction?: string) =>
    client
      .post<void>(`/admin/lessons/${lessonId}/regenerate`, instruction ? { instruction } : {})
      .then((r) => r.data),
  regenerateQuizQuestion: (moduleId: string, questionIndex: number, instruction?: string) =>
    client
      .post<void>(`/admin/modules/${moduleId}/quiz/${questionIndex}/regenerate`, instruction ? { instruction } : {})
      .then((r) => r.data),
};

export const documentApi = {
  upload: (files: File[], uploaderId: string, uploaderRole: string) => {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    return client
      .post<UploadedDocument[]>("/admin/documents/upload", formData, { params: { uploaderId, uploaderRole } })
      .then((r) => r.data);
  },
  list: () => client.get<UploadedDocument[]>("/admin/documents").then((r) => r.data),
  delete: (filename: string) =>
    client.delete<void>(`/admin/documents/${encodeURIComponent(filename)}`).then((r) => r.data),
  contentUrl: (filename: string) =>
    `${client.defaults.baseURL}/admin/documents/${encodeURIComponent(filename)}/content`,
};

export default client;
