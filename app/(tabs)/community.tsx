import { router, useLocalSearchParams } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { Composer } from '../../src/community/Composer';
import { CommunityFeed } from '../../src/community/CommunityFeed';
import { useAuth } from '../../src/lib/auth';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { EmptyState } from '../../src/ui/EmptyState';
import { MoreMenu } from '../../src/ui/MoreMenu';
import { TopTabs } from '../../src/ui/TopTabs';
import { IconBtn } from '../../src/ui/Touch';
import { CommunityTab } from '../../src/community/types';

export default function CommunityScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const params = useLocalSearchParams<{ tab?: CommunityTab }>();
  const [tab, setTab] = useState<CommunityTab>(params.tab ?? 'home');
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params.tab]);

  const tabs: { key: CommunityTab; label: string }[] = [
    { key: 'home', label: t('community.tab.home', 'Home') },
    { key: 'groups', label: t('community.tab.groups', 'Groups') },
    { key: 'friends', label: t('community.tab.friends', 'Friends') },
    { key: 'chats', label: t('community.tab.chats', 'Chats') },
    { key: 'favorites', label: t('community.tab.favorites', 'Favorites') },
  ];

  const signedOut = !auth.configured || !auth.user;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        left="menu"
        title={t('tabs.community', 'Community')}
        right={
          <>
            <IconBtn name="bell-outline" size={28} onPress={() => router.push('/community/notifications')} disabled={signedOut} />
            <MoreMenu
              color={colors.textPrimary}
              items={[
                { label: t('community.myProfile', 'My Profile'), onPress: () => router.push(signedOut ? '/auth?mode=signin' : '/community/profile') },
                { label: t('community.guidelines', 'Community Guidelines'), onPress: () => router.push('/help?topic=community') },
              ]}
            />
          </>
        }
        below={<TopTabs variant="header" tabs={tabs} value={tab} onChange={setTab} scrollable />}
      />
      {signedOut ? (
        <ScrollView>
          <Composer disabled />
          <EmptyState
            icon="account-group-outline"
            title={t('community.joinTitle', 'Join the PlateSnap community')}
            text={
              auth.configured
                ? t('community.joinText', 'Share your journey, join groups, make friends and chat with people who have the same goals. Create a free account to get started.')
                : t('community.offline', 'The community server is being connected. Posts, groups, friends and chats will appear here in an upcoming update.')
            }
            action={auth.configured ? { label: t('me.signIn', 'Sign In'), onPress: () => router.push('/auth?mode=signin') } : undefined}
          />
        </ScrollView>
      ) : (
        <CommunityFeed tab={tab} />
      )}
    </View>
  );
}
