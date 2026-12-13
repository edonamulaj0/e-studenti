// Photos the site shows, with the credit each licence asks for.
// Only use photos we may use: free licences (Wikimedia Commons, with credit),
// or photos students and universities send us with permission.
// Each file lives in public/images, already resized (1280px wide, WebP).

/**
 * @typedef {{ src: string, width: number, height: number, alt: string,
 *   author: string, license: string, licenseUrl: string, sourceUrl: string }} Photo
 */

/** @type {Record<string, Photo>} */
export const PHOTOS = {
  library: {
    src: "/images/campus/biblioteka-kombetare.webp",
    width: 1280,
    height: 857,
    alt: "Biblioteka Kombëtare e Kosovës, me kupolat e saj, në mes të kampusit të Universitetit të Prishtinës",
    author: "Arianselmani",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:NationalLibrary.jpg",
  },
  canteen: {
    src: "/images/campus/menza-e-studenteve.webp",
    width: 1280,
    height: 851,
    alt: "Ndërtesa e mensës së studentëve në Prishtinë, mes pemëve",
    author: "Agron Berisha",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Students%E2%80%99_Menza_(canteen)_02.jpg",
  },
  philosophy: {
    src: "/images/campus/fakulteti-filozofik.webp",
    width: 1280,
    height: 960,
    alt: "Hyrja e Fakultetit Filozofik në kampusin e Universitetit të Prishtinës",
    author: "Bdx",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:University_of_Pristina_-_Faculty_of_Philosophy,_entrance.JPG",
  },
};
