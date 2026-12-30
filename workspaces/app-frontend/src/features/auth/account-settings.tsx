import { Button } from '@local/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@local/components/ui/card';
import { Input } from '@local/components/ui/input';
import { Label } from '@local/components/ui/label';

import { Cloud, KeyRound, LogOut, RefreshCw, UserRound } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAuth } from './auth.provider';
import { changePassword } from '../api/api.client';

export function AccountSettings({
  syncSaving,
  syncError,
  onRetrySync,
}: {
  syncSaving: boolean;
  syncError: string | null;
  onRetrySync: () => void;
}) {
  const { t } = useTranslation('translation', { keyPrefix: 'account' });
  const { t: tCommon } = useTranslation('translation', { keyPrefix: 'common' });
  const { user, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await changePassword({ currentPassword, newPassword });
      toast.success(t('passwordChanged'));
      setCurrentPassword('');
      setNewPassword('');
      window.setTimeout(() => void logout(), 500);
    } catch (reason) {
      toast.error(tCommon('error'), { description: reason instanceof Error ? reason.message : String(reason) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className='grid gap-6 lg:grid-cols-2'>
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <UserRound className='size-4 text-primary' />
            {t('profile')}
          </CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='rounded-xl border bg-muted/30 p-3 text-sm'>
            {t('role')}: {user.role === 'admin' ? t('roles.admin') : t('roles.user')}
          </div>
          <div className='flex items-start justify-between gap-4 rounded-xl border p-3'>
            <div className='min-w-0 space-y-1'>
              <p className='flex items-center gap-2 text-sm font-medium'>
                <Cloud className='size-4 text-primary' />
                {t('server')}
              </p>
              <p className='text-xs leading-5 text-muted-foreground'>
                {syncSaving ? t('saving') : (syncError ?? t('saved'))}
              </p>
            </div>
            {syncError && (
              <Button onClick={onRetrySync} size='sm' type='button' variant='outline'>
                <RefreshCw />
                {tCommon('retry')}
              </Button>
            )}
          </div>
          <Button className='w-full' onClick={() => void logout()} type='button' variant='outline'>
            <LogOut />
            {t('logout')}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <KeyRound className='size-4 text-primary' />
            {t('passwordTitle')}
          </CardTitle>
          <CardDescription>{t('passwordHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className='space-y-4' onSubmit={(event) => void submitPassword(event)}>
            <div className='space-y-2'>
              <Label htmlFor='current-password'>{t('currentPassword')}</Label>
              <Input
                autoComplete='current-password'
                className='text-base'
                id='current-password'
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                type='password'
                value={currentPassword}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='new-password'>{t('newPassword')}</Label>
              <Input
                autoComplete='new-password'
                className='text-base'
                id='new-password'
                minLength={8}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                type='password'
                value={newPassword}
              />
            </div>
            <Button disabled={busy} type='submit'>
              {t('changePassword')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
