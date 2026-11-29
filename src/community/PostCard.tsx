import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, ScrollView, Share, StyleSheet, View } from 'react-native';
import { fmtNum, timeAgo } from '../lib/format';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { Icon, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { PostRow, setFavorite, setLike } from './api';

export function Avatar({ emoji, size = 42 }: { emoji: string | null; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#2C2C2E', alignItems: 'center', justifyContent: 'center' }}>
      {emoji ? <Txt size={size * 0.55}>{emoji}</Txt> : <Icon name="account" size={size * 0.62} color="#8E8E93" />}
    </View>
  );
}

export function PostCard({ post, onChanged, full }: { post: PostRow; onChanged?: (p: PostRow) => void; full?: boolean }) {
  const { t } = useTranslation();
  const { profile } = useStore();
  const [p, setP] = useState(post);
  const units = profile?.units ?? 'metric';

  const toggleLike = async () => {
    const next = { ...p, liked_by_me: !p.liked_by_me, like_count: p.like_count + (p.liked_by_me ? -1 : 1) };
    setP(next);
    onChanged?.(next);
    try {
      await setLike(p.id, next.liked_by_me);
    } catch {
      setP(p);
    }
  };

  const toggleFav = async () => {
    const next = { ...p, favorited_by_me: !p.favorited_by_me };
    setP(next);
    onChanged?.(next);
    try {
      await setFavorite(p.id, next.favorited_by_me);
    } catch {
      setP(p);
    }
  };

  const weight = p.weight_kg != null ? (units === 'imperial' ? `${fmtNum(p.weight_kg * 2.20462, 1)} lb` : `${fmtNum(p.weight_kg, 1)} kg`) : null;

  return (
    <View style={styles.card}>
      <Touch onPress={() => router.push(`/community/profile?id=${p.author_id}`)} style={styles.head}>
        <Avatar emoji={p.avatar_emoji} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Txt size={16} weight="semibold">
            {p.display_name || t('community.member', 'Member')}
          </Txt>
          <Txt size={13} color={colors.textMuted}>
            {timeAgo(p.created_at)}
          </Txt>
        </View>
        <Touch onPress={toggleFav} hitSlop={10}>
          <Icon name={p.favorited_by_me ? 'star' : 'star-outline'} size={24} color={p.favorited_by_me ? colors.yellow : colors.textMuted} />
        </Touch>
      </Touch>
      <Touch feedback="none" onPress={full ? undefined : () => router.push(`/community/post/${p.id}`)}>
        {p.body ? (
          <Txt size={16} lh={22} style={{ paddingHorizontal: 14, paddingBottom: 10 }} numberOfLines={full ? undefined : 6}>
            {p.body}
          </Txt>
        ) : null}
        {p.image_urls.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {p.image_urls.map((u, i) => (
              <View key={u} style={{ marginLeft: i === 0 ? 0 : 6 }}>
                <Image source={{ uri: u }} style={[styles.image, p.image_urls.length === 1 && styles.imageSingle]} />
                {weight && i === 0 ? (
                  <View style={styles.badge}>
                    <Txt size={17} weight="semibold" color="#1A1300">
                      {weight}
                    </Txt>
                  </View>
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : weight ? (
          <View style={[styles.badge, { position: 'relative', alignSelf: 'flex-start', marginLeft: 14, marginBottom: 6 }]}>
            <Txt size={17} weight="semibold" color="#1A1300">
              {weight}
            </Txt>
          </View>
        ) : null}
      </Touch>
      <View style={styles.actions}>
        <Touch onPress={toggleLike} style={styles.action}>
          <Icon name={p.liked_by_me ? 'thumb-up' : 'thumb-up-outline'} size={24} color={p.liked_by_me ? colors.accent : colors.textPrimary} />
          <Txt size={16} style={{ marginLeft: 8 }}>
            {p.like_count}
          </Txt>
        </Touch>
        <Touch onPress={() => router.push(`/community/post/${p.id}`)} style={styles.action}>
          <Icon name="comment-outline" size={24} color={colors.textPrimary} />
          <Txt size={16} style={{ marginLeft: 8 }}>
            {p.comment_count}
          </Txt>
        </Touch>
        <Touch
          onPress={() => Share.share({ message: `${p.display_name}: ${p.body}`.slice(0, 500) }).catch(() => {})}
          style={styles.action}
        >
          <Icon name="share-variant-outline" size={24} color={colors.textPrimary} />
        </Touch>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderBottomWidth: 1, borderBottomColor: '#3A3A3C', paddingBottom: 4 },
  head: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  image: { width: 250, height: 280, backgroundColor: '#1C1C1E' },
  imageSingle: { width: 360, height: 360 },
  badge: { position: 'absolute', right: 8, bottom: 10, backgroundColor: '#F5C242', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  actions: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10 },
  action: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 6 },
});
