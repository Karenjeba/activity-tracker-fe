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
