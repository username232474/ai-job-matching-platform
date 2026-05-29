'use client';

import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';
import { useServerInsertedHTML } from 'next/navigation';
import { useState } from 'react';

// This allows MUI to work properly with Next.js SSR
export function MuiRegistry({ children }: { children: React.ReactNode }) {
  const [cache] = useState(() => {
    const cache = createCache({ key: 'mui', prepend: true });
    return cache;
  });

  useServerInsertedHTML(() => {
    const inserted = cache.inserted;
    if (typeof window !== 'undefined') {
      return null;
    }
    let styles = '';
    for (const key in inserted) {
      styles += inserted[key];
    }
    return (
      <style
        data-emotion={`${cache.key} ${Object.keys(inserted).join(' ')}`}
        dangerouslySetInnerHTML={{ __html: styles }}
      />
    );
  });

  return <CacheProvider value={cache}>{children}</CacheProvider>;
}
