import type { ComponentProps } from "react";
import { Link as RouterLink } from "react-router";
import { warm } from "@/routes";

type Props = Omit<ComponentProps<typeof RouterLink>, "to"> & { href: string };

export function Link({ href, onPointerEnter, onFocus, ...rest }: Props) {
  return (
    <RouterLink
      to={href}
      onPointerEnter={(e) => { warm(href); onPointerEnter?.(e); }}
      onFocus={(e) => { warm(href); onFocus?.(e); }}
      {...rest}
    />
  );
}
