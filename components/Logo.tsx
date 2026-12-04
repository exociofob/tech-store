import { useId } from "react";

type Props = {
  className?: string;
  /** Высота иконки, текст масштабируется вместе с font-size родителя */
  iconClassName?: string;
};

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={`bg-${id}`} x1="10" y1="4" x2="44" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#2e1065" />
        </linearGradient>
        <linearGradient id={`sw-${id}`} x1="3" y1="34" x2="44" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c084fc" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
        <filter id={`gl-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="9" y="4" width="36" height="38" rx="9" fill={`url(#bg-${id})`} stroke="#a78bfa" strokeOpacity=".6" />
      <g transform="rotate(12 27 23)">
        <rect x="19" y="8.5" width="16" height="29" rx="3.5" stroke="#ddd6fe" strokeWidth="2.2" />
        <path d="M24.5 9.5h5" stroke="#ddd6fe" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path
        d="M3 33.5C10 26.5 30 20 45 16.5 33 22 17 28.5 9.5 35.5 6.5 38 2.6 37 3 33.5Z"
        fill={`url(#sw-${id})`}
        filter={`url(#gl-${id})`}
      />
    </svg>
  );
}

export default function Logo({ className = "", iconClassName = "h-9 w-9" }: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={`${iconClassName} flex-shrink-0 drop-shadow-[0_0_10px_rgba(139,92,246,0.55)]`} />
      <span className="font-extrabold italic tracking-tight leading-none">
        <span className="text-white">Tech</span>
        <span className="bg-gradient-to-r from-violet-500 to-fuchsia-500 bg-clip-text pr-0.5 text-transparent">Store</span>
      </span>
    </span>
  );
}
