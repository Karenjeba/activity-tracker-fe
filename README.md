# SII Activity Tracker — Frontend

A React + TypeScript SPA for tracking employee training enrollments, post-training assessments, timesheets, and project/sprint progress.

## Tech Stack

| Library | Version | Purpose |
|---|---|---|
| React | 18 | UI |
| TypeScript | 5 | Type safety |
| Vite | 5 | Build tool & dev server |
| React Router | 6 | Client-side routing |
| TanStack Query | 5 | Server-state management & caching |
| React Hook Form | 7 | Form state & validation |
| Axios | 1.7 | HTTP client |
| Recharts | 2 | Charts |

## Getting Started

```bash
npm install
npm run dev        # starts dev server at http://localhost:5173
npm run build      # type-check + production build
npm run preview    # preview the production build
```

The app expects a backend API running at `http://localhost:8080/api`.

## User Roles

The login screen lets you pick a role — no passwords required.

| Role | Entry point | Access |
|---|---|---|
| **Admin** | "Continue as Admin" button | All training data, assessments, timesheets, project tracker |
| **Tech Lead** | Select your name (Tech Lead group) | Team dashboard, projects & sprints, team timesheets, training catalog |
| **Employee** | Select your name (Employee group) | Personal training history, assessment forms, personal timesheet |

## Routes

### Admin (`role === "ADMIN"`)

| Path | Page | Description |
|---|---|---|
| `/` | AdminDashboardPage | Stats overview, enrollment table with status/training filters, hot/cold feedback viewer |
| `/catalog` | TrainingCatalogPage | Browse trainings filtered by category |
| `/employees` | ListEmployeePage | Manage employee records |
| `/hot-assessments` | HotAssessmentDashboardPage | Aggregate hot-assessment analytics |
| `/cold-assessments` | ColdAssessmentDashboardPage | Aggregate cold-assessment analytics |
| `/timesheets` | AdminTimesheetPage | Timesheet overview for all employees |
| `/project-tracker` | ProjectTrackerPage | All projects with sprint/team overview |
| `/project-tracker/:projectId` | ProjectDetailPage | Sprint tasks, burndown chart, and sprint management |

### Tech Lead (`role === "TECH_LEAD"`)

| Path | Page | Description |
|---|---|---|
| `/` | TechLeadDashboardPage | Team stats: active projects, sprints, timesheets filed, trainings completed |
| `/tl/timesheet` | TechLeadTimesheetPage | Timesheet overview for the tech lead's team |
| `/tl/trainings` | TrainingCatalogPage | Training catalog |
| `/project-tracker` | ProjectTrackerPage | Projects scoped to the tech lead's team |
| `/project-tracker/:projectId` | ProjectDetailPage | Sprint detail & management |

### Employee (`role === "EMPLOYEE"`)

| Path | Page | Description |
|---|---|---|
| `/` | EmployeeDashboardPage | Personal training history with enrollment stats and feedback status |
| `/enrollments/:enrollmentId/hot-assessment` | HotAssessmentFormPage | Post-training (immediate) feedback form |
| `/enrollments/:enrollmentId/cold-assessment` | ColdAssessmentFormPage | Cold (delayed) post-training feedback form including manager evaluation |
| `/timesheet` | TimesheetPage | Monthly timesheet with per-day entry and summary |

## Key Features

### Training Catalog
Trainings are categorised as `TECHNICAL`, `SOFT_SKILLS`, or `PROJECT_MANAGEMENT`. The catalog supports filtering by category.

### Assessments
- **Hot Assessment** — filled immediately after training. Captures ratings (1–5) for facilities, equipment, course materials, duration, pacing, practical work, trainer skills, and overall scores. Supports a "Not Applicable" toggle for equipment.
- **Cold Assessment** — filled weeks/months later. Captures whether the employee applied the knowledge, benefits gained, skill development, and a manager evaluation section.

Both forms are only accessible once an enrollment status is `COMPLETED`.

### Timesheets
Employees log daily activity with these codes:

| Code | Meaning |
|---|---|
| `8` | 8 billable hours |
| `4` | 4 billable hours |
| `L` | Full leave day |
| `HL` | Half leave (4 billable hours + 0.5 leave day) |
| `FL` | Float leave |
| `B` | Bench |

Weekends are automatically greyed out. A summary card shows totals for billable hours, leave days, float leave, and bench days.

### Project Tracker
Projects have statuses (`ACTIVE`, `COMPLETED`, `ON_HOLD`) and belong to a team. Each project has sprints with story points, tasks (with assignee, type, and status), and a burndown chart.

## Project Structure

```
src/
├── api/
│   └── client.ts          # Axios instance + typed API modules
├── auth/
│   └── AuthContext.tsx    # Role-based auth context (ADMIN | TECH_LEAD | EMPLOYEE)
├── components/
│   ├── Layout.tsx         # App shell / navigation
│   ├── RatingScale.tsx    # 1–5 radio scale with optional N/A toggle
│   └── AssessmentDetailModal.tsx  # Hot/cold assessment detail modal
├── pages/                 # One file per route
├── types/
│   └── index.ts           # All shared TypeScript types
└── main.tsx               # App entry — QueryClient + BrowserRouter
```

## API Modules

All requests target `http://localhost:8080/api`.

| Export | Endpoints |
|---|---|
| `trainingsApi` | `GET /trainings`, `GET /trainings/:id`, `POST /trainings` |
| `employeesApi` | `GET /employees`, `GET /employees/:id`, `POST /employees` |
| `enrollmentsApi` | `GET /enrollments`, `POST /enrollments`, `PATCH /enrollments/:id/status` |
| `hotAssessmentApi` | `GET /assessments/hot/by-enrollment/:id`, `POST /assessments/hot` |
| `coldAssessmentApi` | `GET /assessments/cold/by-enrollment/:id`, `POST /assessments/cold` |
| `reportsApi` | `GET /reports/training/:id/summary`, `GET /reports/employee/:id/history`, `GET /reports/overview` |
| `timesheetApi` | `GET /timesheets`, `PUT /timesheets`, `GET /timesheets/overview` |
| `projectApi` | `GET /projects`, `GET /projects/overview`, `GET /projects/:id`, `PUT /projects/:id`, `GET /projects/:id/sprints`, `PUT /sprints/:id` |
