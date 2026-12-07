export const fieldClass =
  "mt-2 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-moss";

export function Field({
  label,
  name,
  type = "text",
  autoComplete,
  required,
  placeholder,
  minLength,
  hint,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  placeholder?: string;
  minLength?: number;
  hint?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        placeholder={placeholder}
        minLength={minLength}
        defaultValue={defaultValue}
        className={fieldClass}
      />
      {hint ? <p className="mt-2 text-xs leading-5 text-muted">{hint}</p> : null}
    </div>
  );
}
