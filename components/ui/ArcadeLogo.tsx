export function ArcadeLogo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 60"
      className={className}
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* marquee */}
      <rect x="6" y="1.5" width="36" height="11" rx="3" fill="#1A1D42" stroke="#22D3EE" strokeWidth="2.4" />
      <rect x="12" y="5.5" width="24" height="3.5" rx="1.4" fill="#EC1C7A" />
      {/* screen */}
      <rect x="2.5" y="14.5" width="43" height="27" rx="4.5" fill="#0D0E29" stroke="#1D63ED" strokeWidth="2.4" />
      <rect x="8" y="19.5" width="32" height="17" rx="2.5" fill="#121432" stroke="#9D4EDD" strokeWidth="1.8" />
      <polygon points="20.5,24 20.5,32 28.5,28" fill="#7CFC00" />
      {/* control deck */}
      <rect x="7.5" y="43" width="33" height="6.5" rx="2.2" fill="#1A1D42" stroke="#22D3EE" strokeWidth="2" />
      <circle cx="15.5" cy="46.2" r="1.9" fill="#FFC700" />
      <rect x="25.5" y="44.7" width="3.4" height="3.4" rx="1" fill="#EC1C7A" />
      <rect x="31.5" y="44.7" width="3.4" height="3.4" rx="1" fill="#22D3EE" />
      {/* base */}
      <rect x="10" y="51.5" width="28" height="5.5" rx="2" fill="#EC1C7A" />
    </svg>
  );
}
