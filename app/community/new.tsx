import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createPost } from '../../src/community/api';
import { Avatar } from '../../src/community/PostCard';
import { useAuth } from '../../src/lib/auth';
import { getErrorMessage } from '../../src/lib/errors';
import { kgToDisplay } from '../../src/lib/format';
import { latestWeight } from '../../src/lib/selectors';
import { useStore } from '../../src/lib/store';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { ErrorNote } from '../../src/ui/ErrorNote';
import { PillButton } from '../../src/ui/PillButton';
import { Toggle } from '../../src/ui/Toggle';
import { Icon, IconBtn, Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

const MAX_IMAGES = 4;

export default function NewPost() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ group?: string; groupName?: string }>();
  const auth = useAuth();
  const store = useStore();
  const [body, setBody] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [withWeight, setWithWeight] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const w = latestWeight(store)?.weightKg ?? store.profile?.weightKg;
  const wd = w ? kgToDisplay(w, store.profile?.units ?? 'metric') : null;

  const pick = async (camera: boolean) => {
    setError(null);
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return setError(t('photos.cameraPerm', 'Allow camera access in Settings to take progress photos.'));
      }
      const res = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: MAX_IMAGES - images.length });
      if (res.canceled) return;
      setImages((s) => [...s, ...res.assets.map((a) => a.uri)].slice(0, MAX_IMAGES));
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const submit = async () => {
    if (!body.trim() && !images.length) return;
    setBusy(true);
    setError(null);
    try {
      await createPost({ body, imageUris: images, weightKg: withWeight && w ? w : undefined, groupId: params.group });
      router.back();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="close"
        title={params.groupName ? decodeURIComponent(params.groupName) : t('community.newPost', 'New Post')}
        right={<PillButton label={t('community.post', 'Post')} size="sm" style={{ marginRight: 10 }} loading={busy} disabled={!auth.user || (!body.trim() && !images.length)} onPress={submit} />}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Avatar emoji={auth.profile?.avatar_emoji ?? null} />
          <Txt size={17} weight="medium" style={{ marginLeft: 12 }}>
            {auth.profile?.display_name || store.profile?.name || t('community.member', 'Member')}
          </Txt>
        </View>
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder={t('community.howJourney', 'How is your journey?')}
          placeholderTextColor={colors.textMuted}
          multiline
          autoFocus
          maxLength={3000}
          style={styles.input}
        />
        {images.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            {images.map((u, i) => (
              <View key={u} style={{ marginRight: 8 }}>
                <Image source={{ uri: u }} style={styles.thumb} />
                <IconBtn name="close-circle" size={26} color="#FFFFFF" box={34} style={{ position: 'absolute', top: 0, right: 0 }} onPress={() => setImages((s) => s.filter((_, j) => j !== i))} />
              </View>
            ))}
          </ScrollView>
        ) : null}
        <View style={styles.tools}>
          <Touch onPress={() => pick(false)} disabled={images.length >= MAX_IMAGES} style={styles.tool}>
            <Icon name="image-outline" size={26} color={images.length >= MAX_IMAGES ? colors.textFaint : colors.accent} />
            <Txt size={15} color={images.length >= MAX_IMAGES ? colors.textFaint : colors.accent} style={{ marginLeft: 8 }}>
              {t('community.photos', 'Photos')}
            </Txt>
          </Touch>
          <Touch onPress={() => pick(true)} disabled={images.length >= MAX_IMAGES} style={styles.tool}>
            <Icon name="camera-outline" size={26} color={images.length >= MAX_IMAGES ? colors.textFaint : colors.accent} />
            <Txt size={15} color={images.length >= MAX_IMAGES ? colors.textFaint : colors.accent} style={{ marginLeft: 8 }}>
              {t('community.camera', 'Camera')}
            </Txt>
          </Touch>
        </View>
        {wd ? (
          <View style={styles.weightRow}>
            <Icon name="scale-bathroom" size={24} color={colors.yellow} />
            <Txt size={16} style={{ flex: 1, marginLeft: 12 }}>
              {t('community.addWeight', 'Show my weight ({{w}} {{u}})', { w: wd.value, u: wd.unit })}
            </Txt>
            <Toggle value={withWeight} onChange={setWithWeight} />
          </View>
        ) : null}
        {error ? <ErrorNote text={error} style={{ marginTop: 14 }} /> : null}
        <Txt size={13} color={colors.textFaint} lh={18} style={{ marginTop: 18 }}>
          {t('community.publicNote', 'Posts are visible to all PlateSnap AI members. Be kind, and never share medical advice as fact.')}
        </Txt>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { color: colors.textPrimary, fontSize: 18, minHeight: 140, textAlignVertical: 'top', marginTop: 14, lineHeight: 25 },
  thumb: { width: 110, height: 140, borderRadius: 10, backgroundColor: colors.surface },
  tools: { flexDirection: 'row', marginTop: 14, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10 },
  tool: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingRight: 24 },
  weightRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 6 },
});
