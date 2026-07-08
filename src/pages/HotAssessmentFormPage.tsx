import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { hotAssessmentApi } from "../api/client";
import RatingScale from "../components/RatingScale";
import type { HotAssessment } from "../types";

export default function HotAssessmentFormPage() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const navigate = useNavigate();

  const { control, register, handleSubmit, watch } = useForm<HotAssessment>({
    defaultValues: {
      enrollmentId,
      equipmentNotApplicable: false,
      practicalWorkPreference: "SAME",
      hadPrerequisites: true,
      metExpectations: true,
      wantsAdditionalTraining: false,
    },
  });

  const hadPrerequisites = watch("hadPrerequisites");
  const wantsAdditionalTraining = watch("wantsAdditionalTraining");

  const submit = useMutation({
    mutationFn: (data: HotAssessment) => hotAssessmentApi.submit(data),
    onSuccess: () => {
      alert("Hot assessment submitted");
      navigate(-1);
    },
  });

  return (
    <div>
      <h2>Post-Training Assessment (Hot)</h2>
      <form className="card" onSubmit={handleSubmit((data) => submit.mutate(data))}>
        <div className="grid grid-3">
          <div className="form-group">
            <label>Trainer's Name (optional)</label>
            <input type="text" {...register("trainerName")} />
          </div>
          <div className="form-group">
            <label>Date</label>
            <input type="date" {...register("trainingDate")} required />
          </div>
        </div>

        <div className="section-title">Ratings — From 1 (worst) to 5 (best)</div>

        <RatingScale name="receptionFacilitiesRating" control={control} label="Reception / Facilities" />
        <RatingScale
          name="equipmentRating"
          control={control}
          label="Equipment"
          allowNotApplicable
          notApplicableFieldName="equipmentNotApplicable"
        />
        <RatingScale name="courseMaterialsRating" control={control} label="Course Materials" />
        <RatingScale name="courseDurationRating" control={control} label="Duration of the Course" />
        <RatingScale name="coursePacingRating" control={control} label="Pacing of the Course" />
        <RatingScale
          name="practicalWorkDurationRating"
          control={control}
          label="Duration of Practical Work in relation to Course Duration"
        />

        <div className="form-group">
          <label>What would you have preferred?</label>
          <div className="radio-row">
            <label><input type="radio" value="LESS" {...register("practicalWorkPreference")} /> Less Practical Work</label>
            <label><input type="radio" value="SAME" {...register("practicalWorkPreference")} /> Same</label>
            <label><input type="radio" value="MORE" {...register("practicalWorkPreference")} /> More Practical Work</label>
          </div>
        </div>

        <RatingScale name="trainerSkillsRating" control={control} label="Trainer's Technical and Pedagogical Skills" />
        <RatingScale name="exerciseChoiceRating" control={control} label="Choice of Exercises to Illustrate the Topic" />

        <div className="section-title">Prerequisites</div>

        <div className="form-group">
          <label>Prerequisites for Attending the Training</label>
          <textarea rows={2} {...register("prerequisitesText")} />
        </div>

        <div className="form-group">
          <label>Did you have these prerequisites?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("hadPrerequisites", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("hadPrerequisites", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        {hadPrerequisites === false && (
          <div className="form-group">
            <label>If you lacked prerequisites, did it hinder you?</label>
            <div className="radio-row">
              <label><input type="radio" value="NO" {...register("prerequisiteGapImpact")} /> No</label>
              <label><input type="radio" value="PARTIALLY" {...register("prerequisiteGapImpact")} /> Partially</label>
              <label><input type="radio" value="YES" {...register("prerequisiteGapImpact")} /> Yes</label>
            </div>
          </div>
        )}

        <div className="section-title">Overall</div>

        <div className="form-group">
          <label>Did the training meet your expectations?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("metExpectations", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("metExpectations", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        <div className="form-group">
          <label>Would you like additional training?</label>
          <div className="radio-row">
            <label><input type="radio" value="true" {...register("wantsAdditionalTraining", { setValueAs: (v) => v === "true" })} /> Yes</label>
            <label><input type="radio" value="false" {...register("wantsAdditionalTraining", { setValueAs: (v) => v === "true" })} /> No</label>
          </div>
        </div>

        {wantsAdditionalTraining && (
          <div className="form-group">
            <label>If yes, why and on which topic?</label>
            <textarea rows={2} {...register("additionalTrainingTopic")} />
          </div>
        )}

        <RatingScale name="overallTrainerScore" control={control} label="Overall Assessment of the Trainer" />
        <RatingScale name="overallTrainingScore" control={control} label="Overall Assessment of the Training" />

        <div className="form-group">
          <label>Specific Remarks</label>
          <textarea rows={3} {...register("specificRemarks")} />
        </div>

        <button className="btn" type="submit" disabled={submit.isPending}>
          {submit.isPending ? "Submitting..." : "Submit Assessment"}
        </button>
      </form>
    </div>
  );
}
