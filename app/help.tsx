import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HELP_TOPICS, helpTopic, HelpTopic } from '../src/data/help';
import i18n from '../src/i18n';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { EmptyState } from '../src/ui/EmptyState';
import { SearchBar } from '../src/ui/SearchBar';
import { Icon, IconName, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

function title(h: HelpTopic) {
  return i18n.t(`help.${h.id}.title`, h.title);
}

function body(h: HelpTopic) {
  return h.body.map((p, i) => i18n.t(`help.${h.id}.body${i}`, p));
}

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export default function HelpScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ topic?: string }>();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const topic = params.topic ? helpTopic(params.topic) : undefined;

  const list = useMemo(() => {
    const qq = norm(q.trim());
    if (!qq) return HELP_TOPICS;
    return HELP_TOPICS.filter((h) => norm(title(h)).includes(qq) || body(h).some((p) => norm(p).includes(qq)));
    // Language changes re-render through useTranslation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, t]);

  if (topic) {
    const others = HELP_TOPICS.filter((h) => h.id !== topic.id).slice(0, 6);
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={t('help.title', 'Help & Tips')} />
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 40 }}>
          <View style={styles.bigIcon}>
            <Icon name={topic.icon as IconName} size={34} color={colors.accent} />
          </View>
          <Txt size={24} weight="semibold" lh={30} style={{ marginTop: 14 }}>
            {title(topic)}
          </Txt>
          {body(topic).map((p, i) => (
            <Txt key={i} size={17} color={colors.textSecondary} lh={25} style={{ marginTop: 14 }}>
              {p}
            </Txt>
          ))}
          <Txt size={18} weight="medium" style={{ marginTop: 32, marginBottom: 6 }}>
            {t('help.more', 'More topics')}
          </Txt>
          {others.map((h) => (
            <Touch key={h.id} feedback="ripple" onPress={() => router.replace(`/help?topic=${h.id}`)} style={styles.row}>
              <Icon name={h.icon as IconName} size={24} color={colors.accent} />
              <Txt size={16} style={{ flex: 1, marginLeft: 14 }}>
                {title(h)}
              </Txt>
              <Icon name="chevron-right" size={22} color={colors.textMuted} />
            </Touch>
          ))}
          <Touch feedback="ripple" onPress={() => router.replace('/help')} style={styles.row}>
            <Icon name="help-circle-outline" size={24} color={colors.accent} />
            <Txt size={16} style={{ flex: 1, marginLeft: 14 }}>
              {t('help.all', 'All help topics')}
            </Txt>
            <Icon name="chevron-right" size={22} color={colors.textMuted} />
          </Touch>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('me.support', 'Support & FAQs')} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={{ padding: 12 }}>
          <SearchBar value={q} onChangeText={setQ} placeholder={t('help.search', 'Search help')} />
        </View>
        {list.length ? (
          list.map((h) => {
            const expanded = open === h.id || !!q.trim();
            return (
              <View key={h.id} style={styles.item}>
                <Touch feedback="ripple" onPress={() => setOpen(open === h.id ? null : h.id)} style={styles.row}>
                  <Icon name={h.icon as IconName} size={24} color={colors.accent} />
                  <Txt size={17} style={{ flex: 1, marginLeft: 14 }}>
                    {title(h)}
                  </Txt>
                  <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={24} color={colors.textMuted} />
                </Touch>
                {expanded ? (
                  <View style={{ paddingLeft: 54, paddingRight: 18, paddingBottom: 14 }}>
                    {body(h).map((p, i) => (
                      <Txt key={i} size={15} color={colors.textSecondary} lh={22} style={{ marginTop: i ? 10 : 0 }}>
                        {p}
                      </Txt>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })
        ) : (
          <EmptyState icon="magnify" text={t('help.noMatch', 'No help topics match your search.')} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bigIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  item: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 56 },
});
