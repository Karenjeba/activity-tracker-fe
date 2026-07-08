import { useState } from "react";
import type { AdminOverviewRow } from "../types";

interface Props {
  row: AdminOverviewRow;
  initialTab: "hot" | "cold";
  onClose: () => void;
}

const reasonLabels: Record<string, string> = {
  NOT_SUITED_TO_NEEDS: "Not suited to needs",
  CHANGE_IN_ASSIGNMENT_OR_ENVIRONMENT: "Change in assignment/environment",
  TRAINING_PREMATURE: "Training was premature",
  NO_OPPORTUNITY_YET: "No opportunity yet",
  OTHER: "Other",
};

export default function AssessmentDetailModal({ row, initialTab, onClose }: Props) {
  const [tab, setTab] = useState<"hot" | "cold">(initialTab);
  const hot = row.hotAssessment;
  const cold = row.coldAssessment;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>{row.employee?.name}</h3>
            <p className="page-subtitle">{row.training?.heading}</p>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="tabs">
          <button className={`tab ${tab === "hot" ? "active" : ""}`} onClick={() => setTab("hot")} disabled={!hot}>
            Hot Assessment
          </button>
          <button className={`tab ${tab === "cold" ? "active" : ""}`} onClick={() => setTab("cold")} disabled={!cold}>
            Cold Assessment
          </button>
        </div>

        <div className="modal-body">
          {tab === "hot" && hot && (
            <div className="detail-grid">
              <Detail label="Trainer" value={hot.trainerName || "—"} />
              <Detail label="Training Date" value={hot.trainingDate} />
              <Detail label="Reception/Facilities" value={`${hot.receptionFacilitiesRating} / 5`} />
              <Detail label="Equipment" value={hot.equipmentNotApplicable ? "N/A" : `${hot.equipmentRating} / 5`} />
              <Detail label="Course Materials" value={`${hot.courseMaterialsRating} / 5`} />
              <Detail label="Course Duration" value={`${hot.courseDurationRating} / 5`} />
              <Detail label="Pacing" value={`${hot.coursePacingRating} / 5`} />
              <Detail label="Practical Work Duration" value={`${hot.practicalWorkDurationRating} / 5`} />
              <Detail label="Practical Work Preference" value={hot.practicalWorkPreference} />
              <Detail label="Trainer Skills" value={`${hot.trainerSkillsRating} / 5`} />
              <Detail label="Choice of Exercises" value={`${hot.exerciseChoiceRating} / 5`} />
              <Detail label="Had Prerequisites?" value={hot.hadPrerequisites ? "Yes" : "No"} />
              {!hot.hadPrerequisites && (
                <Detail label="Gap Hindered?" value={hot.prerequisiteGapImpact ?? "—"} />
              )}
              <Detail label="Met Expectations?" value={hot.metExpectations ? "Yes" : "No"} />
              <Detail label="Wants Additional Training?" value={hot.wantsAdditionalTraining ? "Yes" : "No"} />
              {hot.wantsAdditionalTraining && (
                <Detail label="Additional Training Topic" value={hot.additionalTrainingTopic || "—"} wide />
              )}
              <Detail label="Overall Trainer Score" value={`${hot.overallTrainerScore} / 5`} highlight />
              <Detail label="Overall Training Score" value={`${hot.overallTrainingScore} / 5`} highlight />
              {hot.specificRemarks && <Detail label="Remarks" value={hot.specificRemarks} wide />}
            </div>
          )}

          {tab === "cold" && cold && (
            <div className="detail-grid">
              <Detail label="Assessment Date" value={cold.assessmentDate} />
              <Detail label="Training Organization" value={cold.trainingOrganization || "—"} />
              <Detail label="Training Title" value={cold.trainingTitle || "—"} />
              <Detail label="Duration" value={cold.trainingDuration || "—"} />
              <Detail label="Location" value={cold.location || "—"} />
              <Detail label="Applied Knowledge?" value={cold.appliedKnowledge ? "Yes" : "No"} highlight />
              {!cold.appliedKnowledge && (
                <Detail
                  label="Reasons"
                  value={(cold.nonApplicationReasons || []).map((r) => reasonLabels[r] ?? r).join(", ") || "—"}
                  wide
                />
              )}
              <Detail label="Used Materials After?" value={cold.usedMaterialsAfterTraining ? "Yes" : "No"} />
              <Detail label="Helped Develop Skills?" value={cold.helpedDevelopSkills ? "Yes" : "No"} />
              <Detail label="Wants Additional Training?" value={cold.wantsAdditionalTraining ? "Yes" : "No"} />
              {cold.benefitsGained && <Detail label="Benefits Gained" value={cold.benefitsGained} wide />}
              {cold.employeeRemarks && <Detail label="Employee Remarks" value={cold.employeeRemarks} wide />}
              <Detail label="Manager" value={cold.managerName || "—"} />
              <Detail label="Training Effective (Manager)?" value={cold.trainingEffective ? "Yes" : "No"} highlight />
              {!cold.trainingEffective && cold.ineffectiveReason && (
                <Detail label="Why Not Effective" value={cold.ineffectiveReason} wide />
              )}
              {cold.managerRemarks && <Detail label="Manager Remarks" value={cold.managerRemarks} wide />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value, wide, highlight }: { label: string; value: string; wide?: boolean; highlight?: boolean }) {
  return (
    <div className={`detail-item ${wide ? "wide" : ""} ${highlight ? "highlight" : ""}`}>
      <div className="detail-label">{label}</div>
      <div className="detail-value">{value}</div>
    </div>
  );
}
