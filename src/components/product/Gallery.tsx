"use client";

import Image from "next/image";
import { useState } from "react";

export function Gallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [i, setI] = useState(0);
  const list = images.length ? images : [{ url: "/images/categories/cement-building-materials.svg", alt: name }];
  const cur = list[Math.min(i, list.length - 1)];
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      <div className="flex gap-2 sm:flex-col" role="tablist" aria-label="Product images">
        {list.map((img, n) => (
          <button
            key={img.url}
            role="tab"
            aria-selected={n === i}
            aria-label={`Show image ${n + 1}`}
            onClick={() => setI(n)}
            className={`relative h-16 w-16 overflow-hidden rounded-lg border-2 bg-sand sm:h-20 sm:w-20 ${n === i ? "border-brand" : "border-transparent hover:border-char/20"}`}
          >
            <Image src={img.url} alt="" fill sizes="80px" unoptimized={img.url.endsWith(".svg")} className="object-cover" />
          </button>
        ))}
      </div>
      <div className="relative aspect-square flex-1 overflow-hidden rounded-2xl border border-char/10 bg-sand">
        <Image src={cur.url} alt={cur.alt || name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" unoptimized={cur.url.endsWith(".svg")} className="object-cover" />
      </div>
    </div>
  );
}
