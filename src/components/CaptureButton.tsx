/** Bouton de capture : rond blanc entouré de jaune */
export function CaptureButton({
  onClick,
  disabled,
  label = 'Prendre la photo',
  size = 78,
}: {
  onClick: () => void
  disabled?: boolean
  label?: string
  size?: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      style={{ width: size, height: size }}
      className="rounded-full border-[5px] border-gold p-[5px] disabled:opacity-40 active:scale-95 transition-transform"
    >
      <span className="block h-full w-full rounded-full bg-white" />
    </button>
  )
}
