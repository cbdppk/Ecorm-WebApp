"use client";

import { useState, useCallback } from "react";
import Image from "next/image";
import { getRenderableImageSrc } from "@/lib/media";

interface GalleryImage {
  url: string;
  alt: string | null;
  isPrimary?: boolean;
}

interface Props {
  images: GalleryImage[];
  title: string;
}

export function ProductImageGallery({ images, title }: Props) {
  const validImages = images
    .map((image) => {
      const src = getRenderableImageSrc(image.url);
      return src ? { ...image, url: src } : null;
    })
    .filter((image): image is GalleryImage & { url: string } => image !== null);
  const primaryIdx = Math.max(
    0,
    validImages.findIndex((i) => i.isPrimary)
  );
  const [active, setActive] = useState(primaryIdx);
  const [transitioning, setTransitioning] = useState(false);

  const switchTo = useCallback(
    (idx: number) => {
      if (idx === active || transitioning) return;
      setTransitioning(true);
      // fade-out → swap → fade-in
      setTimeout(() => {
        setActive(idx);
        setTransitioning(false);
      }, 160);
    },
    [active, transitioning]
  );

  const current = validImages[active];

  if (validImages.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
        <svg
          className="h-16 w-16 text-zinc-700"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* ── Main image ───────────────────────────────────── */}
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
        {current && (
          <div
            style={{
              opacity: transitioning ? 0 : 1,
              transform: transitioning ? "scale(0.97)" : "scale(1)",
              transition: "opacity 0.16s ease, transform 0.16s ease"
            }}
            className="absolute inset-0"
          >
            <Image
              src={current.url}
              alt={current.alt ?? title}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
            />
          </div>
        )}

        {/* Image counter */}
        {validImages.length > 1 && (
          <div className="absolute bottom-3 right-3 rounded-full bg-zinc-950/70 px-2.5 py-1 text-[10px] font-medium text-zinc-300 backdrop-blur-sm">
            {active + 1} / {validImages.length}
          </div>
        )}

        {/* Prev / Next arrows */}
        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => switchTo((active - 1 + validImages.length) % validImages.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-zinc-950/60 text-zinc-300 backdrop-blur-sm transition-all hover:bg-zinc-950/80 hover:text-zinc-100"
              aria-label="Previous image"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => switchTo((active + 1) % validImages.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-zinc-950/60 text-zinc-300 backdrop-blur-sm transition-all hover:bg-zinc-950/80 hover:text-zinc-100"
              aria-label="Next image"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* ── Thumbnail strip ──────────────────────────────── */}
      {validImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {validImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => switchTo(idx)}
              className={[
                "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-200",
                idx === active
                  ? "border-amber-400 opacity-100 shadow-md shadow-amber-400/20"
                  : "border-zinc-800 opacity-50 hover:border-zinc-600 hover:opacity-80"
              ].join(" ")}
              aria-label={`View image ${idx + 1}`}
            >
              <Image
                src={img.url}
                alt={img.alt ?? title}
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
