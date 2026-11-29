import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { fetchNotifications, NotificationRow } from '../../src/community/api';
import { Avatar } from '../../src/community/PostCard';
import { getErrorMessage } from '../../src/lib/errors';
import { timeAgo } from '../../src/lib/format';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { EmptyState } from '../../src/ui/EmptyState';
import { ErrorNote } from '../../src/ui/ErrorNote';
import { Icon, IconName, Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

const KIND: Record<NotificationRow['kind'], { icon: IconName; color: string }> = {
  like: { icon: 'thumb-up', color: colors.accent },
  comment: { icon: 'comment', color: colors.green },
  friend: { icon: 'account-plus', color: colors.purple },
};

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await fetchNotifications());
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const text = (n: NotificationRow) =>
    n.kind === 'like'
      ? t('community.n.like', '{{name}} liked your post', { name: n.actor_name })
      : n.kind === 'comment'
        ? t('community.n.comment', '{{name}} commented: {{text}}', { name: n.actor_name, text: (n.body ?? '').slice(0, 80) })
        : t('community.n.friend', '{{name}} sent you a friend request', { name: n.actor_name });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={t('community.notifications', 'Notifications')} />
      <FlatList
        data={items}
        keyExtractor={(n, i) => `${n.kind}-${n.created_at}-${i}`}
        contentContainerStyle={{ paddingBottom: 40, flexGrow: 1 }}
        ListHeaderComponent={error ? <ErrorNote text={error} style={{ margin: 12 }} /> : null}
        ListEmptyComponent={loading ? <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} /> : <EmptyState icon="bell-outline" text={t('community.noNotifications', 'Likes, comments and friend requests will show up here.')} />}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.textPrimary} />}
        renderItem={({ item: n }) => (
          <Touch
            feedback="ripple"
            onPress={() => (n.post_id ? router.push(`/community/post/${n.post_id}`) : router.push('/(tabs)/community?tab=friends'))}
            style={styles.row}
          >
            <View>
              <Avatar emoji={n.actor_emoji} size={46} />
              <View style={[styles.badge, { backgroundColor: KIND[n.kind].color }]}>
                <Icon name={KIND[n.kind].icon} size={12} color="#FFFFFF" />
              </View>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Txt size={15} lh={21}>
                {text(n)}
              </Txt>
              <Txt size={13} color={colors.textMuted} style={{ marginTop: 2 }}>
                {timeAgo(n.created_at)}
              </Txt>
            </View>
          </Touch>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  badge: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.bg },
});
