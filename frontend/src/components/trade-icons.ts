import { AirVent, Droplets, Fuel, Hammer, Laptop, Lightbulb, Scissors, Smartphone, SprayCan, WashingMachine, type LucideIcon } from "lucide-react";
import type { TradeSlug } from "@/lib/campus";

export const TRADE_ICONS: Record<TradeSlug, LucideIcon> = {
  "phone-repair": Smartphone,
  "laptop-repair": Laptop,
  electrician: Lightbulb,
  plumber: Droplets,
  laundry: WashingMachine,
  tailor: Scissors,
  cleaner: SprayCan,
  carpenter: Hammer,
  "ac-technician": AirVent,
  generator: Fuel,
};
