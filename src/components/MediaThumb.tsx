import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface MediaThumbProps {
  src: string | null;
  alt: string;
  className?: string;
  aspectClass?: string;
  placeholderLabel?: string;
}

export function MediaThumb({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-square',
  placeholderLabel = 'No image',
}: MediaThumbProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 text-[var(--text-muted)] ${aspectClass} ${className}`}
      >
        <ImageOff className="h-5 w-5 opacity-60" />
        <span className="text-[11px] font-medium px-2 text-center">
          {placeholderLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-slate-950/70 ${aspectClass} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain p-1.5"
      />
    </div>
  );
}
