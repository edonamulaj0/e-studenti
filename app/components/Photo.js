"use client";

import { useT } from "./Preferences";

/**
 * A photo with its credit underneath, as its licence asks.
 * `ratio` crops it to the same shape wherever it sits (e.g. "aspect-[4/3]").
 */
export default function Photo({ photo, ratio = "aspect-[4/3]", priority = false, className = "" }) {
  const t = useT();
  return (
    <figure className={className}>
      <div className={`overflow-hidden rounded-3xl bg-gray-100 ${ratio}`}>
        <img
          src={photo.src}
          width={photo.width}
          height={photo.height}
          alt={t(photo.alt)}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
      <figcaption className="mt-2 text-xs text-gray-500">
        {t("Foto")}:{" "}
        <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-700">
          {photo.author}
        </a>
        ,{" "}
        <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-700">
          {photo.license}
        </a>
      </figcaption>
    </figure>
  );
}
