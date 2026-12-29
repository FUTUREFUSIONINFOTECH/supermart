import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { ImageCrop } from '../../types/supermart';

interface ProductPhotoProps {
  src?: string;
  alt: string;
  crop?: ImageCrop;
  bgTint?: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Renders a crisp, real commercial product or category photograph with optional
 * precision framing (object-position + scale) for multi-subject studio shots
 * and a graceful fallback if a user enters a broken custom image URL.
 */
export function ProductPhoto({
  src,
  alt,
  crop,
  bgTint = '#f3f4f2',
  className = '',
  imgClassName = '',
}: ProductPhotoProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden text-neutral-400 ${className}`}
        style={{ backgroundColor: bgTint }}
      >
        <ImageOff className="h-5 w-5 opacity-60" />
        <span className="mt-1 px-2 text-center text-[11px] font-medium line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  const pos = crop?.position ?? 'center center';
  const scale = crop?.scale ?? 1;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundColor: bgTint }}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover transition-transform duration-300 ${imgClassName}`}
        style={{
          objectPosition: pos,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: pos,
        }}
      />
    </div>
  );
}
