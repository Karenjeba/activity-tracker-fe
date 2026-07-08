import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { employeesApi } from "../api/client";

export default function ListEmployeePage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");

  const { data: employees } = useQuery({
    queryKey: ["employees"],
    queryFn: employeesApi.getAll,
  });

  const createEmployee = useMutation({
    mutationFn: employeesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setName("");
      setEmail("");
      setRole("");
    },
  });

  return (
    <div>
      <div className="page-header">
        <h2>SII Employees</h2>
        <p className="page-subtitle">List all Employees in the organization</p>
      </div>

   
      <div className="card">
        <h3>Employees ({employees?.length ?? 0})</h3>
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th></tr>
          </thead>
          <tbody>
            {employees?.map((e) => (
              <tr key={e.id}>
                <td>{e.name}</td>
                <td>{e.email}</td>
                <td>{e.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
