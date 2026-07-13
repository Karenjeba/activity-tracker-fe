import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import LoginPage from "./pages/LoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import ListEmployeePage from "./pages/ListEmployeePage";
import TrainingCatalogPage from "./pages/TrainingCatalogPage";
import EmployeeDashboardPage from "./pages/EmployeeDashboardPage";
import HotAssessmentFormPage from "./pages/HotAssessmentFormPage";
import ColdAssessmentFormPage from "./pages/ColdAssessmentFormPage";
import HotAssessmentDashboardPage from "./pages/HotAssessmentDashboardPage";
import ColdAssessmentDashboardPage from "./pages/ColdAssessmentDashboardPage";
import TimesheetPage from "./pages/TimesheetPage";
import AdminTimesheetPage from "./pages/AdminTimesheetPage";
import TechLeadDashboardPage from "./pages/TechLeadDashboardPage";
import TechLeadTimesheetPage from "./pages/TechLeadTimesheetPage";
import ProjectTrackerPage from "./pages/ProjectTrackerPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import KnowledgeHubTeamsPage from "./pages/KnowledgeHubTeamsPage";
import KnowledgeHubCatalogPage from "./pages/KnowledgeHubCatalogPage";
import CourseOverviewPage from "./pages/CourseOverviewPage";
import LessonViewPage from "./pages/LessonViewPage";
import QuizPage from "./pages/QuizPage";
import CreateCoursePage from "./pages/CreateCoursePage";
import Layout from "./components/Layout";

function AppRoutes() {
  const { role } = useAuth();

  if (!role) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        {role === "ADMIN" && (
          <>
            <Route path="/" element={<AdminDashboardPage />} />
            <Route path="/catalog" element={<TrainingCatalogPage />} />
            <Route path="/employees" element={<ListEmployeePage />} />
            <Route path="/hot-assessments" element={<HotAssessmentDashboardPage />} />
            <Route path="/cold-assessments" element={<ColdAssessmentDashboardPage />} />
            <Route path="/timesheets" element={<AdminTimesheetPage />} />
            <Route path="/project-tracker" element={<ProjectTrackerPage />} />
            <Route path="/project-tracker/:projectId" element={<ProjectDetailPage />} />
            <Route path="/knowledge-hub" element={<KnowledgeHubTeamsPage />} />
            <Route path="/knowledge-hub/:teamId" element={<KnowledgeHubCatalogPage />} />
            <Route path="/knowledge-hub/:teamId/courses/:courseId" element={<CourseOverviewPage />} />
            <Route path="/knowledge-hub/lesson/:lessonId" element={<LessonViewPage />} />
            <Route path="/knowledge-hub/quiz/:moduleId" element={<QuizPage />} />
            <Route path="/create-course" element={<CreateCoursePage />} />
          </>
        )}
        {role === "TECH_LEAD" && (
          <>
            <Route path="/" element={<TechLeadDashboardPage />} />
            <Route path="/tl/timesheet" element={<TechLeadTimesheetPage />} />
            <Route path="/tl/trainings" element={<TrainingCatalogPage />} />
            <Route path="/project-tracker" element={<ProjectTrackerPage />} />
            <Route path="/project-tracker/:projectId" element={<ProjectDetailPage />} />
            <Route path="/knowledge-hub" element={<KnowledgeHubTeamsPage />} />
            <Route path="/knowledge-hub/:teamId" element={<KnowledgeHubCatalogPage />} />
            <Route path="/knowledge-hub/:teamId/courses/:courseId" element={<CourseOverviewPage />} />
            <Route path="/knowledge-hub/lesson/:lessonId" element={<LessonViewPage />} />
            <Route path="/knowledge-hub/quiz/:moduleId" element={<QuizPage />} />
            <Route path="/create-course" element={<CreateCoursePage />} />
          </>
        )}
        {role === "EMPLOYEE" && (
          <>
            <Route path="/" element={<EmployeeDashboardPage />} />
            <Route path="/enrollments/:enrollmentId/hot-assessment" element={<HotAssessmentFormPage />} />
            <Route path="/enrollments/:enrollmentId/cold-assessment" element={<ColdAssessmentFormPage />} />
            <Route path="/timesheet" element={<TimesheetPage />} />
            <Route path="/knowledge-hub" element={<KnowledgeHubTeamsPage />} />
            <Route path="/knowledge-hub/:teamId" element={<KnowledgeHubCatalogPage />} />
            <Route path="/knowledge-hub/:teamId/courses/:courseId" element={<CourseOverviewPage />} />
            <Route path="/knowledge-hub/lesson/:lessonId" element={<LessonViewPage />} />
            <Route path="/knowledge-hub/quiz/:moduleId" element={<QuizPage />} />
          </>
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
