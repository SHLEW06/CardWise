/* Hotel stays for the Champagne Hotels picker. Our hotel data has no
   beach / resort / city style and no nightly prices, so each stay is labelled
   by its style only: no hotel names, credits or prices are invented. The
   photos are Pexels photos (public/images/CREDITS.md), cropped to 3:2 and
   saved at 1200 and 600 px wide. `alt` describes the photo. */
export const STAY_STYLES = Object.freeze([
  { key: "all", label: "All" },
  { key: "beach", label: "Beach" },
  { key: "resort", label: "Resort" },
  { key: "city", label: "City" },
]);

export const HOTEL_STAYS = Object.freeze([
  { id: "beach-3155666", style: "beach", pexels: 3155666, alt: "An overwater villa with a plunge pool above the sea at sunset" },
  { id: "beach-338504", style: "beach", pexels: 338504, alt: "A pool lined with sun loungers and palm trees under a blue sky" },
  { id: "resort-258154", style: "resort", pexels: 258154, alt: "A resort pool under tall palms at dusk, the buildings lit behind it" },
  { id: "resort-262048", style: "resort", pexels: 262048, alt: "A bright bedroom with a beamed ceiling, a chandelier and French doors" },
  { id: "resort-2034335", style: "resort", pexels: 2034335, alt: "A lawn terrace with a pool and loungers above a bay at dusk" },
  { id: "city-261102", style: "city", pexels: 261102, alt: "A lit rooftop pool between skyscrapers at sunset" },
  { id: "city-2869215", style: "city", pexels: 2869215, alt: "A glass-roofed hotel atrium with a marble floor and chandeliers" },
  { id: "city-164595", style: "city", pexels: 164595, alt: "A hotel room with a made bed, dark wood walls and a framed print" },
]);

export const STYLE_LABEL = { beach: "Beach stay", resort: "Resort stay", city: "City stay" };

/** srcset for a stay or category photo base path (no extension). */
export const photoSrcSet = (base) => `${base}-600.webp 600w, ${base}-1200.webp 1200w`;
export const stayPhoto = (stay) => `/images/hotels/${stay.id}`;
