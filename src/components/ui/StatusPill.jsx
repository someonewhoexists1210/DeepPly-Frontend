const styles = {
  win: 'bg-emerald-950 text-emerald-400 border-emerald-900',
  draw: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  loss: 'bg-rose-950 text-rose-400 border-rose-900',
}

export default function StatusPill({ result }) {
  let normalized = "draw"
  if (typeof result == 'number'){
    if (result == 2) {
        normalized = 'win'
    }
    else if (result == 1) {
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
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-wide ${className}`}
    >
      {normalized.charAt(0).toUpperCase() + normalized.slice(1)}
    </span>
  )
}