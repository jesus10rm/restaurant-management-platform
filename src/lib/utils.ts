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
    return `${formatPrice(item.halfPrice)} / ${formatPrice(item.price)}`
  }
  if (item.priceUnit) {
    return `${formatPrice(item.price)}/${item.priceUnit}`
  }
  return `${formatPrice(item.price)}`
}

const priceFormat = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Price as written in Spain: 7,50 € */
export function formatPrice(value: number) {
  return `${priceFormat.format(value)} €`;
}
