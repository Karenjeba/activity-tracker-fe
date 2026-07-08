import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { coldAssessmentApi } from "../api/client";
import type { ColdAssessment, NonApplicationReason } from "../types";

const reasonOptions: { value: NonApplicationReason; label: string }[] = [
  { value: "NOT_SUITED_TO_NEEDS", label: "The training was not suited to my needs" },
  { value: "CHANGE_IN_ASSIGNMENT_OR_ENVIRONMENT", label: "Change in assignment/technical environment" },
  { value: "TRAINING_PREMATURE", label: "The training was premature compared to the need" },
  { value: "NO_OPPORTUNITY_YET", label: "No opportunity has yet arisen to apply it" },
  { value: "OTHER", label: "Other" },
];

export default function ColdAssessmentFormPage() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const navigate = useNavigate();

  const { register, handleSubmit, watch } = useForm<ColdAssessment>({
    defaultValues: {
      enrollmentId,
      appliedKnowledge: true,
      nonApplicationReasons: [],
      usedMaterialsAfterTraining: true,
      helpedDevelopSkills: true,
      wantsAdditionalTraining: false,
      trainingEffective: true,
    },
  });

  const appliedKnowledge = watch("appliedKnowledge");
  const reasons = watch("nonApplicationReasons");
  const trainingEffective = watch("trainingEffective");

  const submit = useMutation({
    mutationFn: (data: ColdAssessment) => coldAssessmentApi.submit(data),
    onSuccess: () => {
      alert("Cold assessment submitted");
      navigate(-1);
    },
  });

  return (
    <div>
      <h2>Cold Post-Training Assessment</h2>
      <form className="card" onSubmit={handleSubmit((data) => submit.mutate(data))}>
        <div className="form-group">
          <label>Date</label>
          <input type="date" {...register("assessmentDate")} required />
        </div>

        <div className="section-title">Training Information</div>
        <div className="grid grid-3">
          <div className="form-group">
            <label>Name of the Training Organization</label>
            <input type="text" {...register("trainingOrganization")} />
          </div>
          <div className="form-group">
            <label>Title of the Training</label>
            <input type="text" {...register("trainingTitle")} />
          </div>
          <div className="form-group">
            <label>Duration (days or hours)</label>
            <input type="text" {...register("trainingDuration")} />
          </div>
          <div className="form-group">
            <label>Date of the Training</label>
            <input type="date" {...register("trainingDate")} />
          </div>
          <div className="form-group">
            <label>Location</label>
            <input type="text" {...register("location")} />
          </div>
        </div>

        <div className="section-title">Employee Evaluation</div>

        <div className="form-group">
          <label>As part of your work, have you applied the knowledge and skills provided during this training?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("appliedKnowledge", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("appliedKnowledge", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        {appliedKnowledge === false && (
          <div className="form-group">
            <label>Please provide the reason:</label>
            {reasonOptions.map((r) => (
              <div key={r.value} style={{ marginBottom: 4 }}>
                <label style={{ fontWeight: 400 }}>
                  <input type="checkbox" value={r.value} {...register("nonApplicationReasons")} /> {r.label}
                </label>
              </div>
            ))}
            {reasons?.includes("OTHER") && (
              <input type="text" placeholder="Please specify" {...register("otherReasonText")} />
            )}
          </div>
        )}

        <div className="form-group">
          <label>Have you used the training materials after completing the training?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("usedMaterialsAfterTraining", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("usedMaterialsAfterTraining", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        <div className="form-group">
          <label>What benefits have you gained from this training?</label>
          <textarea rows={3} {...register("benefitsGained")} />
        </div>

        <div className="form-group">
          <label>Has it helped you develop your skills?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("helpedDevelopSkills", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("helpedDevelopSkills", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        <div className="form-group">
          <label>Would you like additional training?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("wantsAdditionalTraining", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("wantsAdditionalTraining", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        <div className="grid grid-3">
          <div className="form-group">
            <label>Specific Remarks</label>
            <textarea rows={2} {...register("employeeRemarks")} />
          </div>
          <div className="form-group">
            <label>Trainee's Signature</label>
            <input type="text" {...register("employeeSignature")} />
          </div>
        </div>

        <div className="section-title">Manager's Evaluation</div>

        <div className="grid grid-3">
          <div className="form-group">
            <label>Manager's Name</label>
            <input type="text" {...register("managerName")} />
          </div>
        </div>

        <div className="form-group">
          <label>Was the training effective?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("trainingEffective", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("trainingEffective", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        {trainingEffective === false && (
          <div className="form-group">
            <label>If No, why?</label>
            <textarea rows={2} {...register("ineffectiveReason")} />
          </div>
        )}

        <div className="grid grid-3">
          <div className="form-group">
            <label>Manager's Remarks</label>
            <textarea rows={2} {...register("managerRemarks")} />
          </div>
          <div className="form-group">
            <label>Manager's Signature</label>
            <input type="text" {...register("managerSignature")} />
          </div>
        </div>

        <button className="btn" type="submit" disabled={submit.isPending}>
          {submit.isPending ? "Submitting..." : "Submit Assessment"}
        </button>
      </form>
    </div>
  );
}
