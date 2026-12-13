// Visual theme image URLs — replace these values with your own custom image URLs or public paths.

/**
 * Custom background image URL shown subtly behind the Homepage hero (and optional page headers).
 * Example: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1920&q=80'
 */
export const HERO_BACKGROUND_IMAGE_URL =
  import.meta.env.VITE_HERO_BG_URL?.trim() || '/images/concert-hero.jpg';

/**
 * Artwork displayed in the showcase panel of the Login and Sign Up pages.
 */
export const AUTH_ILLUSTRATION_IMAGE_URL =
  import.meta.env.VITE_AUTH_IMAGE_URL?.trim() || '/images/auth-event-art.jpg';
