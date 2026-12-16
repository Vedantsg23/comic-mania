import { useState } from 'react';
import clsx from 'clsx';

/** Lazy cover image with a typographic fallback when the remote image is missing. */
export function Cover({ src, title, color, className, eager = false }: { src: string; title: string; color?: string | null; className?: string; eager?: boolean }) {
  const [state, setState] = useState<'loading' | 'ok' | 'err'>('loading');
  return (
    <div className={clsx('relative overflow-hidden bg-ink-800', className)} style={{ backgroundColor: color ?? undefined }}>
      {state !== 'ok' && (
        <div className={clsx('absolute inset-0 flex items-end p-3', state === 'loading' && 'animate-pulse')}>
          <div className="halftone absolute inset-0 opacity-30" />
          {state === 'err' && <p className="relative font-comic text-xl leading-tight text-paper/90">{title}</p>}
        </div>
      )}
      <img
        src={src}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setState('ok')}
        onError={() => setState('err')}
        className={clsx('relative size-full object-cover transition-opacity duration-500', state === 'ok' ? 'opacity-100' : 'opacity-0')}
      />
    </div>
  );
}
