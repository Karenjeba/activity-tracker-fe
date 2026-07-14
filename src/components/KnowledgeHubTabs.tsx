import SectionTabs from "./SectionTabs";

export default function KnowledgeHubTabs() {
  return (
    <SectionTabs
      tabs={[
        { to: "/knowledge-hub", label: "🏠 Home", end: true },
        { to: "/knowledge-hub/my-learning", label: "🎯 My Learning" },
        { to: "/knowledge-hub/library", label: "📚 Library" },
      ]}
    />
  );
}
