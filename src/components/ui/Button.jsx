const baseClasses =
  'inline-flex items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 disabled:cursor-not-allowed disabled:opacity-50'

const variants = {
  primary:
    'bg-blue-600 text-white hover:bg-blue-500',
  secondary:
    'border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white',
  ghost: 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100',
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