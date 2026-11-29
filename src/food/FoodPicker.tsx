import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { searchDb } from '../data/foods';
import { searchProducts } from '../lib/off';
import { frequentFoods } from '../lib/selectors';
import { useStore } from '../lib/store';
import { FoodItem } from '../lib/types';
import { colors } from '../theme';
import { SearchBar } from '../ui/SearchBar';
import { Txt } from '../ui/Txt';
import { FoodRow } from './FoodRow';
import { localizedDbName } from './names';

// Inline food search used when building meals and recipes or comparing foods.
export function FoodPicker({ onPick, placeholder, maxHeight = 360 }: { onPick: (f: FoodItem) => void; placeholder?: string; maxHeight?: number }) {
  const { t } = useTranslation();
  const store = useStore();
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<FoodItem[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRemote([]);
    if (q.trim().length < 3) return;
    let alive = true;
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await searchProducts(q);
        if (alive) setRemote(r.slice(0, 10));
      } catch {
        if (alive) setRemote([]);
      } finally {
        if (alive) setBusy(false);
      }
    }, 600);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q]);

  const local = useMemo(() => {
    if (!q.trim()) return frequentFoods(store, 12).map((x) => x.food);
    const mine = searchDb(q, undefined, [...store.customFoods, ...store.favoriteFoods]);
    const db = searchDb(q, localizedDbName);
    const seen = new Set<string>();
    return [...mine, ...db].filter((f) => (seen.has(f.id) ? false : (seen.add(f.id), true))).slice(0, 25);
  }, [q, store]);

  return (
    <View>
      <SearchBar value={q} onChangeText={setQ} placeholder={placeholder ?? t('foodSearch.placeholder', 'Enter food name or brand')} />
      {!q.trim() && local.length ? (
        <Txt size={13} color={colors.textMuted} style={{ marginTop: 10, marginLeft: 6 }}>
          {t('picker.frequent', 'Your frequent foods')}
        </Txt>
      ) : null}
      <FlatList
        style={{ maxHeight, marginTop: 6 }}
        keyboardShouldPersistTaps="handled"
        data={[...local, ...remote]}
        keyExtractor={(f) => f.id}
        renderItem={({ item }) => <FoodRow food={item} onPress={() => onPick(item)} />}
        ListFooterComponent={busy ? <ActivityIndicator color={colors.accent} style={{ margin: 12 }} /> : null}
      />
    </View>
  );
}
