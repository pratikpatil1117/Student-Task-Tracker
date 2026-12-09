interface BrandLogoProps {
  className?: string;
  title?: string;
}

export default function BrandLogo({ className, title = 'Daylight' }: BrandLogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label={title}
    >
      <rect x="3" y="3" width="42" height="42" rx="15" fill="#151517" />
      <path d="M24 8.5a15.5 15.5 0 1 0 15.5 15.5" stroke="#8A8D93" strokeWidth="2.5" strokeLinecap="round" />
      <path d="m15.7 24.7 5.3 5.2 12.8-13" stroke="#A9C8E2" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36.6 8.9v5.5m-2.75-2.75h5.5" stroke="#C8102E" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
