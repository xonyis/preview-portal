"use client";

export function ConfirmSubmit({
  action,
  message,
  label,
  hidden,
  className,
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  label: string;
  hidden: Record<string, string>;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" className={className}>
        {label}
      </button>
    </form>
  );
}
