// next/image `sizes` hints for the site grid (see --grid-cols in globals.css).
// Columns: 2 (mobile) / 3 (md) / 4 (xl) / 5 (3xl, 1920px).

/** One site-grid column. */
export const GRID_COL_SIZES =
  "(min-width: 1920px) 19vw, (min-width: 1280px) 24vw, (min-width: 768px) 32vw, 48vw";

/** A carousel card (.w-carousel-card: 2.2 / 3.2 / 4.2 / 5.2 visible). */
export const CAROUSEL_CARD_SIZES =
  "(min-width: 1920px) 19vw, (min-width: 1280px) 23vw, (min-width: 768px) 30vw, 43vw";

/** Two site-grid columns of cards in the split (products + text) layout:
 *  stacked full width below xl, the last 2 grid columns from xl. */
export const SPLIT_GRID_SIZES =
  "(min-width: 1920px) 19vw, (min-width: 1280px) 24vw, 48vw";
