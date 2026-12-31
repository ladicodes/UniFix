import { MotionConfig } from "motion/react";

export const EXPO = [0.16, 1, 0.3, 1] as const;

/** Wraps the app: people who ask for reduced motion get no movement from any motion component. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ duration: 0.8, ease: EXPO }}>{children}</MotionConfig>;
}
