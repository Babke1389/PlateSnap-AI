import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { getErrorMessage } from '../lib/errors';
import { recognizeText, Recognition } from '../lib/recognize';
import { useStore } from '../lib/store';
import { MealType } from '../lib/types';
import { useVoiceInput } from '../lib/useVoice';
import { colors } from '../theme';
import { ErrorNote } from '../ui/ErrorNote';
import { GoPremium } from '../ui/GoPremium';
import { PillButton } from '../ui/PillButton';
import { Icon, Link, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';
import { RecognizedList } from './RecognizedList';

let exampleDismissed = false;

export function DescribePanel({
  mealType,
  dateISO,
  autoVoice,
  initialText,
}: {
  mealType: MealType;
  dateISO: string;
  autoVoice?: boolean;
  initialText?: string;
}) {
  const { t } = useTranslation();
  const { aiTriesLeft, recordAiUse, isPro } = useStore();
  const [text, setText] = useState(initialText ?? '');
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Recognition | null>(null);
  const [usedVoice, setUsedVoice] = useState(false);
  const [showExample, setShowExample] = useState(!exampleDismissed);
  const tries = aiTriesLeft('scan');

  const voice = useVoiceInput((spoken) => {
    setUsedVoice(true);
    setText((cur) => (cur.trim() ? `${cur.trim()} ${spoken}` : spoken));
  });

  useEffect(() => {
    if (autoVoice) voice.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recognize = async () => {
    if (!text.trim()) return;
    if (tries <= 0) {
      router.push('/paywall');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await recognizeText(text.trim());
      recordAiUse('scan');
      setResult(r);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <RecognizedList
        result={result}
        mealType={mealType}
        dateISO={dateISO}
        source={usedVoice ? 'voice' : 'text'}
        onReset={() => {
          setResult(null);
          setText('');
        }}
        onLogged={() => router.back()}
      />
    );
  }

  return (
    <View style={{ padding: 16 }}>
      <Txt size={17} weight="medium" color="#E3E3E8">
        {t('describe.title', 'What did you eat?')}
      </Txt>
      <View style={[styles.box, focused && styles.boxFocused]}>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          autoFocus={!autoVoice}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={voice.recording ? t('describe.listening', 'Listening…') : ''}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        <Touch onPress={voice.toggle} style={[styles.mic, voice.recording && styles.micOn]} hitSlop={8} accessibilityLabel="Voice">
          {voice.busy ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Icon name={voice.recording ? 'stop' : 'microphone-outline'} size={26} color={voice.recording ? '#FFFFFF' : colors.textSecondary} />
          )}
        </Touch>
        {voice.recording ? (
          <View style={styles.rec}>
            <View style={styles.recDot} />
            <Txt size={13} color={colors.red}>
              {`0:${String(voice.seconds).padStart(2, '0')}`}
            </Txt>
          </View>
        ) : null}
      </View>
      {showExample ? (
        <View style={styles.example}>
          <Txt size={14} color={colors.textMuted} style={{ flex: 1 }} lh={19}>
            {t('describe.example', 'Example: Medium banana, a slice of wheat toast with peanut butter, and coffee with milk')}
          </Txt>
          <Link
            label={t('describe.gotIt', 'Got it')}
            size={15}
            onPress={() => {
              exampleDismissed = true;
              setShowExample(false);
            }}
            style={{ marginLeft: 12 }}
          />
        </View>
      ) : null}
      {voice.error ? <ErrorNote text={voice.error} /> : null}
      {error ? <ErrorNote text={error} /> : null}
      <PillButton
        label={t('describe.recognize', 'Recognize & Log')}
        size="lg"
        loading={busy}
        disabled={!text.trim() || voice.recording}
        onPress={recognize}
        style={{ marginTop: 18 }}
      />
      {!isPro ? (
        <View style={styles.tries}>
          <Txt size={17} style={{ flex: 1 }}>
            {t('describe.triesLeft', 'Remaining tries: {{n}}', { n: Math.max(tries, 0) })}
          </Txt>
          <GoPremium />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: 12,
    minHeight: 124,
    borderWidth: 1.5,
    borderColor: '#5A5A5E',
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 48,
  },
  boxFocused: { borderColor: colors.accent, borderWidth: 2 },
  input: { color: colors.textPrimary, fontSize: 17, textAlignVertical: 'top', minHeight: 60, padding: 0 },
  mic: { position: 'absolute', right: 8, bottom: 6, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  micOn: { backgroundColor: colors.red },
  rec: { position: 'absolute', left: 14, bottom: 16, flexDirection: 'row', alignItems: 'center' },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red, marginRight: 6 },
  example: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 10 },
  tries: { flexDirection: 'row', alignItems: 'center', marginTop: 22 },
});
