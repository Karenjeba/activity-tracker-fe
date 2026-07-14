import { useQuery } from "@tanstack/react-query";
import { adminCourseApi } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import SectionTabs from "./SectionTabs";

/** Returns the createdBy filter for authored-course queries: admin sees everything. */
export function useAuthoredCoursesFilter(): string | undefined {
  const { role, employee } = useAuth();
  return role === "ADMIN" ? undefined : employee?.id;
}

export default function CreateCourseTabs() {
  const createdBy = useAuthoredCoursesFilter();

  const { data: courses } = useQuery({
    queryKey: ["authored-courses", createdBy ?? "all"],
    queryFn: () => adminCourseApi.list(createdBy),
  });

  const draftCount = courses?.filter((c) => c.status === "DRAFT").length;

  return (
    <SectionTabs
      tabs={[
        { to: "/create-course", label: "📦 My Courses", end: true },
        { to: "/create-course/drafts", label: "📝 Drafts", count: draftCount },
        { to: "/create-course/new", label: "✨ Create New" },
      ]}
    />
  );
}
