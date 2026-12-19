"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * next/image that fades in once its photo has arrived instead of popping in.
 * Safe for the first paint: the photo is visible by default (server HTML, before the page's script runs); only a photo
 * still loading when the page becomes interactive is hidden, then fades in on load. Cached photos never blink.
 */
export function FadeImage({ onLoad, style, alt, ...props }: ImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    if (ref.current && !ref.current.complete) setWaiting(true);
  }, [props.src]);
  return (
    <Image
      {...props}
      alt={alt}
      ref={ref}
      onLoad={(e) => {
        setWaiting(false);
        onLoad?.(e);
      }}
      style={{ ...style, opacity: waiting ? 0 : 1, transition: "opacity 450ms ease-out, transform 500ms ease-out" }}
    />
  );
}
