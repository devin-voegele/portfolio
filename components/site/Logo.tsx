/**
 * Logo: a V made of two slanted blades — one follows the text colour, the other
 * is the violet accent (night where the ground is violet). Reads as a V and a bird.
 */
export function Logo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="Devin Vögele"
      className={className}
    >
      <path fill="currentColor" d="M3 6h11l9 27-6 9z" />
      <path fill="var(--logo-accent, #7043ec)" className="transition-[fill] duration-500" d="M45 6H34l-9 27 6 9z" />
    </svg>
  )
}
