import React from 'react';

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  width?: number;
  height?: number;
  quality?: number;
  blur?: number;
}

/**
 * SmartImage Component
 * Automatically optimizes images using Picsum's resizing parameters
 * and ensures best practices like lazy loading and referrer policy.
 */
export const SmartImage: React.FC<SmartImageProps> = ({ 
  src, 
  width, 
  height, 
  quality, 
  blur,
  className,
  alt = "",
  ...props 
}) => {
  // Guard against undefined, null, or non-string src values
  if (!src || typeof src !== 'string') {
    return <img className={className} alt={alt} {...props} />;
  }

  // If it's a picsum image, we can inject optimization parameters
  let optimizedSrc = src;
  
  try {
    if (src.includes('picsum.photos')) {
      const url = new URL(src);
      const pathParts = url.pathname.split('/');
      
      // Picsum path format: /seed/{seed}/{width}/{height} or /id/{id}/{width}/{height}
      // We can override width and height if provided
      if (width && height) {
        // Reconstruct path with new dimensions
        // Usually picsum URLs look like https://picsum.photos/seed/abc/200/300
        // We want to replace the last two parts if they are numbers
        const newPathParts = [...pathParts];
        if (!isNaN(Number(newPathParts[newPathParts.length - 1]))) {
          newPathParts[newPathParts.length - 1] = height.toString();
          newPathParts[newPathParts.length - 2] = width.toString();
        } else {
          newPathParts.push(width.toString(), height.toString());
        }
        url.pathname = newPathParts.join('/');
      }

      if (blur) {
        url.searchParams.set('blur', blur.toString());
      }
      
      optimizedSrc = url.toString();
    }
  } catch (err) {
    console.error("SmartImage URL parsing failed for src:", src, err);
  }

  return (
    <img
      src={optimizedSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={className}
      {...props}
    />
  );
};
