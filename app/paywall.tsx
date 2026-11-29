import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PurchasesPackage } from 'react-native-purchases';
import { Button } from '../src/components/Button';
import { getErrorMessage } from '../src/lib/errors';
import {
  getCurrentOffering,
  isPurchasesConfigured,
  isUserCancelledError,
  purchasePackage,
} from '../src/lib/purchases';
import { useStore } from '../src/lib/store';
import { colors, font, radius, spacing } from '../src/theme';

const FEATURE_KEYS = ['scans', 'favorites', 'export', 'beforeAfter', 'trends', 'measurements'] as const;
const FEATURE_ICON: Record<(typeof FEATURE_KEYS)[number], string> = {
  scans: 'camera',
  favorites: 'star',
  export: 'share-outline',
  beforeAfter: 'images',
  trends: 'stats-chart',
  measurements: 'body',
};

const purchasesConfigured = isPurchasesConfigured();

export default function Paywall() {
  const router = useRouter();
  const { t } = useTranslation();
  const { setPro } = useStore();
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
      await purchasePackage(pkg);
      router.back();
    } catch (err) {
      if (!isUserCancelledError(err)) {
        Alert.alert(t('paywall.purchaseFailedTitle'), getErrorMessage(err));
      }
    } finally {
      setPurchasing(false);
    }
  };

  const priceLabel = pkg?.product.priceString ?? '$6.99/mo';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable style={styles.closeBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.badge}>
          <Ionicons name="sparkles" size={32} color={colors.lime} />
        </View>
        <Text style={styles.title}>Platesnap AI Pro</Text>
        <Text style={styles.subtitle}>{t('paywall.subtitle')}</Text>

        <View style={styles.features}>
          {FEATURE_KEYS.map((key) => (
            <View key={key} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Ionicons name={FEATURE_ICON[key] as any} size={18} color={colors.lime} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureLabel}>{t(`paywall.features.${key}.label`)}</Text>
                <Text style={styles.featureDesc}>{t(`paywall.features.${key}.desc`)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>{pkg?.packageType ?? t('paywall.monthly')}</Text>
          <Text style={styles.price}>{priceLabel}</Text>
        </View>

        <Button
          label={purchasing ? t('paywall.processing') : t('common.continue')}
          onPress={onSubscribe}
          loading={purchasing}
          disabled={purchasesConfigured && (loadingOffer || !pkg)}
          style={{ marginTop: spacing.lg }}
        />
        <Button label={t('paywall.notNow')} variant="ghost" onPress={() => router.back()} />

        {!purchasesConfigured ? (
          <Text style={styles.disclaimer}>{t('paywall.disclaimer')}</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, alignItems: 'center' },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  title: { color: colors.textPrimary, fontSize: font.size.xxl, fontWeight: '800', marginTop: spacing.md },
  subtitle: { color: colors.textSecondary, fontSize: font.size.md, marginTop: spacing.xs },
  features: { width: '100%', marginTop: spacing.xl, gap: spacing.md },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: { color: colors.textPrimary, fontWeight: '700', fontSize: font.size.sm },
  featureDesc: { color: colors.textFaint, fontSize: font.size.xs, marginTop: 2 },
  priceCard: {
    width: '100%',
    marginTop: spacing.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.lime,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: { color: colors.textSecondary, fontWeight: '600' },
  price: { color: colors.lime, fontWeight: '800', fontSize: font.size.lg },
  disclaimer: {
    color: colors.textFaint,
    fontSize: font.size.xs,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 16,
  },
});
