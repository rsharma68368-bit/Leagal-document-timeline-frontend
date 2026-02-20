"use client";

/**
 * Wraps the app with next-themes so we can toggle dark mode.
 * class strategy: we add/remove the "dark" class on <html>, and our CSS variables
 * in globals.css switch for .dark. This avoids flash when the theme is stored in localStorage.
 */

import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
