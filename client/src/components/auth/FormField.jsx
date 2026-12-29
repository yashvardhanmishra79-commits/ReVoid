export function FormField({ id, label, error, hint, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-[#F5F3FF]">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 py-3 text-sm text-[#F5F3FF] outline-none placeholder:text-[#71717A] focus:border-[#8B5CF6]"
        {...inputProps}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-2 text-xs leading-5 text-[#A1A1AA]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-xs text-[#FCA5A5]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
