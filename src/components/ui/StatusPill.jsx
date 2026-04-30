const styles = {
  win: 'bg-emerald-500/20 text-emerald-300 border-emerald-300/35',
  draw: 'bg-amber-500/20 text-amber-300 border-amber-300/35',
  loss: 'bg-rose-500/20 text-rose-300 border-rose-300/35',
}

export default function StatusPill({ result }) {
  let normalized = "draw"
  if (typeof result == 'number'){
    if (result == 1) {
        normalized = 'win'
    }
    else if (result == 0.5) {
        normalized = 'draw'
    }
    else if (result == 0) {
        normalized = 'loss'
    }
    else {
        normalized = 'draw'
    }
  } else {
    normalized = result?.toLowerCase() ?? 'draw'
  }

  const className = styles[normalized] ?? styles.draw

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${className}`}
    >
      {normalized.charAt(0).toUpperCase() + normalized.slice(1)}
    </span>
  )
}