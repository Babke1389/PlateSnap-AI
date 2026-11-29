import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { getErrorMessage } from '../lib/errors';
import { timeAgo } from '../lib/format';
import { colors } from '../theme';
import { EmptyState } from '../ui/EmptyState';
import { ErrorNote } from '../ui/ErrorNote';
import { PillButton } from '../ui/PillButton';
import { SearchBar } from '../ui/SearchBar';
import { Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import {
  ChatRow,
  fetchChats,
  fetchFeed,
  fetchFriends,
  fetchGroups,
  FriendRow,
  GroupRow,
  joinGroup,
  leaveGroup,
  PersonRow,
  PostRow,
  respondFriend,
  searchPeople,
} from './api';
import { Composer } from './Composer';
import { Avatar, PostCard } from './PostCard';
import { CommunityTab } from './types';

export function usePosts(opts: { favorites?: boolean; groupId?: string; authorId?: string }) {
  const { favorites, groupId, authorId } = opts;
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchFeed({ favorites, groupId, authorId });
      setPosts(rows);
      setDone(rows.length < 20);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [favorites, groupId, authorId]);
  const more = async () => {
    if (done || loading || !posts.length) return;
    try {
      const rows = await fetchFeed({ favorites, groupId, authorId, before: posts[posts.length - 1].created_at });
      setPosts((p) => [...p, ...rows]);
      setDone(rows.length < 20);
    } catch {
      setDone(true);
    }
  };
  // Reload whenever the screen comes back into view (e.g. after posting).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );
  return { posts, loading, error, load, more };
}

function Feed({ favorites }: { favorites: boolean }) {
  const { t } = useTranslation();
  const { posts, loading, error, load, more } = usePosts({ favorites });
  return (
    <FlatList
      data={posts}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <PostCard post={item} />}
      ListHeaderComponent={
        <>
          {!favorites ? <Composer /> : null}
          {error ? <ErrorNote text={error} style={{ margin: 12 }} /> : null}
        </>
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator color={colors.textPrimary} style={{ marginTop: 60 }} />
        ) : (
          <EmptyState
            icon={favorites ? 'star-outline' : 'forum-outline'}
            text={favorites ? t('community.noFavorites', 'Tap the star on a post to save it here.') : t('community.noPosts', 'No posts yet. Be the first to share your journey!')}
          />
        )
      }
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.textPrimary} />}
      onEndReached={more}
      onEndReachedThreshold={0.4}
      contentContainerStyle={{ paddingBottom: 40 }}
    />
  );
}

function Groups() {
  const { t } = useTranslation();
  const [groups, setGroups] = useState<GroupRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    fetchGroups()
      .then(setGroups)
      .catch((e) => setError(getErrorMessage(e)));
  }, []);
  useEffect(load, [load]);
  const toggle = async (g: GroupRow) => {
    try {
      if (g.is_member) await leaveGroup(g.id);
      else await joinGroup(g.id);
      setGroups((list) => list?.map((x) => (x.id === g.id ? { ...x, is_member: !x.is_member, member_count: x.member_count + (x.is_member ? -1 : 1) } : x)) ?? null);
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    }
  };
  return (
    <FlatList
      data={groups ?? []}
      keyExtractor={(g) => g.id}
      ListHeaderComponent={
        <View style={{ padding: 14 }}>
          <PillButton label={t('community.createGroup', 'Create Group')} icon="plus" variant="outline" onPress={() => router.push('/community/new-group')} />
          {error ? <ErrorNote text={error} /> : null}
        </View>
      }
      ListEmptyComponent={groups === null ? <ActivityIndicator color={colors.textPrimary} style={{ marginTop: 40 }} /> : null}
      renderItem={({ item: g }) => (
        <Touch feedback="ripple" onPress={() => router.push(`/community/group/${g.id}`)} style={styles.row}>
          <View style={styles.groupIcon}>
            <Txt size={26}>{g.emoji ?? '👥'}</Txt>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Txt size={17} weight="medium">
              {g.name}
            </Txt>
            <Txt size={13} color={colors.textMuted} numberOfLines={2}>
              {t('community.members', { count: g.member_count, defaultValue_one: '{{count}} member', defaultValue_other: '{{count}} members' })}
              {g.description ? ` · ${g.description}` : ''}
            </Txt>
          </View>
          <PillButton size="sm" variant={g.is_member ? 'tonal' : 'filled'} label={g.is_member ? t('community.joined', 'Joined') : t('community.join', 'Join')} onPress={() => toggle(g)} />
        </Touch>
      )}
    />
  );
}

function Friends() {
  const { t } = useTranslation();
  const [friends, setFriends] = useState<FriendRow[] | null>(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<PersonRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    fetchFriends()
      .then(setFriends)
      .catch((e) => setError(getErrorMessage(e)));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    if (q.trim().length < 2) {
      setFound([]);
      return;
    }
    const id = setTimeout(() => searchPeople(q).then(setFound).catch(() => setFound([])), 400);
    return () => clearTimeout(id);
  }, [q]);

  const person = (p: PersonRow, right?: React.ReactNode) => (
    <Touch key={p.id} feedback="ripple" onPress={() => router.push(`/community/profile?id=${p.id}`)} style={styles.row}>
      <Avatar emoji={p.avatar_emoji} />
      <Txt size={17} style={{ flex: 1, marginLeft: 12 }}>
        {p.display_name}
      </Txt>
      {right}
    </Touch>
  );

  const incoming = (friends ?? []).filter((f) => f.status === 'pending' && f.incoming);
  const accepted = (friends ?? []).filter((f) => f.status === 'accepted');
  const outgoing = (friends ?? []).filter((f) => f.status === 'pending' && !f.incoming);

  return (
    <FlatList
      data={[]}
      renderItem={null}
      ListHeaderComponent={
        <View>
          <View style={{ padding: 12 }}>
            <SearchBar value={q} onChangeText={setQ} placeholder={t('community.findPeople', 'Find people by name')} />
          </View>
          {error ? <ErrorNote text={error} style={{ marginHorizontal: 12 }} /> : null}
          {found.map((p) => person(p))}
          {incoming.length ? (
            <Txt size={15} weight="semibold" color={colors.textMuted} style={styles.section}>
              {t('community.requests', 'Friend requests')}
            </Txt>
          ) : null}
          {incoming.map((f) =>
            person(
              f,
              <View style={{ flexDirection: 'row' }}>
                <PillButton size="sm" label={t('community.accept', 'Accept')} onPress={() => respondFriend(f.id, true).then(load)} />
                <PillButton size="sm" variant="tonal" label={t('community.decline', 'Decline')} onPress={() => respondFriend(f.id, false).then(load)} style={{ marginLeft: 6 }} />
              </View>
            )
          )}
          <Txt size={15} weight="semibold" color={colors.textMuted} style={styles.section}>
            {t('community.friends', 'Friends')}
          </Txt>
          {friends === null ? <ActivityIndicator color={colors.textPrimary} /> : null}
          {friends && !accepted.length ? (
            <Txt size={15} color={colors.textMuted} style={{ paddingHorizontal: 16 }}>
              {t('community.noFriends', 'Search above to find friends, or add people from their posts.')}
            </Txt>
          ) : null}
          {accepted.map((f) => person(f))}
          {outgoing.length ? (
            <Txt size={15} weight="semibold" color={colors.textMuted} style={styles.section}>
              {t('community.sent', 'Sent requests')}
            </Txt>
          ) : null}
          {outgoing.map((f) => person(f, <Txt size={13} color={colors.textMuted}>{t('community.pending', 'Pending')}</Txt>))}
        </View>
      }
    />
  );
}

function Chats() {
  const { t } = useTranslation();
  const [chats, setChats] = useState<ChatRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchChats()
      .then(setChats)
      .catch((e) => setError(getErrorMessage(e)));
  }, []);
  return (
    <FlatList
      data={chats ?? []}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={error ? <ErrorNote text={error} style={{ margin: 12 }} /> : null}
      ListEmptyComponent={
        chats === null ? (
          <ActivityIndicator color={colors.textPrimary} style={{ marginTop: 40 }} />
        ) : (
          <EmptyState icon="chat-outline" text={t('community.noChats', 'Start a chat from a friend\'s profile.')} />
        )
      }
      renderItem={({ item: c }) => (
        <Touch feedback="ripple" onPress={() => router.push(`/community/chat/${c.id}?name=${encodeURIComponent(c.other.display_name)}`)} style={styles.row}>
          <Avatar emoji={c.other.avatar_emoji} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Txt size={17} weight="medium">
              {c.other.display_name}
            </Txt>
            <Txt size={14} color={colors.textMuted} numberOfLines={1}>
              {c.last_body ?? ''}
            </Txt>
          </View>
          {c.last_at ? (
            <Txt size={12} color={colors.textMuted}>
              {timeAgo(c.last_at)}
            </Txt>
          ) : null}
        </Touch>
      )}
    />
  );
}

export function CommunityFeed({ tab }: { tab: CommunityTab }) {
  if (tab === 'home') return <Feed favorites={false} />;
  if (tab === 'favorites') return <Feed favorites />;
  if (tab === 'groups') return <Groups />;
  if (tab === 'friends') return <Friends />;
  return <Chats />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, minHeight: 64 },
  groupIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' },
  section: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 },
});
