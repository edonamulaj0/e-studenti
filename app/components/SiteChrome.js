"use client";

import { usePathname } from "next/navigation";

/** The moderation panel is its own app, with its own header; the site menu and footer stay out of it. */
export const isAdminPath = (pathname) => (pathname || "").startsWith("/llogaria/moderim");

export default function SiteChrome({ children }) {
  return isAdminPath(usePathname()) ? null : children;
}
