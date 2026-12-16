"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StyleId } from "../lib/presets";
import { renderQuote } from "../lib/renderQuote";

export type PlateHandle = {
  canvas: () => HTMLCanvasElement | null;
  fontSize: number;
};

type PlateCanvasProps = {
  text: string;
  author: string;
  style: StyleId;
  width: number;
  height: number;
  watermark: boolean;
  backgroundSrc?: string | null;
  testId?: string;
};

export const PlateCanvas = forwardRef<PlateHandle, PlateCanvasProps>(function PlateCanvas(
  { text, author, style, width, height, watermark, backgroundSrc, testId },
  forwarded,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fontSize, setFontSize] = useState(0);

  useImperativeHandle(forwarded, () => ({ canvas: () => ref.current, fontSize }), [fontSize]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancel = false;
    const draw = (image: HTMLImageElement | null) => {
      if (cancel || !ref.current) return;
      const result = renderQuote(ref.current, {
        text,
        author: author.trim() || "Unknown",
        style,
        width,
        height,
        watermark,
        background: image,
      });
      setFontSize(result.fontSize);
    };
    if (!backgroundSrc) {
      draw(null);
      return () => {
        cancel = true;
      };
    }
    const image = new Image();
    image.onload = () => draw(image);
    image.onerror = () => draw(null);
    image.src = backgroundSrc;
    return () => {
      cancel = true;
    };
  }, [author, backgroundSrc, height, style, text, watermark, width]);

  return <canvas ref={ref} data-testid={testId} role="img" aria-label={`Quote plate by ${author.trim() || "Unknown"}`} />;
});
