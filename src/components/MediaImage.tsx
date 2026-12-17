import Image from 'next/image';

// Hosts listed in images.remotePatterns in next.config.ts. Images from any
// other host fall back to a plain <img>, because next/image throws on hosts
// it has not been configured for.
const OPTIMIZED_HOSTS = ['firebasestorage.googleapis.com', 'storage.googleapis.com'];

function canOptimize(src: string): boolean {
  if (src.startsWith('/')) return true;
  try {
    return OPTIMIZED_HOSTS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

interface MediaImageProps {
  src: string;
  alt: string;
  /** Classes for the image itself (object-fit, rounding). */
  className?: string;
  /** Classes for the box the image fills. Defaults to filling its parent. */
  wrapperClassName?: string;
  /** Rendered width hint for the optimizer, e.g. "(max-width: 768px) 100vw, 33vw". */
  sizes?: string;
  priority?: boolean;
}

export default function MediaImage({
  src,
  alt,
  className = '',
  wrapperClassName = 'w-full h-full',
  sizes = '100vw',
  priority = false,
}: MediaImageProps) {
  if (!canOptimize(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={`${wrapperClassName} ${className}`} loading="lazy" />;
  }

  return (
    <span className={`relative block ${wrapperClassName}`}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />
    </span>
  );
}
