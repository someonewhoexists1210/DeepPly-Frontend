const baseClasses =
  'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-400 focus-visible:ring-offset-2 focus-visible:ring-offset-night-900 disabled:cursor-not-allowed disabled:opacity-60'

const variants = {
  primary:
    'bg-ocean-500 text-white hover:bg-ocean-400 shadow-[0_8px_24px_rgba(46,164,255,0.35)]',
  secondary:
    'border border-ocean-300/50 bg-ocean-500/10 text-ocean-300 hover:bg-ocean-500/20',
  ghost: 'text-slate-200 hover:bg-white/10',
}

export default function Button({
  as: Component = 'button',
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}) {
  const variantClass = variants[variant] ?? variants.primary
  const classes = `${baseClasses} ${variantClass} ${className}`.trim()

  if (Component === 'button') {
    return <button type={type} className={classes} {...props} />
  }

  return <Component className={classes} {...props} />
}