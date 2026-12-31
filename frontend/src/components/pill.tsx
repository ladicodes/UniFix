import { ArrowRight } from "lucide-react";

/** The round arrow at the end of a main button. */
export const Arrow = ({ icon: Icon = ArrowRight }: { icon?: typeof ArrowRight }) => (
  <span aria-hidden className="o">
    <Icon className="size-4" />
  </span>
);

/** A naira coin. */
export const Coin = ({ className = "" }: { className?: string }) => (
  <span aria-hidden className={`coin ${className}`}>
    ₦
  </span>
);
