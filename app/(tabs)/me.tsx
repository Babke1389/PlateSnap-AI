import * as StoreReview from 'expo-store-review';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useAuth } from '../../src/lib/auth';
import { useSelectedDate } from '../../src/lib/selectedDate';
import { useStore } from '../../src/lib/store';
import { colors } from '../../src/theme';
import { AppHeader } from '../../src/ui/AppHeader';
import { FabCluster } from '../../src/ui/Fab';
import { Gradient } from '../../src/ui/Gradient';
import { PREMIUM_GRADIENT } from '../../src/ui/GoPremium';
import { MenuCard } from '../../src/ui/MenuCard';
import { ShortcutsSheet } from '../../src/ui/ShortcutsSheet';
import { Icon, Touch } from '../../src/ui/Touch';
import { Txt } from '../../src/ui/Txt';

const TEAL = '#6EC7CD';
const GOLD = '#E8B53C';

export default function MeTab() {
  const { t } = useTranslation();
  const store = useStore();
  const auth = useAuth();
  const { dateISO } = useSelectedDate();
  const [shortcuts, setShortcuts] = useState(false);

  const rate = async () => {
    try {
      if (await StoreReview.hasAction()) await StoreReview.requestReview();
      else Alert.alert(t('me.thanks', 'Thank you!'), t('me.rateLater', 'Rating is available once the app is installed from the store.'));
    } catch {
      Alert.alert(t('me.thanks', 'Thank you!'), t('me.rateLater', 'Rating is available once the app is installed from the store.'));
    }
  };

  const refer = () =>
    Share.share({
      message: t('dash.inviteMessage', "I track my meals with PlateSnap AI — snap a photo and it counts calories for you. Join me and let's keep each other on track!"),
    }).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader left="menu" title={t('tabs.me', 'Me')} premium />
      <ScrollView contentContainerStyle={{ paddingBottom: 90 }}>
        {!store.isPro ? (
          <Touch onPress={() => router.push('/paywall')} style={styles.bannerWrap}>
            <Gradient colors={['#4FB3E8', '#7CCBEF', '#BFE6F7']} direction="horizontal" style={styles.banner}>
              <View style={{ flex: 1 }}>
                <Txt size={15} weight="semibold" color="#FFFFFF">
                  🍽️ {t('me.premiumBrand', 'PlateSnap AI Premium')}
                </Txt>
                <Txt size={20} weight="semibold" color="#FFFFFF" lh={25} style={{ marginTop: 10 }}>
                  {t('me.premiumTitle', 'Unlock Premium tools\nfor your Success')}
                </Txt>
                <Gradient colors={PREMIUM_GRADIENT} direction="horizontal" style={styles.explore}>
                  <Txt size={16} weight="medium" color="#FFFFFF">
                    {t('me.explore', 'Explore Premium')}
                  </Txt>
                  <Icon name="chevron-right" size={20} color="#FFFFFF" />
                </Gradient>
              </View>
              <Txt size={56}>📱</Txt>
            </Gradient>
          </Touch>
        ) : null}

        {auth.user ? (
          <MenuCard
            items={[
              {
                key: 'account',
                icon: 'account-circle',
                color: TEAL,
                title: auth.profile?.display_name || auth.user.email || t('me.account', 'Account'),
                subtitle: t('me.signedInAs', 'Signed in as {{email}} · Backup & sync', { email: auth.user.email ?? '' }),
                onPress: () => router.push('/account'),
              },
            ]}
          />
        ) : (
          <MenuCard
            items={[
              {
                key: 'create',
                icon: 'account-plus-outline',
                color: TEAL,
                title: t('me.createAccount', 'Create Account'),
                subtitle: t('me.createAccountSub', "Don't lose the progress you've made so far. Create account for backup and online access."),
                onPress: () => router.push('/auth?mode=signup'),
              },
              {
                key: 'signin',
                icon: 'account-check-outline',
                color: TEAL,
                title: t('me.signIn', 'Sign In'),
                subtitle: t('me.signInSub', 'Sign in to another, already existing PlateSnap AI account'),
                onPress: () => router.push('/auth?mode=signin'),
              },
            ]}
          />
        )}

        <MenuCard
          items={[
            { key: 'plan', icon: 'bullseye-arrow', color: colors.accent, title: t('drawer.plan', 'My Weight Goal & Plan'), subtitle: t('me.planSub', 'Weight, calories, macros, and nutrients'), onPress: () => router.push('/plan') },
            { key: 'info', icon: 'face-man-outline', color: TEAL, title: t('me.personalInfo', 'Personal Info'), subtitle: t('me.personalInfoSub', 'Date of birth, activity level, and more'), onPress: () => router.push('/personal-info') },
            { key: 'health', icon: 'heart-pulse', color: colors.red, title: t('me.health', 'My Health'), subtitle: t('me.healthSub', 'Body measurements, health & custom trackers'), onPress: () => router.push('/health') },
            { key: 'photos', icon: 'camera', color: colors.purple, title: t('me.photos', 'Progress Photos'), onPress: () => router.push('/progress-photos') },
          ]}
        />

        <MenuCard
          items={[
            { key: 'foods', icon: 'star', color: GOLD, title: t('drawer.myFoods', 'Manage My Foods'), subtitle: t('me.foodsSub', 'Favorites, custom foods, meals and recipes'), onPress: () => router.push('/my-foods') },
            { key: 'recipes', icon: 'chef-hat', color: GOLD, title: t('dietTools.recipes', 'Premium Recipes & Meals'), onPress: () => router.push('/recipes') },
            { key: 'import', icon: 'link-variant', color: GOLD, title: t('me.recipeImport', 'Recipe Import'), subtitle: t('me.recipeImportSub', 'Import a recipe from any website'), onPress: () => router.push('/recipe-edit?import=1') },
            { key: 'mine', icon: 'book-open-page-variant-outline', color: GOLD, title: t('me.recipeDb', 'Recipe Database'), subtitle: t('me.recipeDbSub', 'Your own recipes'), onPress: () => router.push('/my-foods?tab=recipes') },
            { key: 'shopping', icon: 'cart-outline', color: colors.green, title: t('me.shopping', 'Shopping List'), onPress: () => router.push('/shopping') },
          ]}
        />

        <MenuCard
          items={[
            { key: 'devices', icon: 'watch-variant', color: colors.accent, title: t('me.devices', 'Apps & Devices'), subtitle: t('me.devicesSub', 'Health Connect, steps and heart rate'), onPress: () => router.push('/devices') },
            { key: 'settings', icon: 'cog-outline', color: '#B0B0B5', title: t('me.settings', 'App Settings'), onPress: () => router.push('/app-settings') },
          ]}
        />

        <MenuCard
          items={[
            { key: 'pro', icon: 'stethoscope', color: TEAL, title: t('me.proConnect', 'Professional Connect'), subtitle: t('me.proConnectSub', 'Share your food log report with a dietitian or doctor'), onPress: () => router.push('/day-report?share=1') },
            { key: 'refer', icon: 'gift-outline', color: colors.pink, title: t('me.refer', 'Refer Friends'), onPress: refer },
            { key: 'social', icon: 'share-variant', color: colors.accent, title: t('me.social', 'Social Networks'), subtitle: t('me.socialSub', 'Share your progress'), onPress: () => router.push('/community') },
            { key: 'help', icon: 'help-circle-outline', color: colors.accent, title: t('me.support', 'Support & FAQs'), onPress: () => router.push('/help') },
            { key: 'rate', icon: 'star-face', color: colors.yellow, title: t('me.rate', 'Review or Rate the App'), onPress: rate },
          ]}
        />
      </ScrollView>
      <FabCluster onPlus={() => setShortcuts(true)} />
      <ShortcutsSheet visible={shortcuts} onClose={() => setShortcuts(false)} dateISO={dateISO} />
    </View>
  );
}

const styles = StyleSheet.create({
  bannerWrap: { marginHorizontal: 8, marginTop: 8, borderRadius: 12, overflow: 'hidden' },
  banner: { flexDirection: 'row', alignItems: 'center', padding: 16, minHeight: 130 },
  explore: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderRadius: 18, paddingLeft: 16, paddingRight: 10, height: 36, marginTop: 14 },
});
