/**
 * Twitter Image — réutilise le même rendu que opengraph-image.tsx.
 *
 * Next.js détecte ce fichier et l'ajoute à la balise
 *   <meta name="twitter:image">
 * automatiquement. Twitter affiche une "summary_large_image" 1200×630.
 *
 * On ré-importe le rendu OG pour rester DRY.
 */

import OgImage, {
  alt as ogAlt,
  size as ogSize,
  contentType as ogContentType,
} from "./opengraph-image";

export const runtime = "edge";
export const alt = ogAlt;
export const size = ogSize;
export const contentType = ogContentType;

export default OgImage;
