import { Badge } from '@local/components/ui/badge';
import { Button } from '@local/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@local/components/ui/card';
import { Input } from '@local/components/ui/input';
import { Label } from '@local/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@local/components/ui/select';
import { Switch } from '@local/components/ui/switch';

import type { PublicUser, UserRole } from '@openstudia/contracts';
import { UserPlus, Users } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { createUser, listUsers, updateUser } from '../api/api.client';

export function UsersSettings({ currentUserId }: { currentUserId: string }) {
  const { t } = useTranslation('translation', { keyPrefix: 'users' });
  const { t: tCommon } = useTranslation('translation', { keyPrefix: 'common' });
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [busy, setBusy] = useState(false);
  const [passwords, setPasswords] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    try {
      setUsers(await listUsers());
    } catch (reason) {
      toast.error(tCommon('error'), { description: reason instanceof Error ? reason.message : String(reason) });
    }
  }, [tCommon]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const created = await createUser({ email, password, role });
      setUsers((current) => [...current, created]);
      setEmail('');
      setPassword('');
      setRole('user');
      toast.success(t('created'));
    } catch (reason) {
      toast.error(tCommon('error'), { description: reason instanceof Error ? reason.message : String(reason) });
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id: string, input: { isActive?: boolean; role?: UserRole; password?: string }) => {
    try {
      const updated = await updateUser(id, input);
      setUsers((current) => current.map((user) => (user.id === id ? updated : user)));
      toast.success(tCommon('saved'));
    } catch (reason) {
      toast.error(tCommon('error'), { description: reason instanceof Error ? reason.message : String(reason) });
    }
  };

  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <UserPlus className='size-4 text-primary' />
            {t('createTitle')}
          </CardTitle>
          <CardDescription>{t('createHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className='grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_140px_auto] sm:items-end'
            onSubmit={(event) => void submitCreate(event)}
          >
            <div className='space-y-2'>
              <Label htmlFor='new-user-email'>{t('email')}</Label>
              <Input
                className='text-base'
                id='new-user-email'
                onChange={(event) => setEmail(event.target.value)}
                required
                type='email'
                value={email}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='new-user-password'>{t('password')}</Label>
              <Input
                className='text-base'
                id='new-user-password'
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                required
                type='password'
                value={password}
              />
            </div>
            <div className='space-y-2'>
              <Label>{t('role')}</Label>
              <Select onValueChange={(value) => setRole(value as UserRole)} value={role}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='user'>{t('roles.user')}</SelectItem>
                  <SelectItem value='admin'>{t('roles.admin')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button disabled={busy} type='submit'>
              {t('create')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <Users className='size-4 text-primary' />
            {t('listTitle')}
          </CardTitle>
          <CardDescription>{t('listHint')}</CardDescription>
        </CardHeader>
        <CardContent className='space-y-3'>
          {users.map((user) => {
            const self = user.id === currentUserId;
            return (
              <div className='space-y-3 rounded-xl border p-3' key={user.id}>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-medium'>{user.email}</p>
                    <p className='text-xs text-muted-foreground'>
                      {user.role === 'admin' ? t('roles.admin') : t('roles.user')}
                      {self ? ` · ${t('you')}` : ''}
                    </p>
                  </div>
                  <div className='flex items-center gap-3'>
                    {!user.isActive && <Badge variant='outline'>{t('inactive')}</Badge>}
                    <Switch
                      aria-label={t('active')}
                      checked={user.isActive}
                      disabled={self}
                      onCheckedChange={(value) => void patch(user.id, { isActive: value })}
                    />
                  </div>
                </div>
                <div className='flex flex-wrap items-center gap-2'>
                  <Select onValueChange={(value) => void patch(user.id, { role: value as UserRole })} value={user.role}>
                    <SelectTrigger className='w-36' disabled={self}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='user'>{t('roles.user')}</SelectItem>
                      <SelectItem value='admin'>{t('roles.admin')}</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    className='w-48 text-base'
                    minLength={8}
                    onChange={(event) =>
                      setPasswords((current) => ({
                        ...current,
                        [user.id]: event.target.value,
                      }))
                    }
                    placeholder={t('newPasswordPlaceholder')}
                    type='password'
                    value={passwords[user.id] ?? ''}
                  />
                  <Button
                    disabled={(passwords[user.id] ?? '').length < 8}
                    onClick={() => {
                      void patch(user.id, { password: passwords[user.id] });
                      setPasswords((current) => ({ ...current, [user.id]: '' }));
                    }}
                    type='button'
                    variant='outline'
                  >
                    {t('resetPassword')}
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
