import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export function PasswordField({ id, label, error, ...inputProps }) {
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-[#F5F3FF]">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 py-3 pr-12 text-sm text-[#F5F3FF] outline-none placeholder:text-[#71717A] focus:border-[#8B5CF6]"
          {...inputProps}
        />
        <button
          type="button"
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#A1A1AA] hover:text-[#F5F3FF]"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-xs text-[#FCA5A5]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
