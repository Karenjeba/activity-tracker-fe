import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { employeesApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export default function LoginPage() {
  const { loginAsAdmin, loginAsEmployee } = useAuth();
  const [selectedId, setSelectedId] = useState("");

  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: employeesApi.getAll,
  });

  const selectedEmp = employees?.find((e) => e.id === selectedId);
  const roleLabel =
    selectedEmp?.systemRole === "TECH_LEAD" ? "Tech Lead" : "Employee";

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-logo">SII</div>
        <h1>SII Activity Tracker</h1>
        <p className="login-subtitle">Sign in to continue</p>

        <button className="btn btn-block" onClick={loginAsAdmin}>
          Continue as Admin
        </button>

        <div className="login-divider"><span>or</span></div>

        <div className="form-group">
          <label>Select your name</label>
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            <option value="">— Choose —</option>
            <optgroup label="Tech Leads">
              {employees
                ?.filter((e) => e.systemRole === "TECH_LEAD")
                .map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.team})
                  </option>
                ))}
            </optgroup>
            <optgroup label="Employees">
              {employees
                ?.filter((e) => e.systemRole !== "TECH_LEAD")
                .map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} — {emp.role}
                  </option>
                ))}
            </optgroup>
          </select>
        </div>

        {selectedEmp && (
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 10, textAlign: "left" }}>
            Signing in as <strong>{roleLabel}</strong> · {selectedEmp.team}
          </div>
        )}

        <button
          className="btn btn-secondary btn-block"
          disabled={!selectedId}
          onClick={() => {
            if (selectedEmp) loginAsEmployee(selectedEmp);
          }}
        >
          Continue{selectedEmp ? ` as ${roleLabel}` : ""}
        </button>
      </div>
    </div>
  );
}
