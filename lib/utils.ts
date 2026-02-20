import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind classes with clsx and tailwind-merge.
 * Avoids conflicts (e.g. "p-2" + "p-4" => "p-4") and keeps conditional classes clean.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
