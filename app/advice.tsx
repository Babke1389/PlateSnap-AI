import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ADVICE, Advice, adviceById } from '../src/data/advice';
import { adviceBody, adviceTitle } from '../src/lib/adviceText';
import { timeAgo } from '../src/lib/format';
import { useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';
import { SearchBar } from '../src/ui/SearchBar';
import { Segment } from '../src/ui/Segment';
import { IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Tab = 'history' | 'favorites' | 'all';

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export default function AdviceScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const store = useStore();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'history');
  const [q, setQ] = useState('');

  const items = useMemo(() => {
    let list: { a: Advice; viewedAt?: string }[];
    if (tab === 'history') {
      list = store.adviceViews.map((v) => ({ a: adviceById(v.id), viewedAt: v.viewedAt })).filter((x): x is { a: Advice; viewedAt: string } => !!x.a);
    } else if (tab === 'favorites') {
      list = store.adviceFavorites.map((id) => adviceById(id)).filter((a): a is Advice => !!a).map((a) => ({ a }));
    } else {
      list = ADVICE.map((a) => ({ a }));
    }
    const qq = norm(q.trim());
    if (!qq) return list;
    return list.filter(({ a }) => norm(adviceTitle(a)).includes(qq) || adviceBody(a).some((p) => norm(p).includes(qq)));
  }, [tab, store.adviceViews, store.adviceFavorites, q]);

  const open = (a: Advice) => {
    store.recordAdviceView(a.id);
    router.push(`/advice/${a.id}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={tab === 'all' ? t('advice.allTitle', 'All Advice') : t('dash.adviceHistory', 'Advice History & Favorites')} onLeft={tab === 'all' && !params.tab ? () => setTab('history') : undefined} />
      <FlatList
        data={items}
        keyExtractor={({ a }) => a.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 30, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
            {tab !== 'all' ? (
              <Segment
                outline
                options={[
                  { key: 'history', label: t('advice.history', 'History') },
                  { key: 'favorites', label: t('advice.favorites', 'Favorites') },
                ]}
                value={tab}
                onChange={setTab}
              />
            ) : null}
            <SearchBar value={q} onChangeText={setQ} placeholder={t('advice.search', 'Search')} style={{ marginTop: tab !== 'all' ? 16 : 0, marginBottom: 8 }} />
          </View>
        }
        ListEmptyComponent={
          <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 40 }}>
            {q.trim() ? (
              <EmptyState icon="magnify" text={t('advice.noMatch', 'No advice matches your search.')} />
            ) : tab === 'history' ? (
              <EmptyState icon="book-open-page-variant-outline" text={t('advice.emptyHistory', "You haven't viewed any advice yet")} />
            ) : (
              <EmptyState icon="star-outline" text={t('advice.emptyFavorites', 'Tap the star on any advice to keep it here.')} />
            )}
            {tab !== 'all' ? (
              <Link label={t('advice.browseAll', 'Browse All Advice')} size={17} weight="regular" style={{ alignSelf: 'center' }} onPress={() => setTab('all')} />
            ) : null}
          </View>
        }
        ListFooterComponent={
          items.length && tab !== 'all' ? (
            <Link label={t('advice.browseAll', 'Browse All Advice')} size={17} weight="regular" style={{ alignSelf: 'center', marginTop: 18 }} onPress={() => setTab('all')} />
          ) : null
        }
        renderItem={({ item: { a, viewedAt } }) => {
          const fav = store.adviceFavorites.includes(a.id);
          return (
            <Touch feedback="ripple" onPress={() => open(a)} style={styles.row}>
              <View style={[styles.thumb, { backgroundColor: a.bg }]}>
                <Txt size={30}>{a.emoji}</Txt>
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Txt size={17} numberOfLines={2}>
                  {adviceTitle(a)}
                </Txt>
                <Txt size={14} color={colors.textMuted} numberOfLines={1} style={{ marginTop: 2 }}>
                  {viewedAt ? timeAgo(viewedAt) : adviceBody(a)[0]}
                </Txt>
              </View>
              <IconBtn name={fav ? 'star' : 'star-outline'} size={26} color={fav ? colors.yellow : colors.textMuted} onPress={() => store.toggleAdviceFavorite(a.id)} />
            </Touch>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  thumb: { width: 60, height: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
