// Pure CSS mesh gradient and subtle ambient glow backdrop (with optional custom image fallback).
import { useState } from 'react';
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
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageUrl && !imageFailed);

  const isViolet = variant === 'violet';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        className={`absolute inset-0 ${
          isViolet
            ? 'bg-gradient-to-br from-white via-violet-50/85 to-purple-100/75'
            : 'bg-gradient-to-b from-white via-slate-50/75 to-white'
        }`}
      />

      {showImage && (
        <img
          src={imageUrl}
          alt=""
          onError={() => setImageFailed(true)}
          className={`h-full w-full object-cover object-center ${imageOpacityClass}`}
        />
      )}

      {/* Soft ambient gradient orbs for depth without hard edges */}
      <div
        className={`absolute -top-24 right-[6%] h-72 w-72 rounded-full blur-3xl ${
          isViolet ? 'bg-violet-300/30' : 'bg-violet-200/25'
        }`}
      />
      <div
        className={`absolute -bottom-24 left-[8%] h-64 w-64 rounded-full blur-3xl ${
          isViolet ? 'bg-fuchsia-200/25' : 'bg-slate-200/45'
        }`}
      />

      {/* Subtle fine dot-grid texture that fades seamlessly at the bottom */}
      <div
        className={`absolute inset-0 ${isViolet ? 'opacity-30' : 'opacity-25'}`}
        style={{
          backgroundImage: isViolet
            ? 'radial-gradient(rgba(139, 92, 246, 0.28) 1px, transparent 1px)'
            : 'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9), transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.9), transparent)',
        }}
      />
    </div>
  );
}
