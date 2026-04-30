export default function InputField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`w-full rounded-lg border bg-night-900/60 px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-ocean-400 focus:outline-none focus:ring-2 focus:ring-ocean-500/40 ${
          error ? 'border-rose-400/70' : 'border-white/15'
        }`}
      />
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  )
}