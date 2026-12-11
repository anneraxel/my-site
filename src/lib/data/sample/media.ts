/**
 * SAMPLE DATA — rows for public.media.
 * Files live in /public/media/<storage_path> until Phase 4, when they move
 * to the Supabase "media" storage bucket with the same paths.
 */
import type { MediaRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";

function media(
  n: number,
  storage_path: string,
  mime_type: MediaRow["mime_type"],
  alt_text: string,
  width: number,
  height: number,
  size_bytes: number,
): MediaRow {
  return {
    id: sampleId("a1", n),
    storage_path,
    file_name: storage_path.split("/").pop() ?? storage_path,
    mime_type,
    size_bytes,
    width,
    height,
    alt_text,
    folder: storage_path.split("/")[0],
    uploaded_by: null,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  };
}

export const sampleMedia: MediaRow[] = [
  media(1, "brand/vmom-logo.svg", "image/svg+xml", "VMOM logo", 1035, 625, 32357),
  // Cropped from Rachelle's banner "Customised Premium Box.jpg"
  media(2, "menu/packaging-card.webp", "image/webp", "Custom premium gift boxes and packaging", 640, 320, 25610),
  // Original placeholder illustrations (replace with real photos later)
  media(3, "menu/apparel-card.svg", "image/svg+xml", "Navy and white custom printed T-shirts", 640, 320, 1400),
  media(4, "menu/reviews-card.svg", "image/svg+xml", "Five-star customer review", 640, 320, 1400),
  media(5, "menu/projects-card.svg", "image/svg+xml", "Assorted custom stickers and badges", 640, 320, 1300),
  // Original placeholder T-shirt pictures for the sample products "T-Shirt 1" to "T-Shirt 10"
  ...[
    "White",
    "Black",
    "Navy",
    "Red",
    "Maroon",
    "Royal blue",
    "Sky blue",
    "Yellow",
    "Forest green",
    "Grey melange",
  ].map((colour, i) =>
    media(10 + i, `products/tshirt-${i + 1}.svg`, "image/svg+xml", `${colour} T-shirt`, 600, 600, 1200),
  ),
  // Original placeholder polo shirt pictures for "Polo Shirt 1" ... "Polo Shirt 10"
  ...[
    "Royal blue",
    "Maroon",
    "Sky blue",
    "Khaki",
    "Navy",
    "Beige",
    "Grey",
    "Charcoal",
    "Custom sublimation-printed white and navy",
    "Custom charcoal with sky-blue side panels",
  ].map((colour, i) =>
    media(60 + i, `products/polo-${i + 1}.svg`, "image/svg+xml", `${colour} polo shirt`, 600, 600, 1600),
  ),
  // Colour-range pictures (second picture in product galleries)
  media(80, "products/tshirt-colours.svg", "image/svg+xml", "T-shirt colour range", 600, 600, 6000),
  media(81, "products/polo-colours.svg", "image/svg+xml", "Polo shirt colour range", 600, 600, 9000),
  // Rachelle's own banner (supplied Dec 2026). The words are part of the picture.
  media(90, "banners/premium box.jpg", "image/jpeg", "Premium packaging box: custom rigid gift boxes", 1920, 561, 230708),
  // Rachelle's own homepage photos (supplied Dec 2026), resized web copies of her originals.
  media(91, "hero/gift-box.webp", "image/webp", "Black magnetic gift box with a curated corporate gift set", 826, 900, 62464),
  media(92, "hero/frenchy-tshirt.webp", "image/webp", "White T-shirt with a custom front and back print", 1200, 799, 113614),
  media(93, "hero/tote-bag.webp", "image/webp", "Canvas tote bag with a custom printed illustration", 521, 900, 98432),
  media(94, "hero/wine-box.webp", "image/webp", "Premium wine gift box with handle, shown open", 549, 654, 33124),
  // Original placeholder category pictures (round thumbnails)
  ...[
    ["t-shirts", "T-shirt"],
    ["polo-shirts", "Polo shirt"],
    ["hoodies", "Hoodie"],
    ["die-cut-stickers", "Star-shaped die-cut sticker"],
    ["sticker-sheets", "Sticker sheet"],
    ["mailer-boxes", "Mailer box"],
    ["drinkware", "Printed mug"],
    ["tote-bags", "Tote bag"],
    ["kiss-cut-stickers", "Kiss-cut sticker"],
    ["vinyl-stickers", "Vinyl sticker"],
    ["transparent-stickers", "Transparent sticker"],
    ["product-labels", "Bottle with a product label"],
    ["roll-labels", "Roll of labels"],
    ["long-sleeve-tees", "Long-sleeve T-shirt"],
    ["jackets-outerwear", "Jacket"],
    ["rigid-gift-boxes", "Rigid gift box with ribbon"],
    ["magnetic-closure-boxes", "Magnetic closure gift box"],
    ["folding-carton-boxes", "Folding carton box"],
    ["paper-bags", "Paper bag"],
    ["notebooks-stationery", "Notebook and pen"],
    ["lanyards", "Lanyard with name card"],
    ["umbrellas", "Umbrella"],
  ].map(([slug, alt], i) => media(30 + i, `categories/${slug}.svg`, "image/svg+xml", alt, 300, 300, 1000)),
];

export const SAMPLE_LOGO_ID = sampleId("a1", 1);

export const sampleMediaId = (storagePath: string) => {
  const found = sampleMedia.find((m) => m.storage_path === storagePath);
  if (!found) throw new Error(`Unknown sample media: ${storagePath}`);
  return found.id;
};
