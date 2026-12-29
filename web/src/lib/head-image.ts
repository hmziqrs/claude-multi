import { OG_SIZE, ogPathFor } from "@hmziqrs/brand-core/og";
import { OG_IMAGE_ALT } from "#src/lib/constants";

export function headImage(pathname: string, title: string) {
  const shared = pathname === "/" || pathname === "/404/" || pathname === "/404";
  return { ...OG_SIZE, src: shared ? "/og.png" : ogPathFor(pathname), alt: shared ? OG_IMAGE_ALT : title };
}
