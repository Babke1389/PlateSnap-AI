import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scaleFood } from '../src/data/foods';
import { FoodPicker } from '../src/food/FoodPicker';
import { foodName, servingName } from '../src/food/names';
import { inferMealType } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { fmtNum } from '../src/lib/format';
import { itemFromFood, mealFromFood, userRecipeAsFood } from '../src/lib/foodLog';
import { fetchPageText, importRecipe, recognizeText, RecognizedItem } from '../src/lib/recognize';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { FoodItem, MealType, SavedMealItem } from '../src/lib/types';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { Chip } from '../src/ui/Chip';
import { ErrorNote } from '../src/ui/ErrorNote';
import { Field, num } from '../src/ui/Field';
import { MoreMenu } from '../src/ui/MoreMenu';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { IconBtn } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

function fromRecognized(it: RecognizedItem): SavedMealItem {
  return { name: it.name, servings: 1, servingLabel: it.portion, calories: it.calories, proteinG: it.proteinG, carbsG: it.carbsG, fatG: it.fatG, micros: it.micros };
}

export default function RecipeEdit() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; import?: string }>();
  const store = useStore();
  const { dateISO } = useSelectedDate();
  const existing = params.id ? store.recipes.find((r) => r.id === params.id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [servings, setServings] = useState(String(existing?.servings ?? 4));
  const [emoji, setEmoji] = useState(existing?.emoji ?? '🍲');
  const [ingredients, setIngredients] = useState<SavedMealItem[]>(existing?.ingredients ?? []);
  const [instructions, setInstructions] = useState(existing?.instructions ?? '');
  const [sourceUrl, setSourceUrl] = useState(existing?.sourceUrl ?? '');
  const [sheet, setSheet] = useState<null | 'pick' | 'text' | 'import' | 'log'>(params.import ? 'import' : null);
  const [pending, setPending] = useState<FoodItem | null>(null);
  const [amount, setAmount] = useState('1');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mealType, setMealType] = useState<MealType>(inferMealType());
  const [logServings, setLogServings] = useState('1');

  const total = ingredients.reduce((a, i) => a + i.calories, 0);
  const per = total / Math.max(num(servings), 1);
  const valid = name.trim() && ingredients.length > 0 && num(servings) > 0;

  const persist = () => {
    const data = { name: name.trim(), servings: Math.max(1, Math.round(num(servings))), ingredients, instructions: instructions.trim() || undefined, sourceUrl: sourceUrl || undefined, emoji };
    if (existing) {
      store.updateRecipe(existing.id, data);
      return existing.id;
    }
    return store.addRecipe(data).id;
  };

  const runText = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await recognizeText(text.trim());
      setIngredients((s) => [...s, ...r.items.map(fromRecognized)]);
      setText('');
      setSheet(null);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const runImport = async () => {
    setBusy(true);
    setError(null);
    try {
      const page = await fetchPageText(url.trim());
      const r = await importRecipe(page);
      setName(r.name);
      setServings(String(r.servings));
      if (r.emoji) setEmoji(r.emoji);
      setIngredients(r.ingredients.map(fromRecognized));
      setInstructions(r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'));
      setSourceUrl(url.trim());
      setSheet(null);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={existing ? t('recipeEdit.edit', 'Edit Recipe') : t('recipeEdit.new', 'New Recipe')}
        right={
          <MoreMenu
            color={colors.textPrimary}
            items={[
              { label: t('recipeEdit.importWeb', 'Import Web Recipe'), onPress: () => setSheet('import') },
              ...(existing
                ? [
                    {
                      label: t('common.remove'),
                      destructive: true,
                      onPress: () =>
                        Alert.alert(t('recipeEdit.deleteQ', 'Delete this recipe?'), existing.name, [
                          { text: t('common.cancel'), style: 'cancel' },
                          {
                            text: t('common.remove'),
                            style: 'destructive',
                            onPress: () => {
                              store.removeRecipe(existing.id);
                              router.back();
                            },
                          },
                        ]),
                    },
                  ]
                : []),
            ]}
          />
        }
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 150 }}>
        <View style={{ flexDirection: 'row' }}>
          <Field label={t('recipeEdit.emoji', 'Icon')} value={emoji} onChangeText={(v) => setEmoji(v.slice(-2) || '🍲')} style={{ width: 80, marginRight: 10 }} />
          <Field label={t('recipeEdit.name', 'Recipe name')} value={name} onChangeText={setName} autoCapitalize="sentences" style={{ flex: 1 }} />
        </View>
        <Field label={t('recipes.servings', 'Servings')} value={servings} onChangeText={setServings} keyboardType="number-pad" style={{ marginTop: 10, width: 140 }} />
        <View style={styles.head}>
          <Txt size={17} weight="medium" style={{ flex: 1 }}>
            {t('recipeEdit.ingredients', 'Ingredients')}
          </Txt>
          <Txt size={15} color={colors.green}>
            {fmtNum(per)} {t('food.calsShort', 'cals')} / {t('recipes.serving', 'serving')}
          </Txt>
        </View>
        {ingredients.map((i, idx) => (
          <View key={idx} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Txt size={16}>{i.name}</Txt>
              <Txt size={13} color={colors.textMuted}>
                {i.servings !== 1 ? `${fmtNum(i.servings, 2)} × ` : ''}
                {servingName(i.servingLabel ?? '')}
              </Txt>
            </View>
            <Txt size={15} color={colors.green}>
              {fmtNum(i.calories)}
            </Txt>
            <IconBtn name="close" size={20} color={colors.textMuted} box={36} onPress={() => setIngredients((s) => s.filter((_, j) => j !== idx))} />
          </View>
        ))}
        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <PillButton label={t('recipeEdit.addFood', 'Add Food')} icon="plus" variant="outline" flex onPress={() => setSheet('pick')} />
          <View style={{ width: 10 }} />
          <PillButton label={t('recipeEdit.addText', 'Type List')} icon="text-box-outline" variant="outline" flex onPress={() => setSheet('text')} />
        </View>
        <Txt size={17} weight="medium" style={{ marginTop: 24, marginBottom: 6 }}>
          {t('recipes.steps', 'Instructions')}
        </Txt>
        <TextInput
          value={instructions}
          onChangeText={setInstructions}
          multiline
          placeholder={t('recipeEdit.stepsPh', 'Optional: how to make it')}
          placeholderTextColor={colors.textMuted}
          style={styles.steps}
        />
        {sourceUrl ? (
          <Txt size={12} color={colors.textMuted} style={{ marginTop: 8 }} numberOfLines={1}>
            {t('recipeEdit.source', 'Source')}: {sourceUrl}
          </Txt>
        ) : null}
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}>
        <PillButton
          label={t('common.save')}
          variant="outline"
          size="lg"
          disabled={!valid}
          style={{ marginRight: 12 }}
          onPress={() => {
            persist();
            router.back();
          }}
        />
        <PillButton label={t('recipeEdit.saveLog', 'Save & Log')} variant="green" size="lg" flex disabled={!valid} onPress={() => setSheet('log')} />
      </View>

      <Sheet visible={sheet !== null} onClose={() => { setSheet(null); setPending(null); setError(null); }} title={
        sheet === 'pick' ? (pending ? foodName(pending) : t('recipeEdit.addFood', 'Add Food')) : sheet === 'text' ? t('recipeEdit.addText', 'Type List') : sheet === 'import' ? t('recipeEdit.importWeb', 'Import Web Recipe') : t('recipes.logTitle', 'Log Recipe')
      }>
        <View style={{ padding: 14 }}>
          {sheet === 'pick' ? (
            pending ? (
              <View>
                <Field label={servingName(pending.serving.label)} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" suffix="×" autoFocus notchBg={colors.surface} />
                <Txt size={15} color={colors.green} style={{ marginTop: 10 }}>
                  {fmtNum(scaleFood(pending, pending.serving, num(amount)).calories)} {t('food.calsShort', 'cals')}
                </Txt>
                <PillButton
                  label={t('createMeal.add', 'Add')}
                  style={{ marginTop: 14 }}
                  disabled={!(num(amount) > 0)}
                  onPress={() => {
                    setIngredients((s) => [...s, itemFromFood(pending, num(amount))]);
                    setPending(null);
                    setAmount('1');
                    setSheet(null);
                  }}
                />
              </View>
            ) : (
              <FoodPicker onPick={setPending} />
            )
          ) : null}
          {sheet === 'text' ? (
            <View>
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                autoFocus
                placeholder={t('recipeEdit.textPh', 'e.g. 500 g chicken breast, 2 cups rice, 1 onion, 2 tbsp olive oil')}
                placeholderTextColor={colors.textMuted}
                style={[styles.steps, { minHeight: 110 }]}
              />
              {error ? <ErrorNote text={error} /> : null}
              <PillButton label={t('recipeEdit.recognize', 'Add Ingredients')} loading={busy} disabled={!text.trim()} style={{ marginTop: 14 }} onPress={runText} />
            </View>
          ) : null}
          {sheet === 'import' ? (
            <View>
              <Txt size={15} color={colors.textSecondary} lh={21}>
                {t('recipeEdit.importText', 'Paste the address of a recipe page. AI reads the ingredients and steps and estimates the nutrition.')}
              </Txt>
              <Field label="URL" value={url} onChangeText={setUrl} autoCapitalize="none" autoFocus notchBg={colors.surface} style={{ marginTop: 10 }} />
              {error ? <ErrorNote text={error} /> : null}
              <PillButton label={t('recipeEdit.import', 'Import')} loading={busy} disabled={url.trim().length < 6} style={{ marginTop: 14 }} onPress={runImport} />
            </View>
          ) : null}
          {sheet === 'log' ? (
            <View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {MEALS.map((m) => (
                  <Chip key={m} label={t(`mealType.${m}`)} selected={m === mealType} onPress={() => setMealType(m)} />
                ))}
              </View>
              <Field label={t('recipes.servings', 'Servings')} value={logServings} onChangeText={setLogServings} keyboardType="decimal-pad" notchBg={colors.surface} />
              <PillButton
                label={t('food.logCals', 'Log {{n}} cals', { n: fmtNum(per * num(logServings)) })}
                variant="green"
                style={{ marginTop: 14 }}
                disabled={!(num(logServings) > 0)}
                onPress={() => {
                  const id = persist();
                  const food = userRecipeAsFood({ ...store, recipes: [...store.recipes.filter((r) => r.id !== id), { id, name: name.trim(), servings: Math.max(1, Math.round(num(servings))), ingredients, emoji, createdAt: new Date().toISOString() }] }, id);
                  if (food) store.addMeal(mealFromFood(food, food.serving, num(logServings), mealType, dateISO, 'recipe'));
                  setSheet(null);
                  router.back();
                }}
              />
            </View>
          ) : null}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 6 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.divider },
  steps: { minHeight: 120, borderRadius: 8, borderWidth: 1, borderColor: '#5A5A5E', color: colors.textPrimary, fontSize: 16, padding: 12, textAlignVertical: 'top' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.divider },
});
