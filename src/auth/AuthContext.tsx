import { createContext, useContext, useState, type ReactNode } from "react";
import type { Employee } from "../types";

export type Role = "ADMIN" | "TECH_LEAD" | "EMPLOYEE";

interface AuthState {
  role: Role | null;
  employee: Employee | null;
  loginAsAdmin: () => void;
  loginAsEmployee: (employee: Employee) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);

  const loginAsAdmin = () => {
    setRole("ADMIN");
    setEmployee(null);
  };

  const loginAsEmployee = (emp: Employee) => {
    setRole(emp.systemRole === "TECH_LEAD" ? "TECH_LEAD" : "EMPLOYEE");
    setEmployee(emp);
  };

  const logout = () => {
    setRole(null);
    setEmployee(null);
  };

  return (
    <AuthContext.Provider value={{ role, employee, loginAsAdmin, loginAsEmployee, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
