import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, FlatList, StyleSheet, View } from 'react-native';
import { fetchFriends, fetchPerson, FriendRow, openChat, PersonRow, removeFriend, requestFriend, respondFriend } from '../../src/community/api';
import { usePosts } from '../../src/community/CommunityFeed';
import { Avatar, PostCard } from '../../src/community/PostCard';
import { useAuth } from '../../src/lib/auth';
import { getErrorMessage } from '../../src/lib/errors';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { EmptyState } from '../../src/ui/EmptyState';
import { PillButton } from '../../src/ui/PillButton';
import { Txt } from '../../src/ui/Txt';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string }>();
  const auth = useAuth();
  const me = auth.user?.id;
  const id = params.id ?? me ?? '';
  const isMe = !!me && id === me;
  const [person, setPerson] = useState<PersonRow | null>(null);
  const [friend, setFriend] = useState<FriendRow | null>(null);
  const [busy, setBusy] = useState(false);
  const { posts, loading, more } = usePosts({ authorId: id || 'none' });

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [p, friends] = await Promise.all([fetchPerson(id), me && !isMe ? fetchFriends() : Promise.resolve([] as FriendRow[])]);
      setPerson(p);
      setFriend(friends.find((f) => f.id === id) ?? null);
    } catch {
      setPerson(null);
    }
  }, [id, me, isMe]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn: () => Promise<void>) => {
    if (!me) return router.push('/auth?mode=signin');
    setBusy(true);
    try {
      await fn();
      await load();
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const message = () =>
    act(async () => {
      const chatId = await openChat(id);
      router.push(`/community/chat/${chatId}?name=${encodeURIComponent(person?.display_name ?? '')}`);
    });

  const name = isMe ? auth.profile?.display_name || person?.display_name : person?.display_name;
  const emoji = isMe ? (auth.profile?.avatar_emoji ?? person?.avatar_emoji ?? null) : (person?.avatar_emoji ?? null);

  let friendButtons: React.ReactNode = null;
  if (!isMe && me) {
    if (!friend) {
      friendButtons = <PillButton label={t('community.addFriend', 'Add Friend')} icon="account-plus-outline" flex loading={busy} onPress={() => act(() => requestFriend(id))} />;
    } else if (friend.status === 'pending' && friend.incoming) {
      friendButtons = (
        <>
          <PillButton label={t('community.accept', 'Accept')} flex loading={busy} onPress={() => act(() => respondFriend(id, true))} />
          <View style={{ width: 10 }} />
          <PillButton label={t('community.decline', 'Decline')} variant="outline" flex onPress={() => act(() => respondFriend(id, false))} />
        </>
      );
    } else if (friend.status === 'pending') {
      friendButtons = <PillButton label={t('community.requested', 'Request Sent')} variant="tonal" flex onPress={() => act(() => removeFriend(id))} />;
    } else {
      friendButtons = (
        <PillButton
          label={t('community.friends', 'Friends')}
          icon="check"
          variant="tonal"
          flex
          onPress={() =>
            Alert.alert(t('community.removeFriendQ', 'Remove from friends?'), undefined, [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('common.remove'), style: 'destructive', onPress: () => act(() => removeFriend(id)) },
            ])
          }
        />
      );
    }
  }

  if (!id) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <AppHeader title={t('community.myProfile', 'My Profile')} />
        <EmptyState icon="account-circle-outline" text={t('community.signInFirst', 'Sign in to use the community.')} action={{ label: t('me.signIn', 'Sign In'), onPress: () => router.push('/auth?mode=signin') }} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={isMe ? t('community.myProfile', 'My Profile') : (name ?? t('community.member', 'Member'))} />
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        onEndReached={more}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={styles.head}>
            <Avatar emoji={emoji} size={88} />
            <Txt size={22} weight="semibold" style={{ marginTop: 12 }}>
              {name || t('community.member', 'Member')}
            </Txt>
            {person?.bio ? (
              <Txt size={15} color={colors.textSecondary} align="center" lh={21} style={{ marginTop: 6, paddingHorizontal: 24 }}>
                {person.bio}
              </Txt>
            ) : null}
            <View style={styles.buttons}>
              {isMe ? (
                <PillButton label={t('account.editProfile', 'Edit Profile')} variant="outline" flex onPress={() => router.push('/account')} />
              ) : (
                <>
                  {friendButtons}
                  {me ? (
                    <>
                      <View style={{ width: 10 }} />
                      <PillButton label={t('community.message', 'Message')} icon="message-outline" variant="outline" flex onPress={message} />
                    </>
                  ) : null}
                </>
              )}
            </View>
            <Txt size={16} weight="medium" style={{ alignSelf: 'flex-start', marginTop: 22, marginLeft: 16 }}>
              {t('community.posts', 'Posts')}
            </Txt>
          </View>
        }
        ListEmptyComponent={loading ? <ActivityIndicator color={colors.accent} style={{ marginTop: 30 }} /> : <EmptyState icon="forum-outline" text={t('community.noPostsYet', 'No posts yet.')} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', paddingTop: 22, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#3A3A3C' },
  buttons: { flexDirection: 'row', paddingHorizontal: 16, marginTop: 16, alignSelf: 'stretch' },
});
