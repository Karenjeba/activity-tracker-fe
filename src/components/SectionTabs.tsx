import { NavLink } from "react-router-dom";

export interface SectionTab {
  to: string;
  label: string;
  end?: boolean;
  count?: number;
}

export default function SectionTabs({ tabs }: { tabs: SectionTab[] }) {
  return (
    <div className="pt-tabs">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `pt-tab ${isActive ? "pt-tab-active" : ""}`}
        >
          {tab.label}
          {tab.count != null && tab.count > 0 && <span className="pt-tab-count">{tab.count}</span>}
        </NavLink>
      ))}
    </div>
  );
}
