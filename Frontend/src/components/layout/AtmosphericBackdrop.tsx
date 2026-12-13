// Configurable background image layer with subtle white or violet atmospheric scrims.
import { HERO_BACKGROUND_IMAGE_URL } from '../../config/theme';

interface AtmosphericBackdropProps {
  imageUrl?: string;
  variant?: 'white' | 'violet';
  imageOpacityClass?: string;
}

export function AtmosphericBackdrop({
  imageUrl = HERO_BACKGROUND_IMAGE_URL,
  variant = 'white',
  imageOpacityClass = 'opacity-15',
}: AtmosphericBackdropProps) {
  const scrimClass =
    variant === 'violet'
      ? 'bg-gradient-to-br from-white/92 via-violet-50/88 to-purple-100/85'
      : 'bg-gradient-to-br from-white/95 via-white/90 to-slate-100/90';

  const glowClass =
    variant === 'violet'
      ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.18),transparent_65%)]'
      : 'bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.12),transparent_60%)]';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          className={`h-full w-full object-cover object-center ${imageOpacityClass}`}
        />
      )}
      <div className={`absolute inset-0 ${scrimClass}`} />
      <div className={`absolute inset-0 ${glowClass}`} />
    </div>
  );
}
