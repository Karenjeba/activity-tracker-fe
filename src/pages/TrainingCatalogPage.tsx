import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { trainingsApi } from "../api/client";
import type { Category } from "../types";

const categoryLabel: Record<Category, string> = {
  TECHNICAL: "Technical",
  SOFT_SKILLS: "Soft Skills",
  PROJECT_MANAGEMENT: "Project Management",
};

export default function TrainingCatalogPage() {
  const [filter, setFilter] = useState<Category | "">("");

  const { data: trainings, isLoading } = useQuery({
    queryKey: ["trainings", filter],
    queryFn: () => trainingsApi.getAll(filter || undefined),
  });

  return (
    <div>
      <h2>Training Catalog</h2>
      <div className="card">
        <div className="form-group" style={{ maxWidth: 280 }}>
          <label>Filter by category</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value as Category | "")}>
            <option value="">All</option>
            <option value="TECHNICAL">Technical</option>
            <option value="SOFT_SKILLS">Soft Skills</option>
            <option value="PROJECT_MANAGEMENT">Project Management</option>
          </select>
        </div>

        {isLoading && <p>Loading...</p>}

        <table>
          <thead>
            <tr>
              <th>Heading</th>
              <th>Category</th>
              <th>Link</th>
            </tr>
          </thead>
          <tbody>
            {trainings?.map((t) => (
              <tr key={t.id}>
                <td>{t.heading}</td>
                <td>
                  <span className={`badge badge-${t.category.toLowerCase()}`}>
                    {categoryLabel[t.category]}
                  </span>
                </td>
                <td>
                  <a href={t.url} target="_blank" rel="noreferrer">
                    Open course →
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
