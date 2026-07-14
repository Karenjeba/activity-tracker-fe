import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

interface RatingScaleProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  label: string;
  allowNotApplicable?: boolean;
  notApplicableFieldName?: Path<T>;
}

export default function RatingScale<T extends FieldValues>({
  name,
  control,
  label,
  allowNotApplicable,
  notApplicableFieldName,
}: RatingScaleProps<T>) {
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
