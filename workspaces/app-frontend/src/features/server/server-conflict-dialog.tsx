import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@local/components/ui/alert-dialog';

import { useTranslation } from 'react-i18next';

import { useServerSync } from './server-sync.provider';

export function ServerConflictDialog() {
  const { t } = useTranslation('translation', { keyPrefix: 'serverSync.conflict' });
  const { conflict, resolveUseLocal, resolveUseRemote } = useServerSync();

  return (
    <AlertDialog open={Boolean(conflict)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('text')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => void resolveUseRemote()}>{t('useServer')}</AlertDialogCancel>
          <AlertDialogAction onClick={() => void resolveUseLocal()}>{t('useLocal')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
