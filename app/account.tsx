import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentLocaleTag } from '../src/lib/calories';
import { deleteCloudBackup, deleteMyAccount } from '../src/community/api';
import { useAuth } from '../src/lib/auth';
import { backupNow, fetchBackup } from '../src/lib/backup';
import { exportDataAsCsv } from '../src/lib/csv';
import { getErrorMessage } from '../src/lib/errors';
import { timeAgo } from '../src/lib/format';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { MCard } from '../src/ui/Card';
import { Field } from '../src/ui/Field';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { Icon, IconName, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const AVATARS = ['🙂', '😎', '🥑', '🍎', '🥦', '🏃', '💪', '🧘', '🚴', '🌱', '🔥', '⭐'];

function Row({ icon, title, subtitle, onPress, color, busy }: { icon: IconName; title: string; subtitle?: string; onPress: () => void; color?: string; busy?: boolean }) {
  return (
    <Touch feedback="ripple" onPress={onPress} disabled={busy} style={styles.row}>
      <Icon name={icon} size={24} color={color ?? colors.accent} />
      <View style={{ flex: 1, marginLeft: 16 }}>
        <Txt size={17} color={color}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt size={14} color={colors.textMuted} style={{ marginTop: 2 }}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      <Icon name="chevron-right" size={22} color={colors.textMuted} />
    </Touch>
  );
}

export default function AccountScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const store = useStore();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('🙂');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const backup = () =>
    run(async () => {
      const at = await backupNow(store);
      store.update((s) => ({ ...s, lastBackupAt: at }));
      Alert.alert(t('account.backedUp', 'Your data is backed up.'));
    });

  const restore = () =>
    run(async () => {
      const b = await fetchBackup();
      if (!b) {
        Alert.alert(t('account.noBackup', 'There is no backup in your account yet.'));
        return;
      }
      Alert.alert(
        t('auth.restoreTitle', 'Restore your data?'),
        t('auth.restoreText', 'We found a backup from {{date}}. Restoring replaces the food log, weight and settings on this phone.', { date: new Date(b.updatedAt).toLocaleString(currentLocaleTag()) }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('auth.restore', 'Restore'), onPress: () => store.update(() => ({ ...b.state, lastBackupAt: b.updatedAt })) },
        ]
      );
    });

  const exportCsv = () => run(() => exportDataAsCsv(store.meals, store.weightLog));

  const wipeLocal = () =>
    Alert.alert(t('account.wipeQ', 'Delete all data on this phone?'), t('account.wipeText', 'Your food log, weight, plan and settings on this phone will be erased. This cannot be undone.'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete', 'Delete'),
        style: 'destructive',
        onPress: () => {
          store.resetAll();
          router.replace('/');
        },
      },
    ]);

  const deleteAccount = () =>
    Alert.alert(
      t('account.deleteAccountQ', 'Delete your account?'),
      t('account.deleteAccountText', 'Your account, profile, Community posts, comments, chats and cloud backup will be permanently deleted. Data on this phone stays until you delete it.'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('account.deleteForever', 'Delete Forever'), style: 'destructive', onPress: () => run(async () => deleteMyAccount()) },
      ]
    );

  const signedIn = !!auth.user;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('settings.s.account', 'Account & Privacy')} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <MCard style={{ marginTop: 12 }}>
          {signedIn ? (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={styles.avatar}>
                <Txt size={32}>{auth.profile?.avatar_emoji ?? '🙂'}</Txt>
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Txt size={19} weight="medium">
                  {auth.profile?.display_name || store.profile?.name || t('account.you', 'You')}
                </Txt>
                <Txt size={14} color={colors.textMuted}>
                  {auth.user?.email}
                </Txt>
              </View>
              <Touch
                onPress={() => {
                  setName(auth.profile?.display_name ?? store.profile?.name ?? '');
                  setAvatar(auth.profile?.avatar_emoji ?? '🙂');
                  setEditing(true);
                }}
                style={{ padding: 8 }}
              >
                <Txt size={16} color={colors.accent}>
                  {t('common.edit')}
                </Txt>
              </Touch>
            </View>
          ) : (
            <View>
              <Txt size={18} weight="medium">
                {t('account.notSignedIn', "You're not signed in")}
              </Txt>
              <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 6 }}>
                {t('account.notSignedInText', "Don't lose the progress you've made so far. Create an account for backup and to use the Community.")}
              </Txt>
              <View style={{ flexDirection: 'row', marginTop: 16 }}>
                <PillButton label={t('me.createAccount', 'Create Account')} flex onPress={() => router.push('/auth?mode=signup')} />
                <View style={{ width: 12 }} />
                <PillButton label={t('me.signIn', 'Sign In')} variant="outline" flex onPress={() => router.push('/auth?mode=signin')} />
              </View>
            </View>
          )}
        </MCard>

        {signedIn ? (
          <>
            <Txt size={14} color={colors.accent} style={styles.group}>
              {t('account.backup', 'Backup')}
            </Txt>
            <Row
              icon="cloud-upload-outline"
              title={t('account.backupNow', 'Back Up Now')}
              subtitle={store.lastBackupAt ? t('account.lastBackup', 'Last backup {{when}}', { when: timeAgo(store.lastBackupAt) }) : t('account.autoBackup', 'Backups also run automatically once a day')}
              onPress={backup}
              busy={busy}
            />
            <Row icon="cloud-download-outline" title={t('account.restore', 'Restore From Backup')} subtitle={t('account.restoreSub', 'Replace the data on this phone with your backup')} onPress={restore} busy={busy} />
            <Txt size={13} color={colors.textFaint} style={{ paddingHorizontal: 16, paddingTop: 4 }} lh={18}>
              {t('account.photosNote', 'Progress photos stay on this phone and are not included in backups.')}
            </Txt>
          </>
        ) : null}

        <Txt size={14} color={colors.accent} style={styles.group}>
          {t('account.privacy', 'Privacy')}
        </Txt>
        <Row icon="file-export-outline" title={t('account.export', 'Export My Data (CSV)')} subtitle={t('account.exportSub', 'Food log and weight history as a spreadsheet')} onPress={exportCsv} busy={busy} />
        <Row icon="shield-lock-outline" title={t('account.howData', 'How your data is used')} onPress={() => router.push('/help?topic=privacy')} />
        <Row icon="delete-outline" title={t('account.wipe', 'Delete All Data on This Phone')} color={colors.red} onPress={wipeLocal} busy={busy} />

        {signedIn ? (
          <>
            <Txt size={14} color={colors.accent} style={styles.group}>
              {t('account.account', 'Account')}
            </Txt>
            <Row icon="logout" title={t('account.signOut', 'Sign Out')} onPress={() => run(() => auth.signOut())} busy={busy} />
            <Row
              icon="cloud-remove-outline"
              title={t('account.deleteBackup', 'Delete Cloud Backup')}
              color={colors.red}
              onPress={() =>
                Alert.alert(t('account.deleteBackupQ', 'Delete your cloud backup?'), undefined, [
                  { text: t('common.cancel'), style: 'cancel' },
                  {
                    text: t('common.delete', 'Delete'),
                    style: 'destructive',
                    onPress: () =>
                      run(async () => {
                        await deleteCloudBackup();
                        store.update((s) => ({ ...s, lastBackupAt: null }));
                      }),
                  },
                ])
              }
              busy={busy}
            />
            <Row icon="account-remove-outline" title={t('account.deleteAccount', 'Delete Account')} color={colors.red} onPress={deleteAccount} busy={busy} />
          </>
        ) : null}
      </ScrollView>

      <Sheet visible={editing} onClose={() => setEditing(false)} title={t('account.editProfile', 'Edit Profile')}>
        <View style={{ padding: 16 }}>
          <Field label={t('auth.name', 'Your name')} value={name} onChangeText={setName} notchBg={colors.surface} autoCapitalize="words" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14 }}>
            {AVATARS.map((a) => (
              <Touch key={a} onPress={() => setAvatar(a)} style={[styles.pick, avatar === a && { borderColor: colors.accent, backgroundColor: colors.selected }]}>
                <Txt size={26}>{a}</Txt>
              </Touch>
            ))}
          </View>
          <PillButton
            label={t('common.save')}
            size="lg"
            style={{ marginTop: 16 }}
            disabled={!name.trim()}
            loading={busy}
            onPress={() =>
              run(async () => {
                await auth.saveProfile({ display_name: name.trim(), avatar_emoji: avatar });
                setEditing(false);
              })
            }
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  group: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 62, paddingVertical: 8 },
  pick: { width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: '#3A3A3C', alignItems: 'center', justifyContent: 'center', margin: 4 },
});
