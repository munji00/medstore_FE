import React, { useState } from 'react';

interface ResponsiveImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  srcSet?: string;
  sizes?: string;
  alt: string;
  priority?: boolean;
  fallbackSrc?: string;
}

export const ResponsiveImage: React.FC<ResponsiveImageProps> = ({
  src,
  srcSet,
  sizes,
  alt,
  priority = false,
  fallbackSrc = '/dummy-product.jpg',
  loading,
  decoding = 'async',
  onError,
  ...rest
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const rawSrc = src && src.trim() ? src : fallbackSrc;
  const didFail = failedSrc === rawSrc;
  const resolvedSrc = didFail ? fallbackSrc : rawSrc;
  const resolvedSrcSet = didFail ? undefined : srcSet;

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (rawSrc !== fallbackSrc && !didFail) {
      setFailedSrc(rawSrc);
    }
    onError?.(e);
  };

  return (
    <img
      src={resolvedSrc}
      srcSet={resolvedSrcSet}
      sizes={resolvedSrcSet ? sizes : undefined}
      alt={alt}
      loading={priority ? 'eager' : loading || 'lazy'}
      decoding={decoding}
      fetchPriority={priority ? 'high' : undefined}
      onError={handleError}
      {...rest}
    />
  );
};
