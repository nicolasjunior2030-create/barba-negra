import Image, { type ImageProps } from "next/image";

/**
 * next/image com otimização automática para imagens do Supabase Storage.
 * SVGs e imagens de hosts locais (desenvolvimento) são servidas sem otimização.
 */
export function Img(props: ImageProps) {
  const src = typeof props.src === "string" ? props.src : "";
  const unoptimized =
    props.unoptimized ?? (src.endsWith(".svg") || /^https?:\/\/(127\.0\.0\.1|localhost)/.test(src) || src.startsWith("http://"));
  return <Image {...props} unoptimized={unoptimized} alt={props.alt} />;
}
