import { Leaf } from 'lucide-react';
import { useState } from 'react';

interface BotanicalImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function BotanicalImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: BotanicalImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF2EC] to-[#DCE8DF] text-[#2D5A3D] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Leaf className="w-8 h-8 opacity-75 mb-1.5" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-[#2D5A3D]/80 px-3 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
