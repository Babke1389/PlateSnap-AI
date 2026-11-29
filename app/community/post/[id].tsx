import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addComment, CommentRow, deletePost, fetchComments, fetchPost, PostRow, setCommentLike } from '../../../src/community/api';
import { Avatar, PostCard } from '../../../src/community/PostCard';
import { useAuth } from '../../../src/lib/auth';
import { getErrorMessage } from '../../../src/lib/errors';
import { timeAgo } from '../../../src/lib/format';
import { colors } from '../../../src/theme';
import { AppHeader } from '../../../src/ui/AppHeader';
import { EmptyState } from '../../../src/ui/EmptyState';
import { ErrorNote } from '../../../src/ui/ErrorNote';
import { useKeyboardHeight } from '../../../src/ui/ModalRoot';
import { MoreMenu } from '../../../src/ui/MoreMenu';
import { Icon, IconBtn, Touch } from '../../../src/ui/Touch';
import { Txt } from '../../../src/ui/Txt';

export default function PostScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { id } = useLocalSearchParams<{ id: string }>();
  const auth = useAuth();
  const [post, setPost] = useState<PostRow | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentRow | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([fetchPost(String(id)), fetchComments(String(id))]);
      setPost(p);
      setComments(c);
      setError(null);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Top-level comments, each followed by its replies.
  const rows = useMemo(() => {
    const top = comments.filter((c) => !c.parent_id);
    const out: { c: CommentRow; reply: boolean }[] = [];
    for (const c of top) {
      out.push({ c, reply: false });
      for (const r of comments.filter((x) => x.parent_id === c.id)) out.push({ c: r, reply: true });
    }
    return out;
  }, [comments]);

  const send = async () => {
    if (!text.trim() || !post) return;
    setSending(true);
    try {
      await addComment(post.id, text, replyTo ? (replyTo.parent_id ?? replyTo.id) : undefined);
      setText('');
      setReplyTo(null);
      await load();
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const likeComment = async (c: CommentRow) => {
    const next = { ...c, liked_by_me: !c.liked_by_me, like_count: c.like_count + (c.liked_by_me ? -1 : 1) };
    setComments((s) => s.map((x) => (x.id === c.id ? next : x)));
    try {
      await setCommentLike(c.id, next.liked_by_me);
    } catch {
      setComments((s) => s.map((x) => (x.id === c.id ? c : x)));
    }
  };

  const mine = !!post && post.author_id === auth.user?.id;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        title={t('community.post', 'Post')}
        right={
          mine ? (
            <MoreMenu
              color={colors.textPrimary}
              items={[
                {
                  label: t('community.deletePost', 'Delete Post'),
                  destructive: true,
                  onPress: () =>
                    Alert.alert(t('community.deletePostQ', 'Delete this post?'), undefined, [
                      { text: t('common.cancel'), style: 'cancel' },
                      {
                        text: t('common.delete', 'Delete'),
                        style: 'destructive',
                        onPress: async () => {
                          try {
                            await deletePost(post!.id);
                            router.back();
                          } catch (e) {
                            Alert.alert(getErrorMessage(e));
                          }
                        },
                      },
                    ]),
                },
              ]}
            />
          ) : undefined
        }
      />
      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
      ) : !post ? (
        <View style={{ padding: 16 }}>{error ? <ErrorNote text={error} /> : <EmptyState icon="comment-remove-outline" text={t('community.postGone', 'This post is no longer available.')} />}</View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.c.id}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View>
              <PostCard post={post} full onChanged={setPost} />
              <Txt size={16} weight="medium" style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
                {t('community.comments', { count: comments.length, defaultValue_one: '{{count}} comment', defaultValue_other: '{{count}} comments' })}
              </Txt>
            </View>
          }
          ListEmptyComponent={
            <Txt size={15} color={colors.textMuted} style={{ padding: 16 }}>
              {t('community.firstComment', 'Be the first to comment.')}
            </Txt>
          }
          contentContainerStyle={{ paddingBottom: 20 }}
          renderItem={({ item: { c, reply } }) => (
            <View style={[styles.comment, reply && { paddingLeft: 62 }]}>
              <Touch onPress={() => router.push(`/community/profile?id=${c.author_id}`)}>
                <Avatar emoji={c.avatar_emoji} size={reply ? 30 : 38} />
              </Touch>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <View style={styles.bubble}>
                  <Txt size={15} weight="semibold">
                    {c.display_name || t('community.member', 'Member')}
                    <Txt size={13} color={colors.textMuted}>
                      {'  '}
                      {timeAgo(c.created_at)}
                    </Txt>
                  </Txt>
                  <Txt size={15} lh={21} style={{ marginTop: 2 }}>
                    {c.body}
                  </Txt>
                </View>
                <View style={styles.commentActions}>
                  <Touch onPress={() => likeComment(c)} style={styles.cAction}>
                    <Icon name={c.liked_by_me ? 'thumb-up' : 'thumb-up-outline'} size={18} color={c.liked_by_me ? colors.accent : colors.textSecondary} />
                    <Txt size={14} color={colors.textSecondary} style={{ marginLeft: 6 }}>
                      {t('community.likes', { count: c.like_count, defaultValue_one: '{{count}} like', defaultValue_other: '{{count}} likes' })}
                    </Txt>
                  </Touch>
                  <Touch onPress={() => setReplyTo(c)} style={styles.cAction}>
                    <Txt size={14} color={colors.textSecondary}>
                      {t('community.reply', 'Reply')}
                    </Txt>
                  </Touch>
                </View>
              </View>
            </View>
          )}
        />
      )}
      {post ? (
        <View style={[styles.inputWrap, { paddingBottom: (kb ? 8 : insets.bottom) + 8 }]}>
          {replyTo ? (
            <View style={styles.replying}>
              <Txt size={13} color={colors.textMuted} style={{ flex: 1 }} numberOfLines={1}>
                {t('community.replyingTo', 'Replying to {{name}}', { name: replyTo.display_name })}
              </Txt>
              <IconBtn name="close" size={18} box={28} color={colors.textMuted} onPress={() => setReplyTo(null)} />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={auth.user ? t('community.writeComment', 'Write a comment…') : t('community.signInToComment', 'Sign in to comment')}
              placeholderTextColor={colors.textMuted}
              editable={!!auth.user}
              multiline
              maxLength={1500}
              style={styles.input}
            />
            {sending ? <ActivityIndicator color={colors.accent} style={{ width: 48, height: 48 }} /> : <IconBtn name="send" size={28} box={48} color={text.trim() ? colors.accent : colors.textFaint} disabled={!text.trim()} onPress={send} />}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  comment: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 14, paddingTop: 10 },
  bubble: { backgroundColor: '#262626', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9, alignSelf: 'flex-start', maxWidth: '100%' },
  commentActions: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  cAction: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingRight: 22, paddingLeft: 6 },
  inputWrap: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 8, paddingHorizontal: 10, backgroundColor: colors.bg },
  replying: { flexDirection: 'row', alignItems: 'center', paddingLeft: 8, marginBottom: 4 },
  input: { flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, backgroundColor: '#262626', color: colors.textPrimary, fontSize: 16, paddingHorizontal: 16, paddingVertical: 11 },
});
