export function FormAlert({ type = 'error', children }) {
  const isError = type === 'error'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm ${
        isError
          ? 'border-[#FCA5A5]/30 bg-[#FCA5A5]/10 text-[#FCA5A5]'
          : 'border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#C4B5FD]'
      }`}
    >
      {children}
    </div>
  )
}
