import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Formats a menu item's price, covering media ración and per-unit variants. */
export function formatMenuPrice(item: {
  price: number
  halfPrice?: number | null
  priceUnit?: string | null
}) {
  if (item.halfPrice != null) {
    return `${item.halfPrice.toFixed(2)} € / ${item.price.toFixed(2)} €`
  }
  if (item.priceUnit) {
    return `${item.price.toFixed(2)} €/${item.priceUnit}`
  }
  return `${item.price.toFixed(2)} €`
}
