import type { LucideIcon } from 'lucide-react'
import {
  Utensils,
  Gamepad2,
  Tv,
  Receipt,
  Spade,
  HeartPulse,
  Shirt,
  Crosshair,
  Sparkles,
  Car,
  HandCoins,
  Gift,
  Users,
  MoreHorizontal,
  Briefcase,
  TrendingUp,
  Laptop,
  ShoppingBag,
  Coffee,
  Home,
  Wrench,
  BookOpen,
  Plane,
  Dumbbell,
  Music,
  Tag,
  DollarSign,
  PiggyBank,
  CreditCard,
  Smartphone,
  PawPrint,
} from 'lucide-react'

export interface CategoryIconOption {
  name: string
  label: string
  icon: LucideIcon
}

export const CATEGORY_ICON_OPTIONS: CategoryIconOption[] = [
  { name: 'Tag', label: 'Etiqueta', icon: Tag },
  { name: 'Utensils', label: 'Alimentação', icon: Utensils },
  { name: 'Coffee', label: 'Café', icon: Coffee },
  { name: 'ShoppingBag', label: 'Compras', icon: ShoppingBag },
  { name: 'Car', label: 'Transporte', icon: Car },
  { name: 'Home', label: 'Casa', icon: Home },
  { name: 'Receipt', label: 'Contas', icon: Receipt },
  { name: 'Tv', label: 'Assinatura', icon: Tv },
  { name: 'Smartphone', label: 'Celular', icon: Smartphone },
  { name: 'Gamepad2', label: 'Lazer', icon: Gamepad2 },
  { name: 'Music', label: 'Música', icon: Music },
  { name: 'Dumbbell', label: 'Academia', icon: Dumbbell },
  { name: 'HeartPulse', label: 'Saúde', icon: HeartPulse },
  { name: 'Shirt', label: 'Roupas', icon: Shirt },
  { name: 'Sparkles', label: 'Cuidados', icon: Sparkles },
  { name: 'Gift', label: 'Presente', icon: Gift },
  { name: 'Plane', label: 'Viagem', icon: Plane },
  { name: 'BookOpen', label: 'Educação', icon: BookOpen },
  { name: 'Wrench', label: 'Serviços', icon: Wrench },
  { name: 'PawPrint', label: 'Pet', icon: PawPrint },
  { name: 'Crosshair', label: 'Airsoft', icon: Crosshair },
  { name: 'Spade', label: 'Poker', icon: Spade },
  { name: 'HandCoins', label: 'Empréstimo', icon: HandCoins },
  { name: 'Users', label: 'Terceiros', icon: Users },
  { name: 'CreditCard', label: 'Cartão', icon: CreditCard },
  { name: 'Briefcase', label: 'Trabalho', icon: Briefcase },
  { name: 'TrendingUp', label: 'Investimentos', icon: TrendingUp },
  { name: 'Laptop', label: 'Freelance', icon: Laptop },
  { name: 'DollarSign', label: 'Dinheiro', icon: DollarSign },
  { name: 'PiggyBank', label: 'Reserva', icon: PiggyBank },
  { name: 'MoreHorizontal', label: 'Outros', icon: MoreHorizontal },
]

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  CATEGORY_ICON_OPTIONS.map((opt) => [opt.name, opt.icon])
)

export function getCategoryIcon(iconName?: string | null): LucideIcon {
  if (!iconName) return Tag
  return CATEGORY_ICON_MAP[iconName] || Tag
}

export const CATEGORY_COLOR_PALETTE = [
  '#10b981', // Emerald
  '#22c55e', // Green
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#0ea5e9', // Sky
  '#3b82f6', // Blue
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#eab308', // Yellow
  '#ef4444', // Red
  '#f43f5e', // Rose
  '#ec4899', // Pink
  '#84cc16', // Lime
  '#64748b', // Slate
]
