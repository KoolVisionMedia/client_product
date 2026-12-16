import { useState, type ImgHTMLAttributes } from 'react';

/**
 * An image that fades in once it has loaded, for pictures swapped in after the page is up
 * (a newly picked room, another view of a plan). Pictures that are part of the prerendered
 * page stay visible from the start, so nothing is hidden while scripts load.
 * Give it a `key` that changes with the picture.
 */
let live = false;
/** Call once the page has hydrated; images mounted after this fade in. */
export const markLive = () => {
  live = true;
};

export default function FadeImg({ className = '', ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [ready, setReady] = useState(!live);
  return (
    <img
      {...props}
      className={`fp-fade ${className}`}
      data-ready={ready ? '' : undefined}
      onLoad={() => setReady(true)}
      onError={() => setReady(true)}
      ref={(el) => {
        if (el?.complete) setReady(true);
      }}
    />
  );
}
