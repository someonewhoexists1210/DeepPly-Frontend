export default function Modal({
  isOpen,
  title,
  onClose,
  children,
  disableClose = false,
}) {
  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-night-950/80 backdrop-blur-sm"
        onClick={() => {
          if (!disableClose) {
            onClose()
          }
        }}
        aria-label="Close modal"
      />

      <div className="panel relative z-10 w-full max-w-2xl p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-xl font-bold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={disableClose}
            className="rounded-md p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}