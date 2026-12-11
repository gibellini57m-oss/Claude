// Remplace `next/link` dans la version autonome : liens vers des ancres.
import type { AnchorHTMLAttributes } from "react";
import { hashFromHref } from "../router";

export default function Link({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean }) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { prefetch, ...rest } = props as typeof props & { prefetch?: boolean };
  return <a href={hashFromHref(href)} {...rest} />;
}
