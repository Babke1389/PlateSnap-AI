import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Image, Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { todayISO } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { kgToDisplay, longDate, shortDate } from '../src/lib/format';
import { weightOnOrBefore } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { ProgressPhoto } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';
import { ModalRoot } from '../src/ui/ModalRoot';
import { PillButton } from '../src/ui/PillButton';
import { IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

// Picked images live in a cache folder the system may clear, so keep a copy.
async function persist(uri: string): Promise<string> {
  try {
    const dir = new Directory(Paths.document, 'progress-photos');
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const dest = new File(dir, `${Date.now()}.jpg`);
    await new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

function removeFile(uri: string) {
  try {
    if (uri.includes('progress-photos')) {
      const f = new File(uri);
      if (f.exists) f.delete();
    }
  } catch {
    // Already gone.
  }
}

export default function ProgressPhotosScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const store = useStore();
  const photos = store.progressPhotos.filter((p): p is ProgressPhoto & { id: string } => !!p.id);
  const [viewing, setViewing] = useState<(ProgressPhoto & { id: string }) | null>(null);
  const [comparing, setComparing] = useState<string[] | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const units = store.profile?.units ?? 'metric';
  const cell = (width - 6 * 4) / 3;

  const weightFor = (p: ProgressPhoto) => weightOnOrBefore(store, p.dateISO)?.weightKg ?? p.weightKg;
  const fmtW = (kg: number) => {
    const d = kgToDisplay(kg, units);
    return `${d.value} ${d.unit}`;
  };

  const add = async (camera: boolean) => {
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(t('photos.cameraPerm', 'Allow camera access in Settings to take progress photos.'));
          return;
        }
      }
      const res = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (res.canceled || !res.assets?.[0]) return;
      const uri = await persist(res.assets[0].uri);
      store.addProgressPhoto(uri, todayISO());
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    }
  };

  const remove = (p: ProgressPhoto & { id: string }) =>
    Alert.alert(t('photos.deleteQ', 'Delete this photo?'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete', 'Delete'),
        style: 'destructive',
        onPress: () => {
          removeFile(p.uri);
          store.removeProgressPhoto(p.id);
          setViewing(null);
        },
      },
    ]);

  const pair = comparing && comparing.length === 2 ? comparing.map((id) => photos.find((p) => p.id === id)!).sort((a, b) => a.dateISO.localeCompare(b.dateISO)) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={comparing ? t('photos.pickTwo', 'Pick 2 photos') : t('me.progressPhotos', 'Progress Photos')}
        left={comparing ? 'close' : 'back'}
        onLeft={comparing ? () => setComparing(null) : undefined}
        right={
          comparing ? (
            <Link label={t('photos.compare', 'Compare')} size={17} weight="regular" style={{ marginRight: 14, opacity: comparing.length === 2 ? 1 : 0.4 }} onPress={() => comparing.length === 2 && setShowCompare(true)} />
          ) : photos.length >= 2 ? (
            <Link label={t('photos.compare', 'Compare')} size={17} weight="regular" style={{ marginRight: 14 }} onPress={() => setComparing([])} />
          ) : null
        }
      />
      <FlatList
        data={photos}
        keyExtractor={(p) => p.id}
        numColumns={3}
        contentContainerStyle={{ padding: 4, paddingBottom: insets.bottom + 120, flexGrow: 1 }}
        ListEmptyComponent={
          <EmptyState icon="camera-outline" text={t('photos.empty', 'Take a photo every few weeks in the same spot, light and clothes. Seeing the change is one of the best motivators.')} />
        }
        renderItem={({ item: p }) => {
          const sel = comparing?.includes(p.id);
          return (
            <Touch
              onPress={() => {
                if (!comparing) setViewing(p);
                else if (sel) setComparing(comparing.filter((id) => id !== p.id));
                else if (comparing.length < 2) setComparing([...comparing, p.id]);
              }}
              style={[styles.cell, { width: cell, height: cell * 1.33 }, sel && { borderColor: colors.accent }]}
            >
              <Image source={{ uri: p.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              <View style={styles.caption}>
                <Txt size={12} color="#FFFFFF">
                  {shortDate(p.dateISO)}
                </Txt>
                <Txt size={12} color="#FFFFFF" weight="medium">
                  {fmtW(weightFor(p))}
                </Txt>
              </View>
              {sel ? <IconBtn name="check-circle" size={26} color={colors.accent} style={{ position: 'absolute', top: 2, right: 2 }} /> : null}
            </Touch>
          );
        }}
      />
      {!comparing ? (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
          <PillButton label={t('photos.take', 'Take Photo')} icon="camera" size="lg" flex onPress={() => add(true)} />
          <View style={{ width: 12 }} />
          <PillButton label={t('photos.gallery', 'From Gallery')} icon="image-outline" variant="outline" size="lg" flex onPress={() => add(false)} />
        </View>
      ) : null}

      <Modal visible={!!viewing} transparent={false} animationType="fade" onRequestClose={() => setViewing(null)} statusBarTranslucent navigationBarTranslucent>
        <ModalRoot>
          {viewing ? (
            <View style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top }}>
              <View style={styles.viewerBar}>
                <IconBtn name="close" size={26} onPress={() => setViewing(null)} />
                <View style={{ flex: 1, marginLeft: 6 }}>
                  <Txt size={17}>{longDate(viewing.dateISO)}</Txt>
                  <Txt size={14} color={colors.textMuted}>
                    {fmtW(weightFor(viewing))}
                  </Txt>
                </View>
                <IconBtn name="trash-can-outline" size={24} onPress={() => remove(viewing)} />
              </View>
              <Image source={{ uri: viewing.uri }} style={{ flex: 1 }} resizeMode="contain" />
              <View style={{ height: insets.bottom + 12 }} />
            </View>
          ) : null}
        </ModalRoot>
      </Modal>

      <Modal visible={showCompare && !!pair} animationType="slide" onRequestClose={() => setShowCompare(false)} statusBarTranslucent navigationBarTranslucent>
        <ModalRoot>
          {pair ? (
            <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
              <View style={styles.viewerBar}>
                <IconBtn name="close" size={26} onPress={() => setShowCompare(false)} />
                <Txt size={19} weight="medium" style={{ marginLeft: 6 }}>
                  {t('photos.compare', 'Compare')}
                </Txt>
              </View>
              <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
                <View style={{ flexDirection: 'row', padding: 6 }}>
                  {pair.map((p, i) => (
                    <View key={p.id} style={{ flex: 1, margin: 4 }}>
                      <Image source={{ uri: p.uri }} style={{ width: '100%', aspectRatio: 0.75, borderRadius: 10 }} resizeMode="cover" />
                      <Txt size={13} color={colors.textMuted} align="center" style={{ marginTop: 6 }}>
                        {i === 0 ? t('photos.before', 'Before') : t('photos.after', 'After')} · {shortDate(p.dateISO)}
                      </Txt>
                      <Txt size={18} align="center" weight="medium">
                        {fmtW(weightFor(p))}
                      </Txt>
                    </View>
                  ))}
                </View>
                {(() => {
                  const diff = weightFor(pair[1]) - weightFor(pair[0]);
                  const days = Math.round((new Date(pair[1].dateISO).getTime() - new Date(pair[0].dateISO).getTime()) / 86400000);
                  const d = kgToDisplay(Math.abs(diff), units);
                  return (
                    <Txt size={17} align="center" color={diff <= 0 ? colors.green : colors.orange} style={{ marginTop: 12 }}>
                      {diff <= 0 ? t('photos.lost', '−{{w}} {{u}} in {{days}} days', { w: d.value, u: d.unit, days }) : t('photos.gained', '+{{w}} {{u}} in {{days}} days', { w: d.value, u: d.unit, days })}
                    </Txt>
                  );
                })()}
              </ScrollView>
            </View>
          ) : null}
        </ModalRoot>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { margin: 2, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 2, borderColor: 'transparent' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, paddingVertical: 4, backgroundColor: 'rgba(0,0,0,0.55)' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.divider },
  viewerBar: { flexDirection: 'row', alignItems: 'center', height: 58, paddingHorizontal: 4 },
});
