import { Button } from '@local/components/ui/button';
import { logger } from '@local/core/logger';

import { CatchBoundary } from '@tanstack/react-router';
import type * as React from 'react';
import { useTranslation } from 'react-i18next';

import { clearAppCache, isChunkLoadError, recoverFromStaleCache } from './layout.recovery';
import type { ILayoutErrorRouter } from './layout.types';

export function LayoutErrorRouter(): React.ReactElement<ILayoutErrorRouter> {
  const { t } = useTranslation('translation', { keyPrefix: 'boundary' });

  const resetCache = async () => {
    await clearAppCache();
    window.location.reload();
  };

  return (
    <CatchBoundary
      getResetKey={() => 'reset'}
      onCatch={(error) => {
        logger.error(error);
        if (isChunkLoadError(error)) void recoverFromStaleCache();
      }}
    >
      <main className='flex min-h-screen items-center justify-center bg-background p-6'>
        <div className='w-full max-w-lg rounded-2xl border bg-card p-8 text-center shadow-sm'>
          <div className='mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-xl font-bold text-destructive'>
            !
          </div>
          <h1 className='text-xl font-semibold'>{t('title')}</h1>
          <p className='mt-2 text-sm text-muted-foreground'>{t('text')}</p>
          <div className='mt-6 flex flex-wrap justify-center gap-2'>
            <Button onClick={() => window.location.reload()}>{t('reload')}</Button>
            <Button onClick={() => void resetCache()} variant='outline'>
              {t('resetCache')}
            </Button>
          </div>
        </div>
      </main>
    </CatchBoundary>
  );
}
