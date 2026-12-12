// Subtle concert-stage photography backdrop with dark navy and indigo atmospheric scrim.
interface AtmosphericBackdropProps {
  imageOpacityClass?: string;
}

export function AtmosphericBackdrop({
  imageOpacityClass = 'opacity-30',
}: AtmosphericBackdropProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      <img
        src="/images/concert-hero.jpg"
        alt=""
        className={`h-full w-full object-cover object-center ${imageOpacityClass}`}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-navy-900/95 via-navy-900/80 to-indigo-950/85" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.18),transparent_60%)]" />
    </div>
  );
}
