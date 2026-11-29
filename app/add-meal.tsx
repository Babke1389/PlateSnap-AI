import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import React, { useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { ErrorCard } from '../src/components/ErrorCard';
import { InlineDatePicker } from '../src/components/InlineDatePicker';
import { Segmented } from '../src/components/Segmented';
import { TextField } from '../src/components/TextField';
import {
  analyzeMealPhoto,
  analyzeMealText,
  isPhotoAiConfigured,
  isTextAiConfigured,
  NoFoodDetectedError,
} from '../src/lib/ai';
import { BarcodeProduct, lookupBarcode, ProductNotFoundError } from '../src/lib/barcode';
import {
  dateValueFromISO,
  formatDayLabel,
  inferMealType,
  isoFromDateValue,
  todayISO,
} from '../src/lib/calories';
import { FREE_DAILY_PHOTO_SCANS } from '../src/lib/constants';
import { getErrorMessage } from '../src/lib/errors';
import { resizeForAnalysis } from '../src/lib/image';
import { NUTRIENT_KEYS, NUTRIENT_META } from '../src/lib/nutrients';
import { useStore } from '../src/lib/store';
import { MealType, MicronutrientValues } from '../src/lib/types';
import { MealAnalysis } from '../src/lib/types-ai';
import { colors, font, radius, spacing } from '../src/theme';

function MicrosSummary({ micros }: { micros: MicronutrientValues }) {
  const entries = NUTRIENT_KEYS.filter((k) => micros[k] != null);
  if (entries.length === 0) return null;
  return (
    <View style={styles.microsWrap}>
      <Text style={styles.microsTitle}>Nutrition details</Text>
      <View style={styles.microsGrid}>
        {entries.map((k) => (
          <View key={k} style={styles.microChip}>
            <Text style={styles.microChipLabel}>{NUTRIENT_META[k].label}</Text>
            <Text style={styles.microChipValue}>
              {micros[k]}{NUTRIENT_META[k].unit}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const MEAL_TYPE_OPTIONS: { label: string; value: MealType }[] = [
  { label: 'Breakfast', value: 'breakfast' },
  { label: 'Lunch', value: 'lunch' },
  { label: 'Dinner', value: 'dinner' },
  { label: 'Snack', value: 'snack' },
];

const textAiConfigured = isTextAiConfigured();
const photoAiConfigured = isPhotoAiConfigured();

type Mode = 'text' | 'photo' | 'manual' | 'barcode';

export default function AddMeal() {
  const router = useRouter();
  const { date: dateParam } = useLocalSearchParams<{ date?: string }>();
  const targetDate = typeof dateParam === 'string' ? dateParam : undefined;
  const [logDateISO, setLogDateISO] = useState(() => targetDate ?? todayISO());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const { isPro, addMeal, favorites, photoScansToday, recordPhotoScan, addFavorite, logFavorite } =
    useStore();
  const [mode, setMode] = useState<Mode>('text');
  const [mealType, setMealType] = useState<MealType>(() => inferMealType());

  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MealAnalysis | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [saveAsFavorite, setSaveAsFavorite] = useState(false);

  const [manualDesc, setManualDesc] = useState('');
  const [manualCals, setManualCals] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');

  const [permission, requestPermission] = useCameraPermissions();
  const [barcodeProduct, setBarcodeProduct] = useState<BarcodeProduct | null>(null);
  const [barcodeGrams, setBarcodeGrams] = useState('100');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  const scannedRef = useRef(false);

  const photoScansUsedToday = photoScansToday();
  const canUsePhotoFree = photoScansUsedToday < FREE_DAILY_PHOTO_SCANS;
  const canUsePhoto = isPro || canUsePhotoFree;

  const reset = () => {
    setDescription('');
    setResult(null);
    setPhotoUri(null);
    setErrorText(null);
    setSaveAsFavorite(false);
    setBarcodeProduct(null);
    setBarcodeGrams('100');
    setBarcodeError(null);
    scannedRef.current = false;
  };

  const onBarcodeScanned = async ({ data }: { data: string }) => {
    if (scannedRef.current) return;
    scannedRef.current = true;
    setBarcodeLoading(true);
    setBarcodeError(null);
    try {
      const product = await lookupBarcode(data);
      setBarcodeProduct(product);
    } catch (err) {
      setBarcodeError(
        err instanceof ProductNotFoundError
          ? "Couldn't find this product in the database — try Manual entry instead."
          : getErrorMessage(err, 'Something went wrong looking up this barcode.')
      );
    } finally {
      setBarcodeLoading(false);
    }
  };

  const rescanBarcode = () => {
    setBarcodeProduct(null);
    setBarcodeError(null);
    setBarcodeGrams('100');
    scannedRef.current = false;
  };

  const barcodeGramsNum = Number(barcodeGrams) || 0;
  const barcodeScale = barcodeGramsNum / 100;
  const barcodeScaled = barcodeProduct
    ? {
        calories: Math.round(barcodeProduct.per100g.calories * barcodeScale),
        proteinG: Math.round(barcodeProduct.per100g.proteinG * barcodeScale),
        carbsG: Math.round(barcodeProduct.per100g.carbsG * barcodeScale),
        fatG: Math.round(barcodeProduct.per100g.fatG * barcodeScale),
      }
    : null;

  const onLogBarcode = () => {
    if (!barcodeProduct || !barcodeScaled || barcodeGramsNum <= 0) return;
    const finalDescription = `${barcodeProduct.name}${
      barcodeProduct.brand ? ` (${barcodeProduct.brand})` : ''
    } — ${barcodeGramsNum}g`;
    addMeal({
      source: 'barcode',
      description: finalDescription,
      calories: barcodeScaled.calories,
      proteinG: barcodeScaled.proteinG,
      carbsG: barcodeScaled.carbsG,
      fatG: barcodeScaled.fatG,
      items: [barcodeProduct.name],
      micros: {},
      dateISO: logDateISO,
      mealType,
    });
    if (isPro && saveAsFavorite) {
      addFavorite({
        description: finalDescription,
        calories: barcodeScaled.calories,
        proteinG: barcodeScaled.proteinG,
        carbsG: barcodeScaled.carbsG,
        fatG: barcodeScaled.fatG,
      });
    }
    router.back();
  };

  const onAnalyzeText = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setErrorText(null);
    setResult(null);
    try {
      const analysis = await analyzeMealText(description.trim());
      setResult(analysis);
    } catch (err) {
      setErrorText(getErrorMessage(err, 'Something went wrong analyzing this.'));
    } finally {
      setLoading(false);
    }
  };

  const pickPhoto = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;

    const picked = fromCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true })
      : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true });

    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    setResult(null);
    setErrorText(null);
    setLoading(true);
    try {
      // Downscale before analysis — the picker hands over full sensor
      // resolution otherwise, which is far more than the model uses and
      // makes both the client-side encoding and the upload slower. Only
      // worth doing when there's an actual AI call to feed.
      let uri = asset.uri;
      let base64: string | undefined;
      if (photoAiConfigured) {
        const resized = await resizeForAnalysis(asset.uri, asset.width, asset.height);
        uri = resized.uri;
        base64 = resized.base64;
      }
      setPhotoUri(uri);

      const analysis = await analyzeMealPhoto({ uri, base64, mimeType: 'image/jpeg' });
      setResult(analysis);
      recordPhotoScan();
    } catch (err) {
      if (err instanceof NoFoodDetectedError) {
        setErrorText("Didn't spot any food in this photo — try a clearer shot of your plate.");
        recordPhotoScan();
      } else {
        setErrorText(getErrorMessage(err, 'Something went wrong analyzing this photo.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const onLog = () => {
    if (!result) return;
    const finalDescription = mode === 'photo' ? result.items.join(', ') : description.trim();
    addMeal({
      source: mode as 'text' | 'photo',
      description: finalDescription,
      photoUri: photoUri ?? undefined,
      calories: result.calories,
      proteinG: result.proteinG,
      carbsG: result.carbsG,
      fatG: result.fatG,
      items: result.items,
      micros: result.micros,
      dateISO: logDateISO,
      mealType,
    });
    if (isPro && saveAsFavorite) {
      addFavorite({
        description: finalDescription,
        calories: result.calories,
        proteinG: result.proteinG,
        carbsG: result.carbsG,
        fatG: result.fatG,
      });
    }
    router.back();
  };

  const canLogManual = manualDesc.trim().length > 0 && Number(manualCals) > 0;

  const onLogManual = () => {
    if (!canLogManual) return;
    const favorite = {
      description: manualDesc.trim(),
      calories: Math.round(Number(manualCals)) || 0,
      proteinG: Math.round(Number(manualProtein)) || 0,
      carbsG: Math.round(Number(manualCarbs)) || 0,
      fatG: Math.round(Number(manualFat)) || 0,
    };
    addMeal({ source: 'manual', ...favorite, dateISO: logDateISO, mealType });
    if (isPro && saveAsFavorite) {
      addFavorite(favorite);
    }
    router.back();
  };

  const onLogFavorite = (favId: string) => {
    const fav = favorites.find((f) => f.id === favId);
    if (!fav) return;
    logFavorite(fav, logDateISO, mealType);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Add a meal</Text>
          <Pressable
            style={styles.dateToggle}
            onPress={() => setShowDatePicker((v) => !v)}
            hitSlop={6}
          >
            <Ionicons name="calendar-outline" size={13} color={colors.textFaint} />
            <Text style={styles.headerSubtitle}>
              Logging to {logDateISO === todayISO() ? 'Today' : formatDayLabel(logDateISO)}
            </Text>
            <Ionicons
              name={showDatePicker ? 'chevron-up' : 'chevron-down'}
              size={13}
              color={colors.textFaint}
            />
          </Pressable>
        </View>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {showDatePicker ? (
            <InlineDatePicker
              value={dateValueFromISO(logDateISO)}
              onChange={(v) => setLogDateISO(isoFromDateValue(v))}
            />
          ) : null}

          <Segmented
            options={[
              { label: 'Describe', value: 'text' },
              { label: 'Manual', value: 'manual' },
              { label: canUsePhoto ? 'Photo' : 'Photo (Pro)', value: 'photo' },
              { label: 'Barcode', value: 'barcode' },
            ]}
            value={mode}
            onChange={(m) => {
              setMode(m);
              reset();
            }}
          />

          <View style={{ marginTop: spacing.md }}>
            <Text style={styles.label}>When</Text>
            <Segmented options={MEAL_TYPE_OPTIONS} value={mealType} onChange={setMealType} accent={colors.blue} />
          </View>

          <View style={{ marginTop: spacing.lg }}>
            {mode === 'text' ? (
              <>
                <TextField
                  label="What did you eat?"
                  placeholder="e.g. Grilled chicken breast, rice and steamed broccoli"
                  multiline
                  numberOfLines={4}
                  style={{ minHeight: 90, textAlignVertical: 'top' }}
                  value={description}
                  onChangeText={(t) => {
                    setDescription(t);
                    setResult(null);
                  }}
                />
                <Text style={styles.hint}>
                  {textAiConfigured
                    ? 'Analyzed by AI for a real estimate — still approximate, not gram-exact.'
                    : 'Matches common foods from a lookup table for a rough estimate — not a real nutrition database. For exact numbers, use "Manual" instead.'}
                </Text>
                <Button
                  label={loading ? 'Analyzing...' : 'Analyze'}
                  onPress={onAnalyzeText}
                  disabled={!description.trim()}
                  loading={loading}
                  style={{ marginTop: spacing.sm }}
                />
              </>
            ) : mode === 'manual' ? (
              <>
                {isPro && favorites.length > 0 ? (
                  <View style={{ marginBottom: spacing.md }}>
                    <Text style={styles.favoritesLabel}>Favorites — tap to log instantly</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                        {favorites.map((fav) => (
                          <Pressable
                            key={fav.id}
                            style={styles.favoriteChip}
                            onPress={() => onLogFavorite(fav.id)}
                          >
                            <Text style={styles.favoriteChipTitle} numberOfLines={1}>
                              {fav.description}
                            </Text>
                            <Text style={styles.favoriteChipCals}>{fav.calories} kcal</Text>
                          </Pressable>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                ) : !isPro ? (
                  <Card style={styles.infoCard}>
                    <Ionicons name="star" size={16} color={colors.lime} />
                    <Text style={styles.infoText}>
                      Pro unlocks saving meals as favorites for instant one-tap re-logging.
                    </Text>
                  </Card>
                ) : null}
                <TextField
                  label="What did you eat?"
                  placeholder="e.g. Protein pudding"
                  value={manualDesc}
                  onChangeText={setManualDesc}
                />
                <TextField
                  label="Calories"
                  placeholder="e.g. 160"
                  keyboardType="number-pad"
                  suffix="kcal"
                  value={manualCals}
                  onChangeText={setManualCals}
                />
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Protein"
                      placeholder="20"
                      keyboardType="number-pad"
                      suffix="g"
                      value={manualProtein}
                      onChangeText={setManualProtein}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Carbs"
                      placeholder="0"
                      keyboardType="number-pad"
                      suffix="g"
                      value={manualCarbs}
                      onChangeText={setManualCarbs}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Fat"
                      placeholder="0"
                      keyboardType="number-pad"
                      suffix="g"
                      value={manualFat}
                      onChangeText={setManualFat}
                    />
                  </View>
                </View>
                {isPro ? (
                  <Pressable
                    style={styles.favoriteToggle}
                    onPress={() => setSaveAsFavorite((v) => !v)}
                  >
                    <Ionicons
                      name={saveAsFavorite ? 'star' : 'star-outline'}
                      size={18}
                      color={saveAsFavorite ? colors.lime : colors.textFaint}
                    />
                    <Text style={styles.favoriteToggleText}>Save as favorite for next time</Text>
                  </Pressable>
                ) : null}
                <Button label="Log this meal" onPress={onLogManual} disabled={!canLogManual} />
              </>
            ) : mode === 'barcode' ? (
              !permission ? null : !permission.granted ? (
                <Card style={styles.lockedCard}>
                  <Ionicons name="barcode" size={28} color={colors.orange} />
                  <Text style={styles.lockedTitle}>Camera access needed</Text>
                  <Text style={styles.lockedSub}>
                    Allow camera access to scan a product's barcode.
                  </Text>
                  <Button label="Grant camera access" onPress={requestPermission} />
                </Card>
              ) : barcodeError ? (
                <ErrorCard message={barcodeError} />
              ) : barcodeProduct && barcodeScaled ? (
                <Card style={styles.resultCard}>
                  <Text style={styles.resultTitle}>{barcodeProduct.name}</Text>
                  {barcodeProduct.brand ? (
                    <Text style={styles.resultDisclaimer}>{barcodeProduct.brand}</Text>
                  ) : null}
                  <View style={{ width: '100%', marginTop: spacing.md }}>
                    <TextField
                      label="Amount eaten"
                      keyboardType="number-pad"
                      suffix="g"
                      value={barcodeGrams}
                      onChangeText={setBarcodeGrams}
                    />
                  </View>
                  <Text style={styles.resultCals}>{barcodeScaled.calories} kcal</Text>
                  <Text style={styles.resultMacros}>
                    Protein {barcodeScaled.proteinG}g · Carbs {barcodeScaled.carbsG}g · Fat{' '}
                    {barcodeScaled.fatG}g
                  </Text>
                  <Text style={styles.resultDisclaimer}>
                    Per 100g: {barcodeProduct.per100g.calories} kcal · P {barcodeProduct.per100g.proteinG}g
                    · C {barcodeProduct.per100g.carbsG}g · F {barcodeProduct.per100g.fatG}g — from Open
                    Food Facts.
                  </Text>
                  {isPro ? (
                    <Pressable style={styles.favoriteToggle} onPress={() => setSaveAsFavorite((v) => !v)}>
                      <Ionicons
                        name={saveAsFavorite ? 'star' : 'star-outline'}
                        size={18}
                        color={saveAsFavorite ? colors.lime : colors.textFaint}
                      />
                      <Text style={styles.favoriteToggleText}>Save as favorite for next time</Text>
                    </Pressable>
                  ) : null}
                  <Button
                    label="Log this meal"
                    onPress={onLogBarcode}
                    disabled={barcodeGramsNum <= 0}
                    style={{ marginTop: spacing.md }}
                  />
                  <Button label="Scan a different product" variant="ghost" onPress={rescanBarcode} />
                </Card>
              ) : (
                <>
                  <View style={styles.scannerWrap}>
                    <CameraView
                      style={StyleSheet.absoluteFill}
                      facing="back"
                      barcodeScannerSettings={{
                        barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'],
                      }}
                      onBarcodeScanned={barcodeLoading ? undefined : onBarcodeScanned}
                    />
                    <View style={styles.scannerFrame} pointerEvents="none" />
                  </View>
                  <Text style={styles.hint}>
                    {barcodeLoading
                      ? 'Looking up product...'
                      : "Point your camera at a product's barcode."}
                  </Text>
                </>
              )
            ) : !canUsePhoto ? (
              <Card style={styles.lockedCard}>
                <Ionicons name="lock-closed" size={28} color={colors.orange} />
                <Text style={styles.lockedTitle}>You've used today's free photo scan</Text>
                <Text style={styles.lockedSub}>
                  Free plan includes {FREE_DAILY_PHOTO_SCANS} photo scan per day. Upgrade to Pro
                  for unlimited scans, or come back tomorrow.
                </Text>
                <Button label="Upgrade to Pro" onPress={() => router.push('/paywall')} />
              </Card>
            ) : (
              <>
                {photoAiConfigured ? (
                  <Card style={styles.infoCard}>
                    <Ionicons name="sparkles" size={18} color={colors.lime} />
                    <Text style={styles.infoText}>
                      AI photo scanning is on — it'll check whether there's food in the photo and
                      estimate calories and macros from what it sees.
                    </Text>
                  </Card>
                ) : (
                  <Card style={styles.warnCard}>
                    <Ionicons name="warning" size={18} color={colors.orange} />
                    <Text style={styles.warnText}>
                      Demo mode: photo scanning isn't connected to a real vision AI yet, so it can't
                      actually see what's in your photo (or notice when there's no food at all) —
                      the number below is a placeholder guess. Use "Describe" or "Manual" for
                      anything you need to be accurate.
                    </Text>
                  </Card>
                )}
                {!isPro ? (
                  <Text style={styles.freeScanNote}>
                    This is your free photo scan for today ({photoScansUsedToday}/
                    {FREE_DAILY_PHOTO_SCANS} used) — more scans need Pro.
                  </Text>
                ) : null}
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.preview} />
                ) : (
                  <View style={styles.photoButtons}>
                    <Pressable style={styles.photoBtn} onPress={() => pickPhoto(true)}>
                      <Ionicons name="camera" size={26} color={colors.textPrimary} />
                      <Text style={styles.photoBtnLabel}>Take photo</Text>
                    </Pressable>
                    <Pressable style={styles.photoBtn} onPress={() => pickPhoto(false)}>
                      <Ionicons name="images" size={26} color={colors.textPrimary} />
                      <Text style={styles.photoBtnLabel}>Choose photo</Text>
                    </Pressable>
                  </View>
                )}
                {loading ? <Text style={styles.analyzing}>Scanning your plate...</Text> : null}
              </>
            )}
          </View>

          {errorText ? <ErrorCard message={errorText} /> : null}

          {result ? (
            <Card style={styles.resultCard}>
              <Text style={styles.resultTitle}>
                {result.confidence === 'ai'
                  ? 'AI estimate'
                  : result.confidence === 'matched'
                  ? 'Estimate'
                  : 'Rough guess'}
              </Text>
              <Text style={styles.resultCals}>{result.calories} kcal</Text>
              <Text style={styles.resultMacros}>
                Protein {result.proteinG}g · Carbs {result.carbsG}g · Fat {result.fatG}g
              </Text>
              {result.confidence === 'ai' ? (
                <Text style={styles.resultDisclaimer}>
                  Detected: {result.items.join(', ')} — AI estimate, may not be exact.
                </Text>
              ) : result.confidence === 'matched' ? (
                <Text style={styles.resultDisclaimer}>
                  Matched: {result.items.join(', ')} — still approximate, not gram-exact.
                </Text>
              ) : (
                <Text style={[styles.resultDisclaimer, { color: colors.orange }]}>
                  Didn't recognize specific foods, so this is a generic placeholder guess, not a
                  real estimate.
                </Text>
              )}
              <MicrosSummary micros={result.micros} />
              {isPro ? (
                <Pressable
                  style={styles.favoriteToggle}
                  onPress={() => setSaveAsFavorite((v) => !v)}
                >
                  <Ionicons
                    name={saveAsFavorite ? 'star' : 'star-outline'}
                    size={18}
                    color={saveAsFavorite ? colors.lime : colors.textFaint}
                  />
                  <Text style={styles.favoriteToggleText}>Save as favorite for next time</Text>
                </Pressable>
              ) : null}
              <Button label="Log this meal" onPress={onLog} style={{ marginTop: spacing.md }} />
            </Card>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: { color: colors.textPrimary, fontSize: font.size.lg, fontWeight: '800' },
  dateToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, alignSelf: 'flex-start' },
  headerSubtitle: { color: colors.textFaint, fontSize: font.size.xs },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: spacing.lg },
  label: {
    color: colors.textSecondary,
    fontSize: font.size.sm,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  hint: {
    color: colors.textFaint,
    fontSize: font.size.xs,
    marginTop: -spacing.sm,
    marginBottom: spacing.md,
    lineHeight: 16,
  },
  lockedCard: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  lockedTitle: { color: colors.textPrimary, fontWeight: '800', fontSize: font.size.md, textAlign: 'center' },
  lockedSub: {
    color: colors.textFaint,
    fontSize: font.size.sm,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  warnCard: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderColor: colors.orange,
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  warnText: { color: colors.textSecondary, fontSize: font.size.xs, flex: 1, lineHeight: 16 },
  infoCard: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderColor: colors.lime,
    marginBottom: spacing.md,
    alignItems: 'flex-start',
  },
  infoText: { color: colors.textSecondary, fontSize: font.size.xs, flex: 1, lineHeight: 16 },
  favoritesLabel: {
    color: colors.textSecondary,
    fontSize: font.size.xs,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  favoriteChip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minWidth: 120,
    maxWidth: 180,
  },
  favoriteChipTitle: { color: colors.textPrimary, fontWeight: '600', fontSize: font.size.xs },
  favoriteChipCals: { color: colors.lime, fontWeight: '700', fontSize: font.size.xs, marginTop: 2 },
  favoriteToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
  },
  favoriteToggleText: { color: colors.textSecondary, fontSize: font.size.xs, fontWeight: '600' },
  freeScanNote: {
    color: colors.textFaint,
    fontSize: font.size.xs,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  scannerWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerFrame: {
    width: '70%',
    height: '40%',
    borderWidth: 2,
    borderColor: colors.lime,
    borderRadius: radius.md,
  },
  photoButtons: { flexDirection: 'row', gap: spacing.md },
  photoBtn: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  photoBtnLabel: { color: colors.textSecondary, fontWeight: '600', fontSize: font.size.sm },
  preview: { width: '100%', aspectRatio: 1, borderRadius: radius.lg },
  analyzing: { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.md },
  resultCard: { marginTop: spacing.lg, alignItems: 'center' },
  microsWrap: { width: '100%', marginTop: spacing.md },
  microsTitle: {
    color: colors.textSecondary,
    fontSize: font.size.xs,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  microsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  microChip: {
    backgroundColor: colors.cardAlt,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  microChipLabel: { color: colors.textFaint, fontSize: 10 },
  microChipValue: { color: colors.textPrimary, fontSize: font.size.xs, fontWeight: '700' },
  resultTitle: { color: colors.textSecondary, fontSize: font.size.sm, fontWeight: '600' },
  resultCals: { color: colors.lime, fontSize: 40, fontWeight: '800', marginTop: spacing.xs },
  resultMacros: { color: colors.textSecondary, fontSize: font.size.sm, marginTop: spacing.xs },
  resultDisclaimer: {
    color: colors.textFaint,
    fontSize: font.size.xs,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
});
