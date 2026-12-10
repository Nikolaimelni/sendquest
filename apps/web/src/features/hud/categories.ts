import type { Category } from "@sendquest/shared/pack";
import {
  Car,
  CircleDollarSign,
  Dumbbell,
  Gift,
  Heart,
  House,
  type LucideIcon,
  MapPin,
  Shirt,
  Utensils,
} from "lucide-react";
import type { TextKey } from "../i18n/types.ts";

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  money: CircleDollarSign,
  fitness: Dumbbell,
  ride: Car,
  style: Shirt,
  food: Utensils,
  love: Heart,
  gift: Gift,
  home: House,
  other: MapPin,
};

export const CATEGORY_LABEL: Record<Category, TextKey> = {
  money: "category.money",
  fitness: "category.fitness",
  ride: "category.ride",
  style: "category.style",
  food: "category.food",
  love: "category.love",
  gift: "category.gift",
  home: "category.home",
  other: "category.other",
};
