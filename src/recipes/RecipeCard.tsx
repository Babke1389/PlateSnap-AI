import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Recipe, recipeNutrition } from '../data/recipes';
import { fmtNum } from '../lib/format';
import { Gradient } from '../ui/Gradient';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

export function RecipeCard({ r, wide }: { r: Recipe; wide?: boolean }) {
  const { t } = useTranslation();
  const n = recipeNutrition(r);
  return (
    <Touch onPress={() => router.push(`/recipe/${r.id}`)} style={[styles.cardWrap, wide ? styles.cardWide : styles.cardNarrow]}>
      <Gradient colors={[r.color, '#111111']} direction="vertical" style={StyleSheet.absoluteFill} />
      <Txt size={wide ? 96 : 84} style={styles.cardEmoji}>
        {r.emoji}
      </Txt>
      <View style={styles.cardFoot}>
        <Txt size={18} color="#FFFFFF" weight="medium" style={{ flex: 1, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 }} numberOfLines={2}>
          {t(`recipes.${r.id}.name`, r.name)}
        </Txt>
        <View style={{ alignItems: 'center', marginLeft: 8 }}>
          <Txt size={20} weight="semibold" color="#FFFFFF">
            {fmtNum(n.calories)}
          </Txt>
          <Txt size={12} color="#FFFFFF" align="center" lh={14}>
            {t('recipes.calsPerServing', 'cals/\nserving')}
          </Txt>
        </View>
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  cardWrap: { borderRadius: 12, overflow: 'hidden', marginHorizontal: 4 },
  cardNarrow: { width: 270, height: 236 },
  cardWide: { height: 220, marginBottom: 12, marginHorizontal: 0 },
  cardEmoji: { position: 'absolute', alignSelf: 'center', top: 30 },
  cardFoot: { position: 'absolute', left: 14, right: 14, bottom: 14, flexDirection: 'row', alignItems: 'flex-end' },
});
