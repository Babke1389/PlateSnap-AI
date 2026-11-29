import { File } from 'expo-file-system';
import i18n from '../i18n';
import { supabase } from '../lib/supabase';

export interface PostRow {
  id: string;
  author_id: string;
  group_id: string | null;
  body: string;
  image_urls: string[];
  weight_kg: number | null;
  created_at: string;
  display_name: string;
  avatar_emoji: string | null;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  favorited_by_me: boolean;
}

export interface CommentRow {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  display_name: string;
  avatar_emoji: string | null;
  like_count: number;
  liked_by_me: boolean;
}

export interface GroupRow {
  id: string;
  name: string;
  description: string | null;
  emoji: string | null;
  member_count: number;
  is_member: boolean;
}

export interface PersonRow {
  id: string;
  display_name: string;
  avatar_emoji: string | null;
  bio: string | null;
}

export interface FriendRow extends PersonRow {
  status: 'pending' | 'accepted';
  incoming: boolean;
}

export interface ChatRow {
  id: string;
  other: PersonRow;
  last_body: string | null;
  last_at: string | null;
}

export interface MessageRow {
  id: string;
  chat_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

function db() {
  if (!supabase) throw new Error(i18n.t('auth.notConfigured', 'Accounts are not set up in this build yet.'));
  return supabase;
}

async function uid(): Promise<string> {
  const { data } = await db().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error(i18n.t('community.signInFirst', 'Sign in to use the community.'));
  return id;
}

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as T;
}

// ---- Posts --------------------------------------------------------------

export async function fetchFeed(opts: { groupId?: string; favorites?: boolean; authorId?: string; before?: string } = {}): Promise<PostRow[]> {
  let q = db().from('post_feed').select('*').order('created_at', { ascending: false }).limit(20);
  if (opts.groupId) q = q.eq('group_id', opts.groupId);
  if (opts.favorites) q = q.eq('favorited_by_me', true);
  if (opts.authorId) q = q.eq('author_id', opts.authorId);
  if (opts.before) q = q.lt('created_at', opts.before);
  return check(await q) as PostRow[];
}

export async function fetchPost(id: string): Promise<PostRow | null> {
  const res = await db().from('post_feed').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as PostRow | null;
}

async function uploadImage(userId: string, uri: string): Promise<string> {
  const bytes = await new File(uri).arrayBuffer();
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const up = await db().storage.from('post-images').upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
  if (up.error) throw new Error(up.error.message);
  return db().storage.from('post-images').getPublicUrl(path).data.publicUrl;
}

export async function createPost(input: { body: string; imageUris: string[]; weightKg?: number; groupId?: string }): Promise<void> {
  const me = await uid();
  const urls: string[] = [];
  for (const u of input.imageUris.slice(0, 4)) urls.push(await uploadImage(me, u));
  check(
    await db()
      .from('posts')
      .insert({ author_id: me, body: input.body.trim(), image_urls: urls, weight_kg: input.weightKg ?? null, group_id: input.groupId ?? null })
  );
}

export async function deletePost(id: string): Promise<void> {
  check(await db().from('posts').delete().eq('id', id));
}

export async function setLike(postId: string, like: boolean): Promise<void> {
  const me = await uid();
  if (like) check(await db().from('post_likes').upsert({ post_id: postId, user_id: me }));
  else check(await db().from('post_likes').delete().eq('post_id', postId).eq('user_id', me));
}

export async function setFavorite(postId: string, fav: boolean): Promise<void> {
  const me = await uid();
  if (fav) check(await db().from('favorites').upsert({ post_id: postId, user_id: me }));
  else check(await db().from('favorites').delete().eq('post_id', postId).eq('user_id', me));
}

// ---- Comments -----------------------------------------------------------

export async function fetchComments(postId: string): Promise<CommentRow[]> {
  return check(await db().from('comment_feed').select('*').eq('post_id', postId).order('created_at', { ascending: true })) as CommentRow[];
}

export async function addComment(postId: string, body: string, parentId?: string): Promise<void> {
  const me = await uid();
  check(await db().from('comments').insert({ post_id: postId, author_id: me, body: body.trim(), parent_id: parentId ?? null }));
}

export async function setCommentLike(commentId: string, like: boolean): Promise<void> {
  const me = await uid();
  if (like) check(await db().from('comment_likes').upsert({ comment_id: commentId, user_id: me }));
  else check(await db().from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', me));
}

// ---- Groups -------------------------------------------------------------

export async function fetchGroups(): Promise<GroupRow[]> {
  return check(await db().from('group_feed').select('*').order('member_count', { ascending: false })) as GroupRow[];
}

export async function fetchGroup(id: string): Promise<GroupRow | null> {
  const res = await db().from('group_feed').select('*').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as GroupRow | null;
}

export async function createGroup(name: string, description: string, emoji: string): Promise<string> {
  const me = await uid();
  const res = await db().from('groups').insert({ name: name.trim(), description: description.trim(), emoji, created_by: me }).select('id').single();
  if (res.error) throw new Error(res.error.message);
  await joinGroup(res.data.id);
  return res.data.id as string;
}

export async function joinGroup(groupId: string): Promise<void> {
  const me = await uid();
  check(await db().from('group_members').upsert({ group_id: groupId, user_id: me }));
}

export async function leaveGroup(groupId: string): Promise<void> {
  const me = await uid();
  check(await db().from('group_members').delete().eq('group_id', groupId).eq('user_id', me));
}

// ---- People & friends ---------------------------------------------------

export async function searchPeople(q: string): Promise<PersonRow[]> {
  const me = await uid();
  return check(
    await db().from('profiles').select('id, display_name, avatar_emoji, bio').ilike('display_name', `%${q.trim()}%`).neq('id', me).limit(30)
  ) as PersonRow[];
}

export async function fetchPerson(id: string): Promise<PersonRow | null> {
  const res = await db().from('profiles').select('id, display_name, avatar_emoji, bio').eq('id', id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as PersonRow | null;
}

export async function fetchFriends(): Promise<FriendRow[]> {
  const me = await uid();
  const rows = check(
    await db()
      .from('friendships')
      .select('requester, addressee, status, req:profiles!friendships_requester_fkey(id, display_name, avatar_emoji, bio), adr:profiles!friendships_addressee_fkey(id, display_name, avatar_emoji, bio)')
      .or(`requester.eq.${me},addressee.eq.${me}`)
  ) as any[];
  return rows.map((r) => {
    const incoming = r.addressee === me;
    const other = (incoming ? r.req : r.adr) as PersonRow;
    return { ...other, status: r.status, incoming };
  });
}

export async function requestFriend(userId: string): Promise<void> {
  const me = await uid();
  check(await db().from('friendships').upsert({ requester: me, addressee: userId, status: 'pending' }));
}

export async function respondFriend(requesterId: string, accept: boolean): Promise<void> {
  const me = await uid();
  if (accept) check(await db().from('friendships').update({ status: 'accepted' }).eq('requester', requesterId).eq('addressee', me));
  else check(await db().from('friendships').delete().eq('requester', requesterId).eq('addressee', me));
}

export async function removeFriend(userId: string): Promise<void> {
  const me = await uid();
  check(await db().from('friendships').delete().or(`and(requester.eq.${me},addressee.eq.${userId}),and(requester.eq.${userId},addressee.eq.${me})`));
}

// ---- Chats --------------------------------------------------------------

export async function fetchChats(): Promise<ChatRow[]> {
  return check(await db().from('chat_list').select('*').order('last_at', { ascending: false, nullsFirst: false })).map((r: any) => ({
    id: r.id,
    other: { id: r.other_id, display_name: r.other_name, avatar_emoji: r.other_emoji, bio: null },
    last_body: r.last_body,
    last_at: r.last_at,
  }));
}

export async function openChat(userId: string): Promise<string> {
  const res = await db().rpc('open_chat', { other: userId });
  if (res.error) throw new Error(res.error.message);
  return res.data as string;
}

export async function fetchMessages(chatId: string): Promise<MessageRow[]> {
  return check(await db().from('messages').select('*').eq('chat_id', chatId).order('created_at', { ascending: true }).limit(200)) as MessageRow[];
}

export async function sendMessage(chatId: string, body: string): Promise<void> {
  const me = await uid();
  check(await db().from('messages').insert({ chat_id: chatId, sender_id: me, body: body.trim() }));
}

export function subscribeMessages(chatId: string, onMessage: (m: MessageRow) => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(`chat:${chatId}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` }, (p) => onMessage(p.new as MessageRow))
    .subscribe();
  return () => {
    supabase?.removeChannel(channel);
  };
}

// ---- Notifications ------------------------------------------------------

export interface NotificationRow {
  kind: 'like' | 'comment' | 'friend';
  actor_name: string;
  actor_emoji: string | null;
  post_id: string | null;
  body: string | null;
  created_at: string;
}

export async function fetchNotifications(): Promise<NotificationRow[]> {
  return check(await db().from('my_notifications').select('*').order('created_at', { ascending: false }).limit(50)) as NotificationRow[];
}

// ---- Backup -------------------------------------------------------------

export async function uploadBackup(data: unknown): Promise<string> {
  const me = await uid();
  const updated_at = new Date().toISOString();
  check(await db().from('backups').upsert({ user_id: me, data, updated_at }));
  return updated_at;
}

export async function downloadBackup(): Promise<{ data: unknown; updated_at: string } | null> {
  const me = await uid();
  const res = await db().from('backups').select('data, updated_at').eq('user_id', me).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data as { data: unknown; updated_at: string } | null;
}

export async function deleteCloudBackup(): Promise<void> {
  const me = await uid();
  check(await db().from('backups').delete().eq('user_id', me));
}

// Permanently deletes the signed-in account and everything it owns.
export async function deleteMyAccount(): Promise<void> {
  await uid();
  const { error } = await db().rpc('delete_my_account');
  if (error) throw new Error(error.message);
  await db().auth.signOut();
}
