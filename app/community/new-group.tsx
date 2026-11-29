import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createGroup } from '../../src/community/api';
import { getErrorMessage } from '../../src/lib/errors';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { ErrorNote } from '../../src/ui/ErrorNote';
import { Field } from '../../src/ui/Field';
import { PillButton } from '../../src/ui/PillButton';
import { Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

const EMOJIS = ['👥', '🥗', '🏃', '💪', '🧘', '🚴', '🍳', '🥑', '🌱', '🔥', '⚖️', '❤️', '👶', '🧓', '🎯', '☕'];

export default function NewGroup() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [emoji, setEmoji] = useState('👥');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const id = await createGroup(name, desc, emoji);
      router.replace(`/community/group/${id}`);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('community.createGroup', 'Create Group')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <Field label={t('community.groupName', 'Group name')} value={name} onChangeText={setName} autoCapitalize="sentences" maxLength={60} />
        <View style={{ marginTop: 14 }}>
          <Field label={t('community.groupDesc', 'What is this group about?')} value={desc} onChangeText={setDesc} autoCapitalize="sentences" multiline maxLength={300} />
        </View>
        <Txt size={15} color={colors.textMuted} style={{ marginTop: 18, marginBottom: 8 }}>
          {t('community.groupIcon', 'Icon')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {EMOJIS.map((e) => (
            <Touch key={e} onPress={() => setEmoji(e)} style={[styles.pick, emoji === e && { borderColor: colors.accent, backgroundColor: colors.selected }]}>
              <Txt size={26}>{e}</Txt>
            </Touch>
          ))}
        </View>
        {error ? <ErrorNote text={error} style={{ marginTop: 14 }} /> : null}
        <PillButton label={t('community.createGroup', 'Create Group')} size="lg" style={{ marginTop: 22 }} disabled={name.trim().length < 3} loading={busy} onPress={create} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pick: { width: 54, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: '#3A3A3C', alignItems: 'center', justifyContent: 'center', margin: 4 },
});
