import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { fetchGroup, GroupRow, joinGroup, leaveGroup } from '../../../src/community/api';
import { usePosts } from '../../../src/community/CommunityFeed';
import { Composer } from '../../../src/community/Composer';
import { PostCard } from '../../../src/community/PostCard';
import { useAuth } from '../../../src/lib/auth';
import { getErrorMessage } from '../../../src/lib/errors';
import { colors } from '../../../src/theme';
import { AppHeader } from '../../../src/ui/AppHeader';
import { EmptyState } from '../../../src/ui/EmptyState';
import { ErrorNote } from '../../../src/ui/ErrorNote';
import { PillButton } from '../../../src/ui/PillButton';
import { Txt } from '../../../src/ui/Txt';

export default function GroupScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const auth = useAuth();
  const [group, setGroup] = useState<GroupRow | null>(null);
  const [busy, setBusy] = useState(false);
  const { posts, loading, error, load, more } = usePosts({ groupId: String(id) });

  const loadGroup = useCallback(async () => {
    try {
      setGroup(await fetchGroup(String(id)));
    } catch {
      setGroup(null);
    }
  }, [id]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  const toggle = async () => {
    if (!group) return;
    if (!auth.user) return router.push('/auth?mode=signin');
    setBusy(true);
    try {
      if (group.is_member) await leaveGroup(group.id);
      else await joinGroup(group.id);
      setGroup({ ...group, is_member: !group.is_member, member_count: group.member_count + (group.is_member ? -1 : 1) });
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={group?.name ?? t('community.group', 'Group')} />
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        ListHeaderComponent={
          <View>
            {group ? (
              <View style={styles.head}>
                <View style={styles.emoji}>
                  <Txt size={40}>{group.emoji ?? '👥'}</Txt>
                </View>
                <Txt size={22} weight="semibold" align="center" style={{ marginTop: 10 }}>
                  {group.name}
                </Txt>
                {group.description ? (
                  <Txt size={15} color={colors.textSecondary} align="center" lh={21} style={{ marginTop: 6, paddingHorizontal: 20 }}>
                    {group.description}
                  </Txt>
                ) : null}
                <Txt size={14} color={colors.textMuted} style={{ marginTop: 8 }}>
                  {t('community.members', { count: group.member_count, defaultValue_one: '{{count}} member', defaultValue_other: '{{count}} members' })}
                </Txt>
                <PillButton
                  label={group.is_member ? t('community.leave', 'Leave Group') : t('community.join', 'Join Group')}
                  variant={group.is_member ? 'outline' : 'filled'}
                  style={{ marginTop: 14, minWidth: 160 }}
                  loading={busy}
                  onPress={toggle}
                />
              </View>
            ) : null}
            {group?.is_member ? <Composer onPress={() => router.push(`/community/new?group=${group.id}&groupName=${encodeURIComponent(group.name)}`)} /> : null}
            {error ? <ErrorNote text={error} style={{ margin: 12 }} /> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
          ) : (
            <EmptyState icon="forum-outline" text={group?.is_member ? t('community.groupEmpty', 'No posts in this group yet. Start the conversation!') : t('community.joinToPost', 'Join the group to post and comment.')} />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              load();
              loadGroup();
            }}
            tintColor={colors.textPrimary}
          />
        }
        onEndReached={more}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{ paddingBottom: 40 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#3A3A3C' },
  emoji: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
});
