export const fieldClass = "input mt-2";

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
  dark,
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
  /** Pour un fond noir : libellé blanc, aide en gris clair. */
  dark?: boolean;
}) {
  return (
    <div>
      <label className={`label ${dark ? "text-white" : ""}`} htmlFor={name}>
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
        className={`${fieldClass} ${dark ? "border-white/20 bg-white/5 text-white placeholder:text-white/35 focus:border-white/50 focus:outline-none focus:ring-0 focus:shadow-none" : ""}`}
      />
      {hint ? <p className={`hint ${dark ? "text-white/60" : ""}`}>{hint}</p> : null}
    </div>
  );
}
