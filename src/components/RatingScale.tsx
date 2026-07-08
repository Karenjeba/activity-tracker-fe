import { Controller, type Control } from "react-hook-form";

interface RatingScaleProps {
  name: string;
  control: Control<any>;
  label: string;
  allowNotApplicable?: boolean;
  notApplicableFieldName?: string;
}

export default function RatingScale({
  name,
  control,
  label,
  allowNotApplicable,
  notApplicableFieldName,
}: RatingScaleProps) {
  return (
    <div className="form-group">
      <label>{label}</label>
      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <div className="rating-scale">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n}>
                <input
                  type="radio"
                  value={n}
                  checked={field.value === n}
                  onChange={() => field.onChange(n)}
                />
                <span>{n}</span>
              </label>
            ))}
            {allowNotApplicable && notApplicableFieldName && (
              <Controller
                name={notApplicableFieldName}
                control={control}
                render={({ field: naField }) => (
                  <label>
                    <input
                      type="checkbox"
                      checked={!!naField.value}
                      onChange={(e) => {
                        naField.onChange(e.target.checked);
                        if (e.target.checked) field.onChange(null);
                      }}
                    />
                    <span>Not applicable</span>
                  </label>
                )}
              />
            )}
          </div>
        )}
      />
    </div>
  );
}
