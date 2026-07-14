export type Category = "TECHNICAL" | "SOFT_SKILLS" | "PROJECT_MANAGEMENT";

export interface Training {
  id: string;
  heading: string;
  url: string;
  category: Category;
  tags: string[];
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  team?: string;
  systemRole?: string; // "EMPLOYEE" | "TECH_LEAD"
}

export type EnrollmentStatus = "ENROLLED" | "IN_PROGRESS" | "COMPLETED" | "DROPPED";

export interface Enrollment {
  id: string;
  employeeId: string;
  trainingId: string;
  status: EnrollmentStatus;
  enrolledAt: string | null;
  completedAt: string | null;
}

export type PracticalWorkPreference = "LESS" | "SAME" | "MORE";
export type PrerequisiteGapImpact = "NO" | "PARTIALLY" | "YES";

export interface HotAssessment {
  id?: string;
  enrollmentId: string;
  trainerName: string;
  trainingDate: string;

  receptionFacilitiesRating: number;
  equipmentRating: number | null;
  equipmentNotApplicable: boolean;
  courseMaterialsRating: number;
  courseDurationRating: number;
  coursePacingRating: number;
  practicalWorkDurationRating: number;

  practicalWorkPreference: PracticalWorkPreference;

  trainerSkillsRating: number;
  exerciseChoiceRating: number;

  prerequisitesText: string;
  hadPrerequisites: boolean;
  prerequisiteGapImpact: PrerequisiteGapImpact | null;

  metExpectations: boolean;
  wantsAdditionalTraining: boolean;
  additionalTrainingTopic: string;

  overallTrainerScore: number;
  overallTrainingScore: number;

  specificRemarks: string;
  submittedAt?: string;
}

export type NonApplicationReason =
  | "NOT_SUITED_TO_NEEDS"
  | "CHANGE_IN_ASSIGNMENT_OR_ENVIRONMENT"
  | "TRAINING_PREMATURE"
  | "NO_OPPORTUNITY_YET"
  | "OTHER";

export interface ColdAssessment {
  id?: string;
  enrollmentId: string;
  assessmentDate: string;

  trainingOrganization: string;
  trainingTitle: string;
  trainingDuration: string;
  trainingDate: string;
  location: string;

  appliedKnowledge: boolean;
  nonApplicationReasons: NonApplicationReason[];
  otherReasonText: string;

  usedMaterialsAfterTraining: boolean;
  benefitsGained: string;
  helpedDevelopSkills: boolean;
  wantsAdditionalTraining: boolean;

  employeeRemarks: string;
  employeeSignature: string;

  managerName: string;
  trainingEffective: boolean;
  ineffectiveReason: string;
  managerRemarks: string;
  managerSignature: string;

  submittedAt?: string;
}

export interface TrainingSummary {
  trainingId: string;
  trainingHeading: string;
  totalEnrollments: number;
  completedEnrollments: number;
  completionRate: number;
  hotAssessmentsSubmitted: number;
  coldAssessmentsSubmitted: number;
  avgOverallTrainerScore: number | null;
  avgOverallTrainingScore: number | null;
  appliedKnowledgeRate: number | null;
  nonApplicationReasonBreakdown: Record<string, number>;
}

export interface EmployeeTrainingHistory {
  enrollment: Enrollment;
  training: Training;
  hotAssessment: HotAssessment | null;
  coldAssessment: ColdAssessment | null;
}

export interface AdminOverviewRow {
  enrollment: Enrollment;
  employee: Employee;
  training: Training;
  hotAssessment: HotAssessment | null;
  coldAssessment: ColdAssessment | null;
}

export interface Timesheet {
  id?: string;
  employeeId: string;
  year: number;
  month: number;
  dailyEntries: Record<string, string>; // "1"-"31" -> "8"|"L"|"HL"|"FL"|"B"|""
}

export interface TimesheetOverviewRow {
  employee: Employee;
  timesheet: Timesheet | null;
}

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "BLOCKED";
export type TaskType = "FEATURE" | "BUG" | "TASK";
export type ProjectStatus = "ACTIVE" | "COMPLETED" | "ON_HOLD";
export type SprintStatus = "PLANNED" | "ACTIVE" | "COMPLETED";

export interface SprintTask {
  id: string;
  title: string;
  assigneeId: string;
  assigneeName: string;
  storyPoints: number;
  status: TaskStatus;
  type: TaskType;
}

export interface BurndownEntry {
  date: string;
  remainingPoints: number;
}

export interface Sprint {
  id: string;
  projectId: string;
  sprintNumber: number;
  name: string;
  startDate: string;
  endDate: string;
  totalStoryPoints: number;
  completedStoryPoints: number;
  status: SprintStatus;
  tasks: SprintTask[];
  burndownActual: BurndownEntry[];
}

export interface Project {
  id: string;
  name: string;
  team: string;
  description: string;
  status: ProjectStatus;
  memberIds: string[];
}

export interface ProjectOverview {
  project: Project;
  members: Employee[];
  currentSprint: Sprint | null;
  totalSprints: number;
  completedSprints: number;
}

export type ModuleStatus = "LOCKED" | "IN_PROGRESS" | "PASSED";
export type QuestionType = "MCQ" | "SHORT_ANSWER";
export type ChatRole = "USER" | "ASSISTANT";

export interface CourseModuleSummary {
  id: string;
  title: string;
  order: number;
  status: ModuleStatus;
  bestScore: number | null;
}

export interface CourseDetail {
  id: string;
  title: string;
  modules: CourseModuleSummary[];
}

export interface CourseSummary {
  id: string;
  title: string;
  team: string | null;
}

export interface Team {
  id: string;
  name: string;
}

export interface LessonSummary {
  id: string;
  moduleId: string;
  title: string;
  difficulty: string;
}

export interface QuizQuestionPublic {
  question: string;
  type: QuestionType;
  options: string[];
}

export interface LessonDetail {
  id: string;
  moduleId: string;
  title: string;
  summary: string;
  difficulty: string;
  bulletPoints: string[];
  sourceFileName: string | null;
  driveViewLink: string | null;
}

export interface ModuleQuiz {
  moduleId: string;
  moduleTitle: string;
  quiz: QuizQuestionPublic[];
}

export interface QuizAnswer {
  selectedIndex: number | null;
  text: string | null;
}

export interface QuestionResult {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  feedback: string | null;
}

export interface QuizResult {
  score: number;
  passed: boolean;
  nextModuleUnlocked: boolean;
  questionResults: QuestionResult[];
}

export interface ModuleProgress {
  moduleId: string;
  status: ModuleStatus;
  bestScore: number;
  attempts: number;
}

export interface UserProgress {
  id: string;
  userId: string;
  courseId: string;
  moduleProgress: ModuleProgress[];
  lastActivityAt: string | null;
}

export interface ChatSession {
  id: string;
  userId: string;
  startedAt: string;
  lessonContextId: string | null;
}

export interface Citation {
  sourceFileName: string;
  heading: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: ChatRole;
  text: string;
  citations: Citation[];
  createdAt: string;
}

export interface IngestionRunSummary {
  jobId: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  filesScanned: number;
  filesSkipped: number;
  chunksCreated: number;
  lessonsGenerated: number;
  modulesGenerated: number;
  failures: string[];
  startedAt: string | null;
  finishedAt: string | null;
}

export interface ExtractedTemplateStyle {
  titleSlideTitle: string | null;
  titleSlideSubtitle: string | null;
  slideCount: number;
  styleInstruction: string;
}

export interface OnboardingQuizQuestion {
  question: string;
  type: QuestionType;
  options: string[];
  correctIndex: number;
  modelAnswer: string;
  explanation: string;
}

export interface OnboardingModule {
  id: string;
  courseId: string;
  title: string;
  order: number;
  lessonIds: string[];
  quiz: OnboardingQuizQuestion[];
  published: boolean;
}

export type AuthoredCourseStatus = "DRAFT" | "PUBLISHED";

export interface AuthoredCourse {
  id: string;
  title: string;
  team: string | null;
  createdBy: string | null;
  status: AuthoredCourseStatus;
  moduleCount: number;
  publishedModuleCount: number;
  lessonCount: number;
  category: string | null;
  difficulty: string | null;
  description: string | null;
  estimatedDurationMinutes: number | null;
  tags: string[] | null;
  thumbnailUrl: string | null;
  teams: string[] | null;
  scheduledPublishAt: string | null;
}

export interface CreateCourseRequest {
  title: string;
  team: string;
  category?: string;
  difficulty?: string;
  description?: string;
  estimatedDurationMinutes?: number;
  tags?: string[];
  thumbnailUrl?: string;
}

export interface OnboardingLesson {
  id: string;
  moduleId: string;
  title: string;
  summary: string;
  difficulty: string;
  bulletPoints: string[];
}

export interface ModuleReview {
  module: OnboardingModule;
  lessons: OnboardingLesson[];
}

export interface UploadedDocument {
  filename: string;
  contentType: string | null;
  sizeBytes: number;
  uploaderId: string | null;
  uploaderRole: string | null;
  uploadedAt: string;
}
