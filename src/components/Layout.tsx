import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../auth/AuthContext";

export default function Layout({ children }: { children: ReactNode }) {
  const { role, employee, logout } = useAuth();

  const initials =
    role === "ADMIN" ? "A" : employee?.name?.charAt(0) ?? "?";
  const displayName =
    role === "ADMIN" ? "Admin" : employee?.name ?? "";
  const displayRole =
    role === "ADMIN"
      ? "Administrator"
      : role === "TECH_LEAD"
      ? `Tech Lead · ${employee?.team}`
      : employee?.role ?? "";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">SII</div>
          <span>SII Activity Tracker</span>
        </div>

        <nav>
          {role === "ADMIN" && (
            <>
              <NavLink to="/" end>📊 Training Dashboard</NavLink>
              <NavLink to="/catalog">📚 Training Catalog</NavLink>
              <NavLink to="/employees">👥 Employees</NavLink>
              <NavLink to="/timesheets">🗓 Timesheets</NavLink>
              <NavLink to="/project-tracker">📋 Project Tracker</NavLink>
              <NavLink to="/knowledge-hub">📚 Knowledge Hub</NavLink>
              <NavLink to="/create-course">🛠️ Create Courses</NavLink>
            </>
          )}
          {role === "TECH_LEAD" && (
            <>
              <NavLink to="/" end>📊 Dashboard</NavLink>
              <NavLink to="/project-tracker">📋 Projects</NavLink>
              <NavLink to="/tl/timesheet">🗓 Team Timesheets</NavLink>
              <NavLink to="/tl/trainings">📚 Trainings</NavLink>
              <NavLink to="/knowledge-hub">📚 Knowledge Hub</NavLink>
              <NavLink to="/create-course">🛠️ Create Courses</NavLink>
            </>
          )}
          {role === "EMPLOYEE" && (
            <>
              <NavLink to="/" end>🎓 My Trainings</NavLink>
              <NavLink to="/timesheet">🗓 My Timesheet</NavLink>
              <NavLink to="/knowledge-hub">📚 Knowledge Hub</NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar small">{initials}</div>
            <div>
              <div className="user-name">{displayName}</div>
              <div className="user-role">{displayRole}</div>
            </div>
          </div>
          <button className="btn-link" onClick={logout}>Switch User</button>
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
