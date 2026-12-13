// Visual theme configuration — optional background image URL and auth artwork path.

/**
 * Optional custom background image URL for page headers (leave empty to use the default blended mesh gradient).
 */
export const HERO_BACKGROUND_IMAGE_URL =
  import.meta.env.VITE_HERO_BG_URL?.trim() || '';

/**
 * Artwork displayed in the showcase panel of the Login and Sign Up pages.
 */
export const AUTH_ILLUSTRATION_IMAGE_URL =
  import.meta.env.VITE_AUTH_IMAGE_URL?.trim() || '/images/auth-event-art.jpg';
