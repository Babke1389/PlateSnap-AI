import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ADVICE, adviceById } from '../../src/data/advice';
import { adviceActionLabel, adviceBody, adviceTitle } from '../../src/lib/adviceText';
import { useStore } from '../../src/lib/store';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { EmptyState } from '../../src/ui/EmptyState';
import { PillButton } from '../../src/ui/PillButton';
import { IconBtn, Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

export default function AdviceDetail() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const a = adviceById(String(id));
  const { recordAdviceView } = store;

  useEffect(() => {
    if (a) recordAdviceView(a.id);
    // Record once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a?.id]);

  if (!a) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={t('drawer.advice', 'My Advice')} />
        <EmptyState icon="book-open-page-variant-outline" text={t('advice.notFound', 'This advice is no longer available.')} />
      </View>
    );
  }

  const fav = store.adviceFavorites.includes(a.id);
  const body = adviceBody(a);
  const title = adviceTitle(a);
  const action = adviceActionLabel(a);
  // Two more tips from the same category to keep reading.
  const more = ADVICE.filter((x) => x.id !== a.id && x.category === a.category).slice(0, 3);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={t('drawer.advice', 'My Advice')}
        right={
          <View style={{ flexDirection: 'row' }}>
            <IconBtn name={fav ? 'star' : 'star-outline'} size={26} color={fav ? colors.yellow : colors.textPrimary} onPress={() => store.toggleAdviceFavorite(a.id)} />
            <IconBtn name="share-variant-outline" size={24} onPress={() => Share.share({ message: `${title}\n\n${body.join('\n\n')}` }).catch(() => {})} />
          </View>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={[styles.hero, { backgroundColor: a.bg }]}>
          <Txt size={84}>{a.emoji}</Txt>
        </View>
        <View style={{ padding: 18 }}>
          <Txt size={24} weight="semibold" lh={30}>
            {title}
          </Txt>
          {body.map((p, i) => (
            <Txt key={i} size={17} color={colors.textSecondary} lh={25} style={{ marginTop: 14 }}>
              {p}
            </Txt>
          ))}
          {a.action && action ? <PillButton label={action} size="lg" style={{ marginTop: 24 }} onPress={() => router.push(a.action!.href as never)} /> : null}
        </View>
        {more.length ? (
          <View style={{ paddingHorizontal: 18, marginTop: 8 }}>
            <Txt size={18} weight="medium" style={{ marginBottom: 10 }}>
              {t('advice.more', 'More Advice')}
            </Txt>
            {more.map((m) => (
              <Touch key={m.id} feedback="ripple" onPress={() => router.replace(`/advice/${m.id}`)} style={styles.moreRow}>
                <View style={[styles.thumb, { backgroundColor: m.bg }]}>
                  <Txt size={26}>{m.emoji}</Txt>
                </View>
                <Txt size={16} style={{ flex: 1, marginLeft: 12 }} numberOfLines={2}>
                  {adviceTitle(m)}
                </Txt>
              </Touch>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 200, alignItems: 'center', justifyContent: 'center' },
  moreRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  thumb: { width: 52, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
