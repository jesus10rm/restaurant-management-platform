import {
  ChefHat,
  LayoutDashboard,
  ShieldCheck,
  Settings,
  Sparkles,
  UtensilsCrossed,
  Users,
} from "lucide-react";

export const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Panel", icon: LayoutDashboard },
  { href: "/admin/carta", label: "Carta", icon: UtensilsCrossed },
  { href: "/admin/alergenos", label: "Alérgenos", icon: ShieldCheck },
  { href: "/admin/menu-del-dia", label: "Menú del día", icon: ChefHat },
  { href: "/admin/menus", label: "Menús especiales", icon: Sparkles },
  { href: "/admin/menus-grupos", label: "Menús para grupos", icon: Users },
  { href: "/admin/ajustes", label: "Ajustes", icon: Settings },
] as const;