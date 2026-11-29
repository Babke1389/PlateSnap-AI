import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RecognizedList } from '../src/food/RecognizedList';
import { inferMealType } from '../src/lib/calories';
import { getErrorMessage } from '../src/lib/errors';
import { mealFromFood, rememberFood, setPendingLabel } from '../src/lib/foodLog';
import { resizeForAnalysis } from '../src/lib/image';
import { lookupBarcodeFood } from '../src/lib/off';
import { analyzeMenuPhotos, analyzeMenuText, fetchPageText, LabelData, MenuResult, readLabel, recognizePhoto, Recognition } from '../src/lib/recognize';
import { useSelectedDate } from '../src/lib/selectedDate';
import { caloriesLeft } from '../src/lib/selectors';
import { useStore } from '../src/lib/store';
import { MealType } from '../src/lib/types';
import { LabelTable, MenuResults } from '../src/scan/Results';
import { Brackets, ModeSwitch, PANEL, RoundBtn, ScanMode, Shutter, SubSwitch, TopCircle, TriesRow } from '../src/scan/ScanControls';
import { colors } from '../src/theme';
import { ErrorNote } from '../src/ui/ErrorNote';
import { PillButton } from '../src/ui/PillButton';
import { Sheet } from '../src/ui/Sheet';
import { Icon, IconBtn, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

type Shot = { uri: string; base64: string };

export default function ScanScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: ScanMode; date?: string; mealType?: MealType }>();
  const store = useStore();
  const { dateISO: selectedDate } = useSelectedDate();
  const dateISO = params.date ?? selectedDate;
  const mealType: MealType = params.mealType ?? inferMealType();
  const [perm, requestPerm] = useCameraPermissions();
  const cam = useRef<CameraView>(null);

  const [mode, setMode] = useState<ScanMode>(params.mode ?? 'meal');
  const [torch, setTorch] = useState(false);
  const [mealSub, setMealSub] = useState<'photo' | 'hint'>('photo');
  const [hint, setHint] = useState('');
  const [menuSub, setMenuSub] = useState<'photo' | 'web'>('photo');
  const [menuShots, setMenuShots] = useState<Shot[]>([]);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mealResult, setMealResult] = useState<{ rec: Recognition; uri: string } | null>(null);
  const [label, setLabel] = useState<LabelData | null>(null);
  const [menuResult, setMenuResult] = useState<MenuResult | null>(null);
  const [typing, setTyping] = useState(false);
  const [code, setCode] = useState('');
  const scanLock = useRef(false);

  const switchMode = (m: ScanMode) => {
    setMode(m);
    setError(null);
  };

  const needTry = () => {
    if (store.aiTriesLeft('scan') > 0) return true;
    router.push('/paywall');
    return false;
  };

  const shoot = async (): Promise<Shot | null> => {
    const pic = await cam.current?.takePictureAsync({ quality: 0.85, shutterSound: false });
    if (!pic) return null;
    const small = await resizeForAnalysis(pic.uri, pic.width, pic.height);
    return small.base64 ? { uri: small.uri, base64: small.base64 } : null;
  };

  const pick = async (): Promise<Shot | null> => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (res.canceled || !res.assets?.[0]) return null;
    const a = res.assets[0];
    const small = await resizeForAnalysis(a.uri, a.width, a.height);
    return small.base64 ? { uri: small.uri, base64: small.base64 } : null;
  };

  const runMeal = async (source: 'camera' | 'gallery') => {
    if (!needTry()) return;
    setBusy(true);
    setError(null);
    try {
      const shot = source === 'camera' ? await shoot() : await pick();
      if (!shot) return;
      const rec = await recognizePhoto(shot.base64, 'image/jpeg', mealSub === 'hint' ? hint.trim() || undefined : undefined);
      store.recordAiUse('scan');
      setMealResult({ rec, uri: shot.uri });
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const runLabel = async (source: 'camera' | 'gallery') => {
    if (!needTry()) return;
    setBusy(true);
    setError(null);
    try {
      const shot = source === 'camera' ? await shoot() : await pick();
      if (!shot) return;
      const l = await readLabel(shot.base64, 'image/jpeg');
      store.recordAiUse('scan');
      setLabel(l);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const addMenuShot = async (source: 'camera' | 'gallery') => {
    setError(null);
    try {
      const shot = source === 'camera' ? await shoot() : await pick();
      if (shot) setMenuShots((s) => [...s, shot].slice(-4));
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const goal = () => {
    const dir = store.targets?.goalDirection ?? 'maintain';
    return dir === 'lose' ? 'lose weight' : dir === 'gain' ? 'gain weight / build muscle' : 'maintain weight';
  };

  const runMenu = async () => {
    if (!needTry()) return;
    setBusy(true);
    setError(null);
    try {
      const left = caloriesLeft(store, dateISO);
      const r =
        menuSub === 'web'
          ? await analyzeMenuText(await fetchPageText(url.trim()), left, goal())
          : await analyzeMenuPhotos(menuShots.map((s) => ({ base64: s.base64, mime: 'image/jpeg' })), left, goal());
      store.recordAiUse('scan');
      setMenuResult(r);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const lookup = async (barcode: string) => {
    if (scanLock.current) return;
    scanLock.current = true;
    setBusy(true);
    setError(null);
    try {
      const food = await lookupBarcodeFood(barcode);
      rememberFood(food);
      router.replace(`/food/${encodeURIComponent(food.id)}?date=${dateISO}&mealType=${mealType}&source=barcode`);
    } catch (e) {
      setError(getErrorMessage(e));
      setTimeout(() => {
        scanLock.current = false;
      }, 2500);
    } finally {
      setBusy(false);
    }
  };

  const createFromLabel = () => {
    if (!label) return;
    const food = store.addCustomFood({
      name: label.name || t('scan.labelFood', 'Scanned food'),
      brand: label.brand || undefined,
      emoji: '🏷️',
      serving: { label: label.servingLabel, grams: label.servingGrams },
      servings: label.servingGrams ? [{ label: label.servingLabel, grams: label.servingGrams }, { label: '100 g', grams: 100 }] : undefined,
      calories: label.calories,
      proteinG: label.proteinG,
      carbsG: label.carbsG,
      fatG: label.fatG,
      micros: {
        saturatedFatG: label.saturatedFatG,
        transFatG: label.transFatG,
        cholesterolMg: label.cholesterolMg,
        sodiumMg: label.sodiumMg,
        fiberG: label.fiberG,
        sugarG: label.sugarG,
        vitaminDMcg: label.vitaminDMcg,
        calciumMg: label.calciumMg,
        ironMg: label.ironMg,
        potassiumMg: label.potassiumMg,
      },
    });
    store.addMeal(mealFromFood(food, food.serving, 1, mealType, dateISO, 'label'));
    router.back();
  };

  // ---- Results overlays ---------------------------------------------------
  if (mealResult || menuResult) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[styles.resultHead, { paddingTop: insets.top + 6 }]}>
          <IconBtn
            name="arrow-left"
            onPress={() => {
              setMealResult(null);
              setMenuResult(null);
              setMenuShots([]);
            }}
          />
          <Txt size={20} weight="medium" style={{ flex: 1, marginLeft: 6 }}>
            {mealResult ? t('scan.mealTitle', 'Meal Scan') : t('scan.menuTitle', 'Menu Suggestions')}
          </Txt>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          {mealResult ? (
            <>
              <Image source={{ uri: mealResult.uri }} style={styles.photo} />
              <RecognizedList
                result={mealResult.rec}
                mealType={mealType}
                dateISO={dateISO}
                source="photo"
                photoUri={mealResult.uri}
                onReset={() => setMealResult(null)}
                onLogged={() => router.back()}
              />
            </>
          ) : menuResult ? (
            <MenuResults result={menuResult} dateISO={dateISO} mealType={mealType} />
          ) : null}
        </ScrollView>
      </View>
    );
  }

  const barcodeActive = (mode === 'barcode' || (mode === 'menu' && menuSub === 'photo')) && !typing && !busy;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {perm?.granted ? (
        <CameraView
          ref={cam}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: mode === 'menu' ? ['qr'] : ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'] }}
          onBarcodeScanned={
            barcodeActive
              ? (r) => {
                  if (mode === 'barcode') lookup(r.data);
                  else if (/^https?:\/\//i.test(r.data)) {
                    setUrl(r.data);
                    setMenuSub('web');
                  }
                }
              : undefined
          }
        />
      ) : (
        <View style={styles.noCam}>
          <Icon name="camera-off-outline" size={56} color={colors.textMuted} />
          <Txt size={16} color={colors.textSecondary} align="center" style={{ marginTop: 16, marginHorizontal: 32 }} lh={22}>
            {t('scan.needCamera', 'Allow camera access to scan meals, barcodes, labels and menus.')}
          </Txt>
          <PillButton label={t('scan.allowCamera', 'Allow Camera')} style={{ marginTop: 20 }} onPress={requestPerm} />
        </View>
      )}

      {mode === 'barcode' ? <Brackets top={insets.top + 190} height={180} /> : null}
      {mode === 'label' && !label ? <Brackets top={insets.top + 70} height={200} /> : null}

      <View style={[styles.top, { top: insets.top + 8 }]}>
        <TopCircle icon="close" onPress={() => router.back()} />
        <TopCircle icon={torch ? 'flash' : 'flash-off'} onPress={() => setTorch((v) => !v)} />
      </View>

      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Txt size={16} color="#FFFFFF" style={{ marginTop: 12 }}>
            {mode === 'barcode' ? t('scan.lookingUp', 'Looking up product…') : t('scan.analyzing', 'Analyzing…')}
          </Txt>
        </View>
      ) : null}

      <View style={styles.bottomArea}>
        {mode === 'menu' && menuSub === 'photo' ? (
          <View style={styles.menuHint}>
            <Txt size={16} color="#FFFFFF" align="center" lh={21}>
              {t('scan.menuAlign', 'Align and capture the full menu page.\nAvoid glare or shadows.')}
            </Txt>
          </View>
        ) : null}
        {mode === 'meal' || mode === 'menu' ? <TriesRow /> : null}
        <ModeSwitch value={mode} onChange={switchMode} />

        <View style={[styles.panel, { paddingBottom: insets.bottom + 14 }]}>
          {error ? <ErrorNote text={error} style={{ marginTop: 0, marginBottom: 12 }} /> : null}

          {mode === 'meal' ? (
            <>
              <SubSwitch
                options={[
                  { key: 'photo', label: t('scan.photo', 'Photo') },
                  { key: 'hint', label: t('scan.photoHint', 'Photo & Hint') },
                ]}
                value={mealSub}
                onChange={setMealSub}
              />
              {mealSub === 'hint' ? (
                <TextInput
                  value={hint}
                  onChangeText={setHint}
                  placeholder={t('scan.hintPh', 'e.g. "cooked in olive oil", "half portion"')}
                  placeholderTextColor={colors.textMuted}
                  style={styles.hint}
                />
              ) : (
                <Txt size={16} color="#D1D1D6" align="center" lh={22} style={{ marginTop: 18 }}>
                  {t('scan.mealDesc', 'Snap a photo, Meal Scan\nwill log your meal in seconds')}
                </Txt>
              )}
              <View style={styles.controls}>
                <RoundBtn icon="image-multiple-outline" label="Gallery" onPress={() => runMeal('gallery')} />
                <Shutter onPress={() => runMeal('camera')} disabled={busy || !perm?.granted} />
                <RoundBtn
                  icon="help"
                  label="Help"
                  onPress={() =>
                    Alert.alert(
                      t('scan.tipsTitle', 'Tips for best results'),
                      t('scan.tips', '• Shoot from above in good light\n• Fit the whole plate in the frame\n• Use "Photo & Hint" to mention oil, sauces or portion size\n• Review the foods before logging')
                    )
                  }
                />
              </View>
            </>
          ) : null}

          {mode === 'barcode' ? (
            <>
              <Txt size={16} color="#D1D1D6" align="center" lh={22}>
                {t('scan.barcodeDesc', 'Hold at least 16 cm away.\nAvoid glare and shadows.')}
              </Txt>
              <View style={[styles.controls, { justifyContent: 'center' }]}>
                <Touch onPress={() => setTyping(true)} style={styles.typeBtn}>
                  <Icon name="keyboard-outline" size={24} color={colors.accent} />
                  <Txt size={17} color={colors.accent} style={{ marginLeft: 12 }}>
                    {t('scan.typeBarcode', 'Type In Barcode')}
                  </Txt>
                </Touch>
              </View>
            </>
          ) : null}

          {mode === 'label' ? (
            <>
              <LabelTable data={label} />
              {label ? (
                <>
                  <PillButton label={t('scan.createLog', 'Create & Log Custom Food')} style={{ marginTop: 14 }} onPress={createFromLabel} />
                  <PillButton
                    label={t('scan.changeNutrients', 'Change Nutrients')}
                    variant="outline"
                    style={{ marginTop: 10 }}
                    onPress={() => {
                      setPendingLabel(label);
                      router.replace(`/custom-food?label=1&date=${dateISO}&mealType=${mealType}`);
                    }}
                  />
                </>
              ) : (
                <View style={styles.controls}>
                  <RoundBtn icon="image-multiple-outline" label="Gallery" onPress={() => runLabel('gallery')} />
                  <Shutter onPress={() => runLabel('camera')} disabled={busy || !perm?.granted} />
                  <View style={{ width: 48 }} />
                </View>
              )}
            </>
          ) : null}

          {mode === 'menu' ? (
            <>
              <SubSwitch
                options={[
                  { key: 'photo', label: t('scan.photoQr', 'Photo or QR') },
                  { key: 'web', label: t('scan.website', 'Website') },
                ]}
                value={menuSub}
                onChange={setMenuSub}
              />
              {menuSub === 'web' ? (
                <>
                  <TextInput
                    value={url}
                    onChangeText={setUrl}
                    placeholder={t('scan.urlPh', 'Restaurant menu web address')}
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.hint}
                  />
                  <PillButton label={t('scan.analyzeMenu', 'Suggest Dishes')} style={{ marginTop: 14 }} disabled={!url.trim()} onPress={runMenu} />
                </>
              ) : (
                <>
                  <Txt size={15} color="#D1D1D6" align="center" lh={21} style={{ marginTop: 14 }}>
                    {menuShots.length
                      ? t('scan.menuShots', { count: menuShots.length, defaultValue_one: '{{count}} menu photo ready. Add more pages or tap Next.', defaultValue_other: '{{count}} menu photos ready. Add more pages or tap Next.' })
                      : t('scan.menuDesc', "Take one or more menu photos. The app will suggest the best available options based on your diet goals, today's calorie budget, and remaining calories.")}
                  </Txt>
                  <View style={styles.controls}>
                    <RoundBtn icon="image-multiple-outline" label="Gallery" onPress={() => addMenuShot('gallery')} />
                    <Shutter onPress={() => addMenuShot('camera')} disabled={busy || !perm?.granted} />
                    <Touch onPress={runMenu} disabled={!menuShots.length} style={styles.next}>
                      <Txt size={17} color={colors.accent}>
                        {t('scan.next', 'Next')}
                      </Txt>
                    </Touch>
                  </View>
                </>
              )}
            </>
          ) : null}
        </View>
      </View>

      <Sheet visible={typing} onClose={() => setTyping(false)} title={t('scan.typeBarcode', 'Type In Barcode')}>
        <View style={{ padding: 16 }}>
          <TextInput
            value={code}
            onChangeText={(s) => setCode(s.replace(/\D/g, ''))}
            keyboardType="number-pad"
            autoFocus
            placeholder="5901234123457"
            placeholderTextColor={colors.textFaint}
            style={styles.codeInput}
          />
          <PillButton
            label={t('scan.lookUp', 'Look Up')}
            disabled={code.length < 6}
            style={{ marginTop: 16 }}
            onPress={() => {
              setTyping(false);
              scanLock.current = false;
              lookup(code);
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  noCam: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B0B0B' },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  busy: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  bottomArea: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  menuHint: { alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 14 },
  panel: { backgroundColor: PANEL, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: 14, paddingTop: 22, paddingHorizontal: 18 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, marginTop: 22 },
  hint: {
    marginTop: 16,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#5A5A5E',
    color: colors.textPrimary,
    fontSize: 16,
    paddingHorizontal: 14,
  },
  typeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    paddingHorizontal: 26,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  next: { height: 44, paddingHorizontal: 22, borderRadius: 22, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  resultHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingBottom: 6, backgroundColor: colors.topBar },
  photo: { width: '100%', height: 220 },
  codeInput: {
    height: 56,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.accent,
    color: colors.textPrimary,
    fontSize: 22,
    letterSpacing: 2,
    textAlign: 'center',
  },
});
