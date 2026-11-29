import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentLocaleTag } from '../src/lib/calories';
import { useAuth } from '../src/lib/auth';
import { fetchBackup } from '../src/lib/backup';
import { getErrorMessage } from '../src/lib/errors';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { goBack } from '../src/ui/AppHeader';
import { PillButton } from '../src/ui/PillButton';
import { Icon, IconBtn, IconName, Link } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Mode = 'signin' | 'signup' | 'forgot';

function LineInput({
  icon,
  placeholder,
  value,
  onChangeText,
  secure,
  keyboardType,
  autoComplete,
}: {
  icon: IconName;
  placeholder: string;
  value: string;
  onChangeText: (s: string) => void;
  secure?: boolean;
  keyboardType?: 'email-address' | 'default';
  autoComplete?: 'email' | 'password' | 'name' | 'new-password';
}) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={styles.line}>
      <Icon name={icon} size={26} color={colors.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        secureTextEntry={secure && hidden}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'email-address' || secure ? 'none' : 'words'}
        autoComplete={autoComplete}
        autoCorrect={false}
      />
      {secure ? <IconBtn name={hidden ? 'eye-outline' : 'eye-off-outline'} size={24} color={colors.textSecondary} onPress={() => setHidden(!hidden)} /> : null}
    </View>
  );
}

export default function AuthScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const auth = useAuth();
  const store = useStore();
  const [mode, setMode] = useState<Mode>(params.mode ?? 'signin');
  const [name, setName] = useState(store.profile?.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const offerRestore = async () => {
    try {
      const b = await fetchBackup();
      if (!b) return goBack();
      Alert.alert(
        t('auth.restoreTitle', 'Restore your data?'),
        t('auth.restoreText', 'We found a backup from {{date}}. Restoring replaces the food log, weight and settings on this phone.', { date: new Date(b.updatedAt).toLocaleString(currentLocaleTag()) }),
        [
          { text: t('auth.keepPhone', 'Keep This Phone'), style: 'cancel', onPress: goBack },
          {
            text: t('auth.restore', 'Restore'),
            onPress: () => {
              store.update(() => ({ ...b.state, lastBackupAt: b.updatedAt }));
              goBack();
            },
          },
        ]
      );
    } catch {
      goBack();
    }
  };

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim()) return setError(t('auth.needEmail', 'Enter your email.'));
    setBusy(true);
    try {
      if (mode === 'forgot') {
        await auth.resetPassword(email);
        setInfo(t('auth.resetSent', 'If an account exists for this email, we sent a link to reset your password.'));
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setError(t('auth.weakPassword', 'Use a password with at least 6 characters.'));
          return;
        }
        const r = await auth.signUp(email, password, name || store.profile?.name || '');
        if (r.needsConfirmation) {
          setInfo(t('auth.confirmEmail', 'Check your email and tap the link to confirm your account, then sign in.'));
          setMode('signin');
        } else {
          goBack();
        }
      } else {
        await auth.signIn(email, password);
        await offerRestore();
      }
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const title = mode === 'signup' ? t('me.createAccount', 'Create Account') : mode === 'forgot' ? t('auth.forgotTitle', 'Reset Password') : t('me.signIn', 'Sign In');
  const sub =
    mode === 'signup'
      ? t('auth.signupSub', "Back up your progress, use it on another phone and join the Community. It's free.")
      : mode === 'forgot'
        ? t('auth.forgotSub', "Enter the email you used for your account and we'll send you a reset link.")
        : t('auth.signinSub', 'If you have previously created a PlateSnap AI account, you can sign in to it here.');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <IconBtn name="arrow-left" size={26} box={52} onPress={() => (mode === 'forgot' ? setMode('signin') : router.back())} style={{ marginLeft: 6, marginTop: 6 }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 40 }}>
        <Txt size={34} weight="regular" style={{ marginTop: 18 }}>
          {title}
        </Txt>
        <Txt size={17} color={colors.textSecondary} lh={24} style={{ marginTop: 12 }}>
          {sub}
        </Txt>
        {!auth.configured ? (
          <View style={styles.notice}>
            <Txt size={15} color={colors.textSecondary} lh={21}>
              {t('auth.notConfigured', 'Accounts are not set up in this build yet.')}
            </Txt>
          </View>
        ) : null}
        <View style={{ marginTop: 26 }}>
          {mode === 'signup' ? <LineInput icon="account-outline" placeholder={t('auth.name', 'Your name')} value={name} onChangeText={setName} autoComplete="name" /> : null}
          <LineInput icon="email-outline" placeholder={t('auth.email', 'Email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" />
          {mode !== 'forgot' ? (
            <LineInput icon="lock-outline" placeholder={t('auth.password', 'Password')} value={password} onChangeText={setPassword} secure autoComplete={mode === 'signup' ? 'new-password' : 'password'} />
          ) : null}
        </View>
        {error ? (
          <Txt size={15} color={colors.red} style={{ marginTop: 14 }}>
            {error}
          </Txt>
        ) : null}
        {info ? (
          <Txt size={15} color={colors.green} style={{ marginTop: 14 }} lh={21}>
            {info}
          </Txt>
        ) : null}
        <PillButton
          label={mode === 'signup' ? t('me.createAccount', 'Create Account') : mode === 'forgot' ? t('auth.sendLink', 'Send Reset Link') : t('me.signIn', 'Sign In')}
          size="lg"
          style={{ marginTop: 34, height: 54, borderRadius: 27 }}
          loading={busy}
          disabled={!auth.configured || !email.trim() || (mode !== 'forgot' && !password)}
          onPress={submit}
        />
        {mode === 'signin' ? (
          <>
            <Link label={t('auth.forgot', 'Forgot your password?')} size={17} weight="regular" style={{ alignSelf: 'center', marginTop: 26 }} onPress={() => setMode('forgot')} />
            <Link label={t('auth.noAccount', "Don't have an account? Create one")} size={17} weight="regular" style={{ alignSelf: 'center', marginTop: 22 }} onPress={() => setMode('signup')} />
          </>
        ) : mode === 'signup' ? (
          <Link label={t('auth.haveAccount', 'Already have an account? Sign In')} size={17} weight="regular" style={{ alignSelf: 'center', marginTop: 26 }} onPress={() => setMode('signin')} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: '#D8D8D8', height: 64, marginTop: 8 },
  input: { flex: 1, color: colors.textPrimary, fontSize: 18, marginLeft: 16, height: 60 },
  notice: { marginTop: 18, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
});
