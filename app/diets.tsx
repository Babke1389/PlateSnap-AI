import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { DIETS } from '../src/data/diets';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Gradient } from '../src/ui/Gradient';
import { Icon, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

export default function DietsScreen() {
  const { t } = useTranslation();
  const { plan } = useStore();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('drawer.diets', 'Premium Diets')} premium />
      <ScrollView contentContainerStyle={{ padding: 15, paddingBottom: 40 }}>
        {DIETS.map((d) => (
          <Touch key={d.id} onPress={() => router.push(`/diet/${d.id}`)} style={styles.cardWrap}>
            <Gradient colors={d.colors} style={styles.card}>
              <View style={styles.emojiCloud} pointerEvents="none">
                {d.emojis.map((e, i) => (
                  <Txt key={i} size={i === 0 ? 92 : 60} style={[styles.emoji, EMOJI_POS[i]]}>
                    {e}
                  </Txt>
                ))}
              </View>
              <Txt size={36} weight="bold" color="#FFFFFF">
                {t(`diets.${d.id}.name`, d.name)}
              </Txt>
              {d.subtitle ? (
                <Txt size={22} color="#F5D27A" style={{ marginTop: 2 }}>
                  {t(`diets.${d.id}.subtitle`, d.subtitle)}
                </Txt>
              ) : null}
              <View style={styles.view}>
                <Txt size={20} weight="medium" color={d.subtitle ? '#FFFFFF' : '#F5D27A'}>
                  {plan.dietId === d.id ? t('diets.current', 'My Diet') : t('diets.view', 'View Diet')}
                </Txt>
                <Icon name="chevron-right" size={24} color={d.subtitle ? '#FFFFFF' : '#F5D27A'} />
              </View>
              <View style={{ flex: 1 }} />
              <Txt size={18} color="#FFFFFF" lh={24} style={styles.tagline}>
                {t(`diets.${d.id}.tagline`, d.tagline)}
              </Txt>
            </Gradient>
          </Touch>
        ))}
      </ScrollView>
    </View>
  );
}

const EMOJI_POS = [
  { right: 10, top: 70 },
  { right: 120, bottom: 70 },
  { right: 14, bottom: 30 },
  { right: 150, top: 20 },
];

const styles = StyleSheet.create({
  cardWrap: { borderRadius: 14, overflow: 'hidden', marginBottom: 16 },
  card: { height: 380, padding: 18 },
  emojiCloud: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  emoji: { position: 'absolute', opacity: 0.95 },
  view: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  tagline: { textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 },
});
