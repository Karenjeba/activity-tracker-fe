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

export default client;
