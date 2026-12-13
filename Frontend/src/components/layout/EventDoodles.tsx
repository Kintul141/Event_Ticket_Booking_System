// Animated hand-drawn style concert and party SVG doodles for decorative page backdrops.

interface EventDoodlesProps {
  variant?: 'hero' | 'subtle';
}

export function EventDoodles({ variant = 'hero' }: EventDoodlesProps) {
  const baseTone =
    variant === 'hero' ? 'text-slate-800/20' : 'text-violet-700/15';
  const accentTone =
    variant === 'hero' ? 'text-violet-600/35' : 'text-violet-500/25';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Spinning Vinyl Record */}
      <svg
        viewBox="0 0 100 100"
        className={`absolute -top-6 right-[8%] h-24 w-24 animate-spin-slow ${baseTone}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <circle cx="50" cy="50" r="44" />
        <circle cx="50" cy="50" r="32" strokeDasharray="18 8" />
        <circle cx="50" cy="50" r="20" strokeDasharray="10 6" />
        <circle cx="50" cy="50" r="9" fill="currentColor" fillOpacity="0.18" />
        <circle cx="50" cy="50" r="3" fill="currentColor" />
      </svg>

      {/* Floating Boombox */}
      {variant === 'hero' && (
        <svg
          viewBox="0 0 120 90"
          className={`hidden md:block absolute top-14 left-[3%] h-20 w-24 animate-float-slow ${baseTone}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M35 28V16a6 6 0 0 1 6-6h38a6 6 0 0 1 6 6v12" />
          <rect x="14" y="28" width="92" height="50" rx="10" />
          <circle cx="36" cy="55" r="14" />
          <circle cx="36" cy="55" r="5" />
          <circle cx="84" cy="55" r="14" />
          <circle cx="84" cy="55" r="5" />
          <rect x="52" y="38" width="16" height="8" rx="2" />
          <line x1="54" y1="56" x2="66" y2="56" />
          <line x1="54" y1="62" x2="66" y2="62" />
        </svg>
      )}

      {/* Floating Headphones */}
      <svg
        viewBox="0 0 90 90"
        className={`absolute bottom-8 left-[6%] h-16 w-16 animate-float-delayed ${baseTone}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 52V44a27 27 0 0 1 54 0v8" />
        <rect x="12" y="48" width="14" height="24" rx="6" />
        <rect x="64" y="48" width="14" height="24" rx="6" />
      </svg>

      {/* Floating Microphone */}
      <svg
        viewBox="0 0 80 100"
        className={`hidden sm:block absolute bottom-6 right-[4%] h-20 w-16 animate-float-slow ${baseTone}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="44" cy="28" r="14" />
        <line x1="34" y1="20" x2="54" y2="36" />
        <path d="M35 39L22 76a4 4 0 0 0 7 4l18-36" />
        <path d="M22 78c-4 8 6 14 14 10" />
      </svg>

      {/* Twinkling Star Sparkles & Lightning Bolt */}
      <svg
        viewBox="0 0 48 48"
        className={`absolute top-12 right-[38%] h-7 w-7 animate-twinkle ${accentTone}`}
        fill="currentColor"
      >
        <path d="M24 2l4.5 16.5L45 23l-16.5 4.5L24 44l-4.5-16.5L3 23l16.5-4.5z" />
      </svg>

      <svg
        viewBox="0 0 48 48"
        className={`absolute bottom-14 left-[36%] h-6 w-6 animate-twinkle ${accentTone}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="27 4 11 26 23 26 19 44 37 21 25 21 27 4" />
      </svg>

      <svg
        viewBox="0 0 48 48"
        className={`hidden lg:block absolute top-1/2 left-[46%] h-6 w-6 animate-float-delayed ${accentTone}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 36V14l20-4v22" />
        <circle cx="12" cy="36" r="4" />
        <circle cx="32" cy="32" r="4" />
      </svg>
    </div>
  );
}
