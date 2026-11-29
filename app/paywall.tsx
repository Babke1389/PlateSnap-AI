import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { PurchasesPackage } from 'react-native-purchases';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getErrorMessage } from '../src/lib/errors';
import { getCurrentOffering, isPurchasesConfigured, isUserCancelledError, purchasePackage, restorePurchases } from '../src/lib/purchases';
import { FREE_DAILY_AI_TRIES, FREE_DAILY_COACH_QUESTIONS, useStore } from '../src/lib/store';
import { colors } from '../src/theme';
import { Gradient } from '../src/ui/Gradient';
import { PREMIUM_GRADIENT } from '../src/ui/GoPremium';
import { Icon, IconBtn, IconName, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

const purchasesConfigured = isPurchasesConfigured();

export default function Paywall() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { setPro, isPro } = useStore();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loadingOffer, setLoadingOffer] = useState(purchasesConfigured);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    if (!purchasesConfigured) return;
    getCurrentOffering()
      .then((offering) => setPkg(offering?.availablePackages[0] ?? null))
      .catch(() => setPkg(null))
      .finally(() => setLoadingOffer(false));
  }, []);

  const onSubscribe = async () => {
    if (!purchasesConfigured) {
      setPro(true);
      router.back();
      return;
    }
    if (!pkg) return;
    setPurchasing(true);
    try {
      const st = await purchasePackage(pkg);
      setPro(st.isPro);
      router.back();
    } catch (err) {
      if (!isUserCancelledError(err)) Alert.alert(t('paywall.purchaseFailedTitle', 'Purchase failed'), getErrorMessage(err));
    } finally {
      setPurchasing(false);
    }
  };

  const onRestore = async () => {
    if (!purchasesConfigured) {
      Alert.alert(t('settings.restoreUnavailable', 'Purchases are not available in this build.'));
      return;
    }
    setPurchasing(true);
    try {
      const st = await restorePurchases();
      setPro(st.isPro);
      if (st.isPro) router.back();
      else Alert.alert(t('settings.nothingRestore', 'No previous purchase was found for this Google account.'));
    } catch (e) {
      Alert.alert(getErrorMessage(e));
    } finally {
      setPurchasing(false);
    }
  };

  const benefits: { icon: IconName; title: string; text: string }[] = [
    {
      icon: 'camera-iris',
      title: t('paywall.b.scan', 'Unlimited Meal Scan'),
      text: t('paywall.b.scanText', 'Photo, nutrition label and restaurant menu scans without a daily limit (free: {{n}} AI tries a day).', { n: FREE_DAILY_AI_TRIES }),
    },
    {
      icon: 'microphone-outline',
      title: t('paywall.b.describe', 'Unlimited Describe & voice logging'),
      text: t('paywall.b.describeText', 'Say or type what you ate and let AI log it for you, as often as you like.'),
    },
    {
      icon: 'creation',
      title: t('paywall.b.coach', 'Unlimited AI Coach'),
      text: t('paywall.b.coachText', 'Ask as many questions as you want about your food, plan and progress (free: {{n}} a day).', { n: FREE_DAILY_COACH_QUESTIONS }),
    },
    {
      icon: 'heart-outline',
      title: t('paywall.b.support', 'Support PlateSnap AI'),
      text: t('paywall.b.supportText', 'Help us keep improving the app, the food database and the AI.'),
    },
  ];

  const price = pkg?.product.priceString;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <Gradient colors={PREMIUM_GRADIENT} style={[styles.hero, { paddingTop: insets.top + 8 }]}>
          <IconBtn name="close" size={28} color="#FFFFFF" onPress={() => router.back()} style={{ alignSelf: 'flex-end', marginRight: 6 }} />
          <Txt size={64} align="center">
            🏆
          </Txt>
          <Txt size={30} weight="bold" color="#FFFFFF" align="center" style={{ marginTop: 8 }}>
            {t('paywall.title', 'PlateSnap AI Premium')}
          </Txt>
          <Txt size={17} color="#FFFFFF" align="center" lh={23} style={{ marginTop: 8, paddingHorizontal: 28, opacity: 0.95 }}>
            {t('paywall.subtitle2', 'Log faster with AI and get coaching whenever you need it.')}
          </Txt>
        </Gradient>

        {isPro ? (
          <View style={styles.already}>
            <Icon name="check-decagram" size={26} color={colors.green} />
            <Txt size={17} style={{ marginLeft: 10, flex: 1 }}>
              {t('paywall.already', 'You already have Premium. Thank you!')}
            </Txt>
          </View>
        ) : null}

        <View style={{ paddingHorizontal: 20, marginTop: 10 }}>
          {benefits.map((b) => (
            <View key={b.title} style={styles.benefit}>
              <View style={styles.benefitIcon}>
                <Icon name={b.icon} size={24} color="#F78235" />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Txt size={17} weight="medium">
                  {b.title}
                </Txt>
                <Txt size={14} color={colors.textSecondary} lh={20} style={{ marginTop: 2 }}>
                  {b.text}
                </Txt>
              </View>
            </View>
          ))}
        </View>

        {!isPro ? (
          <View style={{ paddingHorizontal: 20, marginTop: 18 }}>
            {price ? (
              <View style={styles.priceCard}>
                <Txt size={16} color={colors.textSecondary}>
                  {pkg?.packageType === 'ANNUAL' ? t('paywall.yearly', 'Yearly') : t('paywall.monthly', 'Monthly')}
                </Txt>
                <Txt size={22} weight="semibold" color="#F78235">
                  {price}
                </Txt>
              </View>
            ) : null}
            <Touch onPress={onSubscribe} disabled={purchasing || (purchasesConfigured && (loadingOffer || !pkg))} style={{ marginTop: 16, opacity: purchasing || (purchasesConfigured && (loadingOffer || !pkg)) ? 0.6 : 1 }}>
              <Gradient colors={PREMIUM_GRADIENT} direction="horizontal" style={styles.cta}>
                <Txt size={19} weight="semibold" color="#FFFFFF">
                  {purchasing ? t('paywall.processing', 'Processing...') : t('premium.go', 'Go Premium')}
                </Txt>
              </Gradient>
            </Touch>
            <Link label={t('settings.restore', 'Restore Purchases')} size={16} weight="regular" style={{ alignSelf: 'center', marginTop: 18 }} onPress={onRestore} />
            <Link label={t('paywall.notNow', 'Not now')} size={16} weight="regular" color={colors.textMuted} style={{ alignSelf: 'center', marginTop: 14 }} onPress={() => router.back()} />
            {purchasesConfigured ? (
              <Txt size={12} color={colors.textFaint} align="center" lh={17} style={{ marginTop: 18 }}>
                {t('paywall.terms', 'The subscription renews automatically until you cancel it in Google Play. Cancel at least 24 hours before the end of the period to avoid the next charge.')}
              </Txt>
            ) : (
              <Txt size={12} color={colors.textFaint} align="center" lh={17} style={{ marginTop: 18 }}>
                {t('paywall.testBuild', "Test build: payments aren't connected yet, so this button unlocks Premium on this phone for free.")}
              </Txt>
            )}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingBottom: 30, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  already: { flexDirection: 'row', alignItems: 'center', margin: 20, padding: 14, borderRadius: 12, backgroundColor: colors.surface },
  benefit: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12 },
  benefitIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(247,130,53,0.15)', alignItems: 'center', justifyContent: 'center' },
  priceCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 2, borderColor: '#F78235', backgroundColor: colors.surface },
  cta: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
