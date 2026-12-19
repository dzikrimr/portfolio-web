interface BrandLogoProps {
  className?: string;
  surfaceColor?: string;
}

/**
 * Option 9 — dspace Ring: Monochrome geometric "D" wrapped by a space orbit ring.
 */
export const BrandLogo = ({
  className = 'w-9 h-9',
  surfaceColor = 'var(--surface-canvas)',
}: BrandLogoProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 96 96"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <ellipse
      cx="48"
      cy="48"
      rx="38"
      ry="15"
      transform="rotate(-24 48 48)"
      stroke="currentColor"
      strokeWidth="5.5"
      opacity="0.38"
    />
    <path
      d="M31 24H47C59.5 24 68 33.5 68 48C68 62.5 59.5 72 47 72H31V24Z"
      fill={surfaceColor}
      stroke="currentColor"
      strokeWidth="8.5"
      strokeLinejoin="round"
    />
    <path
      d="M13 62C25 66 56 56 83 34"
      stroke="currentColor"
      strokeWidth="5.5"
      strokeLinecap="round"
    />
  </svg>
);
