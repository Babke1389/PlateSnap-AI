import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, ScrollView, Share, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { CoachIcon } from '../src/dashboard/Cards';
import { addDaysISO, todayISO } from '../src/lib/calories';
import { askCoach, reviewDayPrompt } from '../src/lib/coach';
import { getErrorMessage } from '../src/lib/errors';
import { useSelectedDate } from '../src/lib/selectedDate';
import { useStore } from '../src/lib/store';
import { CoachMessage } from '../src/lib/types';
import { useVoiceInput } from '../src/lib/useVoice';
import { colors } from '../src/theme';
import { AppHeader } from '../src/ui/AppHeader';
import { ErrorNote } from '../src/ui/ErrorNote';
import { Gradient } from '../src/ui/Gradient';
import { useKeyboardHeight } from '../src/ui/ModalRoot';
import { MoreMenu, PopupMenu } from '../src/ui/MoreMenu';
import { PillButton } from '../src/ui/PillButton';
import { Icon, IconBtn, Link, Touch } from '../src/ui/Touch';
import { Txt } from '../src/ui/Txt';

interface Suggestion {
  key: string;
  text: string;
  emoji: string;
  bg: string;
}

function HelloText({ text, width }: { text: string; width: number }) {
  const id = 'hello' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const size = Math.min(40, Math.max(24, (width - 40) / Math.max(text.length * 0.56, 1)));
  return (
    <Svg width={width} height={size * 1.4}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#14D6B0" />
          <Stop offset="1" stopColor="#3D8BF2" />
        </LinearGradient>
      </Defs>
      <SvgText x={width / 2} y={size * 1.05} fontSize={size} fontWeight="600" textAnchor="middle" fill={`url(#${id})`}>
        {text}
      </SvgText>
    </Svg>
  );
}

// Minimal markdown: "- " bullets, "### " headings and **bold**.
function RichText({ text, color }: { text: string; color: string }) {
  const lines = text.split('\n');
  const inline = (s: string, key: string) => {
    const parts = s.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
    return parts.map((p, i) =>
      p.startsWith('**') && p.endsWith('**') ? (
        <Txt key={`${key}-${i}`} size={16} weight="semibold" color={color} lh={23}>
          {p.slice(2, -2)}
        </Txt>
      ) : (
        <Txt key={`${key}-${i}`} size={16} color={color} lh={23}>
          {p}
        </Txt>
      )
    );
  };
  return (
    <View>
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <View key={i} style={{ height: 8 }} />;
        const bullet = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
        const heading = line.match(/^#{1,4}\s+(.*)$/);
        if (heading) {
          return (
            <Txt key={i} size={16} weight="bold" color={color} lh={23} style={{ marginTop: 2 }}>
              {heading[1].replace(/\*\*/g, '')}
            </Txt>
          );
        }
        if (bullet) {
          const num = line.trim().match(/^(\d+)[.)]/);
          return (
            <View key={i} style={{ flexDirection: 'row', marginTop: 2 }}>
              <Txt size={16} color={color} lh={23} style={{ width: num ? 22 : 16 }}>
                {num ? `${num[1]}.` : '•'}
              </Txt>
              <Txt size={16} color={color} lh={23} style={{ flex: 1 }}>
                {inline(bullet[1], `b${i}`)}
              </Txt>
            </View>
          );
        }
        return (
          <Txt key={i} size={16} color={color} lh={23}>
            {inline(line, `l${i}`)}
          </Txt>
        );
      })}
    </View>
  );
}

export default function CoachScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ analyze?: string; q?: string }>();
  const store = useStore();
  const { dateISO: selected } = useSelectedDate();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(false);
  const [plusAnchor, setPlusAnchor] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const plusRef = useRef<View>(null);
  const listRef = useRef<FlatList<CoachMessage>>(null);
  const handledParam = useRef(false);
  const voiceSend = useRef(false);
  const messages = store.coachMessages;
  const triesLeft = store.aiTriesLeft('coach');
  const name = store.profile?.name?.trim();

  const ask = async (history: { role: 'user' | 'assistant'; text: string }[], contextDate: string) => {
    setBusy(true);
    setError(null);
    try {
      const answer = await askCoach(store, contextDate, history);
      store.addCoachMessage('assistant', answer);
      store.recordAiUse('coach');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const send = (text: string, contextDate = selected) => {
    const q = text.trim();
    if (!q || busy) return;
    if (!store.settings.aiCoachEnabled) {
      setError(t('coach.disabled', 'AI Coach is turned off. You can turn it on in App Settings → AI Settings.'));
      return;
    }
    if (store.aiTriesLeft('coach') <= 0) {
      setLimitHit(true);
      return;
    }
    setInput('');
    setLimitHit(false);
    store.addCoachMessage('user', q);
    ask([...messages.map((m) => ({ role: m.role, text: m.text })), { role: 'user', text: q }], contextDate);
  };

  const retry = () => {
    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    if (!history.length || history[history.length - 1].role !== 'user') return;
    if (store.aiTriesLeft('coach') <= 0) {
      setLimitHit(true);
      return;
    }
    ask(history, selected);
  };

  const voice = useVoiceInput((text) => {
    if (voiceSend.current) send(text);
    else setInput((s) => (s ? `${s} ${text}` : text));
  });

  useEffect(() => {
    if (handledParam.current) return;
    handledParam.current = true;
    if (params.analyze) send(reviewDayPrompt(params.analyze, todayISO()), params.analyze);
    else if (params.q) setInput(params.q);
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (messages.length) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  }, [messages.length, busy, error, limitHit]);

  const suggestions: Suggestion[] = [
    { key: 'redflags', text: t('coach.s.redFlags', 'What are diet plan red flags?'), emoji: '🚩', bg: '#F3E3E7' },
    { key: 'stick', text: t('coach.s.stick', 'How do I stick to my diet?'), emoji: '🍽️', bg: '#F7EBD8' },
    { key: 'dinner', text: t('coach.s.dinner', 'What should I eat for dinner with what I have left?'), emoji: '🥗', bg: '#E2F2E4' },
    { key: 'protein', text: t('coach.s.protein', 'How can I get more protein without extra calories?'), emoji: '🍗', bg: '#E1EDF7' },
    { key: 'plateau', text: t('coach.s.plateau', "Why isn't my weight going down?"), emoji: '⚖️', bg: '#ECE4F7' },
    { key: 'snacks', text: t('coach.s.snacks', 'Give me healthy snack ideas under 200 calories'), emoji: '🍎', bg: '#F9E6DC' },
  ];

  const analysisCard = (
    <Touch onPress={() => send(reviewDayPrompt(selected, todayISO()))} style={styles.analysis}>
      <Txt size={20} weight="medium" color="#5BC4DD" align="center" style={{ marginTop: 14 }}>
        {t('coach.analysis', 'Analysis')}
      </Txt>
      <View style={styles.scope}>
        <Icon name="microscope" size={50} color="#3A8EA6" />
      </View>
      <View style={styles.analysisFoot}>
        <Txt size={17} color="#5BC4DD">
          {t('coach.reviewDay', 'Review Day')}
        </Txt>
      </View>
    </Touch>
  );

  const cards = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 12 }}>
      {analysisCard}
      {suggestions.map((s) => (
        <Touch key={s.key} onPress={() => send(s.text)} style={[styles.card, { backgroundColor: s.bg }]}>
          <Txt size={18} weight="medium" color="#1C1C1E" lh={23} numberOfLines={3}>
            {s.text}
          </Txt>
          <Txt size={64} style={styles.cardEmoji}>
            {s.emoji}
          </Txt>
        </Touch>
      ))}
    </ScrollView>
  );

  const chips = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}>
      <Touch onPress={() => send(reviewDayPrompt(selected, todayISO()))} style={[styles.chip, { borderColor: '#2E6A73' }]}>
        <Icon name="microscope" size={18} color="#5BC4DD" />
        <Txt size={15} color="#5BC4DD" style={{ marginLeft: 6 }}>
          {t('coach.reviewDay', 'Review Day')}
        </Txt>
      </Touch>
      {suggestions.map((s) => (
        <Touch key={s.key} onPress={() => send(s.text)} style={styles.chip}>
          <Txt size={15} numberOfLines={1}>
            {s.emoji} {s.text}
          </Txt>
        </Touch>
      ))}
    </ScrollView>
  );

  const footer = (
    <View>
      {busy ? (
        <View style={styles.assistantRow}>
          <CoachIcon size={30} />
          <View style={[styles.bubble, styles.bubbleAi, { flexDirection: 'row', alignItems: 'center' }]}>
            <ActivityIndicator color={colors.accent} />
            <Txt size={15} color={colors.textMuted} style={{ marginLeft: 10 }}>
              {t('coach.thinking', 'Thinking…')}
            </Txt>
          </View>
        </View>
      ) : null}
      {error ? (
        <View style={{ paddingHorizontal: 16, marginTop: 6 }}>
          <ErrorNote text={error} />
          {messages.length && messages[messages.length - 1].role === 'user' ? <Link label={t('coach.retry', 'Try again')} onPress={retry} style={{ marginTop: 8, alignSelf: 'flex-start' }} /> : null}
        </View>
      ) : null}
      {limitHit ? (
        <View style={styles.limit}>
          <Txt size={16} weight="medium">
            {t('coach.limitTitle', "You've used today's free questions")}
          </Txt>
          <Txt size={15} color={colors.textSecondary} lh={21} style={{ marginTop: 6 }}>
            {t('coach.limitText', 'Free accounts get {{n}} AI Coach questions per day. Go Premium for unlimited coaching, or come back tomorrow.', { n: 3 })}
          </Txt>
          <PillButton label={t('premium.go', 'Go Premium')} style={{ marginTop: 12, alignSelf: 'flex-start' }} onPress={() => router.push('/paywall')} />
        </View>
      ) : null}
    </View>
  );

  const typing = input.trim().length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader
        center={
          <View style={styles.titleRow}>
            <CoachIcon size={38} />
            <Txt size={22} weight="medium" style={{ marginLeft: 12 }} numberOfLines={1}>
              {t('dash.aiCoach', 'AI Coach')}
            </Txt>
          </View>
        }
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {!store.isPro ? (
              <Touch onPress={() => router.push('/paywall')}>
                <Gradient colors={['#F2545B', '#C631D8', '#8B3DF0']} direction="horizontal" style={styles.badge}>
                  <Txt size={17} weight="medium" color="#FFFFFF">
                    ✦{triesLeft}
                  </Txt>
                </Gradient>
              </Touch>
            ) : null}
            <MoreMenu
              color={colors.textPrimary}
              items={[
                {
                  label: t('coach.newChat', 'New Chat'),
                  onPress: () => {
                    store.update((s) => ({ ...s, coachMessages: [] }));
                    setError(null);
                    setLimitHit(false);
                  },
                },
                { label: t('coach.settings', 'AI Settings'), onPress: () => router.push('/app-settings?section=ai') },
                { label: t('common.help', 'Help'), onPress: () => router.push('/help?topic=coach') },
              ]}
            />
          </View>
        }
      />
      <View style={styles.divider} />

      {messages.length === 0 && !busy ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: kb ? 'flex-start' : 'space-between' }}>
          <View style={[styles.hello, kb ? { paddingTop: 30, flex: 0 } : null]}>
            <HelloText text={name ? t('coach.helloName', 'Hello, {{name}}', { name }) : t('coach.hello', 'Hello!')} width={width} />
            {!kb ? (
              <Txt size={18} color={colors.textSecondary} align="center" style={{ marginTop: 6 }}>
                {t('coach.howHelp', 'How can I help you today?')}
              </Txt>
            ) : null}
          </View>
          <View style={{ paddingVertical: 18 }}>{cards}</View>
          {footer}
        </ScrollView>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingVertical: 12 }}
          ListFooterComponent={footer}
          renderItem={({ item: m }) =>
            m.role === 'user' ? (
              <Touch feedback="none" onLongPress={() => Share.share({ message: m.text }).catch(() => {})} style={styles.userRow}>
                <View style={[styles.bubble, styles.bubbleUser]}>
                  <Txt size={16} lh={23}>
                    {m.text}
                  </Txt>
                </View>
              </Touch>
            ) : (
              <Touch feedback="none" onLongPress={() => Share.share({ message: m.text }).catch(() => {})} style={styles.assistantRow}>
                <CoachIcon size={30} />
                <View style={[styles.bubble, styles.bubbleAi]}>
                  <RichText text={m.text} color={colors.textPrimary} />
                </View>
              </Touch>
            )
          }
        />
      )}

      {messages.length > 0 ? chips : null}

      <View style={[styles.inputWrap, { paddingBottom: (kb ? 6 : insets.bottom) + 4 }]}>
        <View style={styles.inputRow}>
          {!typing ? (
            <View ref={plusRef} collapsable={false}>
              <IconBtn
                name="plus"
                size={30}
                box={48}
                color={colors.textSecondary}
                style={styles.plus}
                onPress={() => plusRef.current?.measureInWindow((x, y, w, h) => setPlusAnchor({ x, y, w, h }))}
              />
            </View>
          ) : null}
          <View style={[styles.inputPill, typing && { marginLeft: 4 }]}>
            <TextInput
              value={voice.recording ? '' : input}
              onChangeText={setInput}
              placeholder={
                voice.recording
                  ? t('coach.listening', 'Listening… {{s}}s', { s: voice.seconds })
                  : voice.busy
                    ? t('coach.transcribing', 'Transcribing…')
                    : t('coach.placeholder', 'Write your question')
              }
              placeholderTextColor={voice.recording ? colors.accent : colors.textMuted}
              style={styles.input}
              multiline
              maxLength={1000}
              editable={!voice.recording}
            />
            <IconBtn
              name={voice.recording && !voiceSend.current ? 'stop-circle-outline' : 'microphone-outline'}
              size={26}
              box={44}
              color={voice.recording && !voiceSend.current ? colors.red : colors.textMuted}
              onPress={() => {
                voiceSend.current = false;
                voice.toggle();
              }}
            />
          </View>
          {typing ? (
            <IconBtn name="send" size={32} box={52} color={colors.accent} disabled={busy} onPress={() => send(input)} />
          ) : (
            <Touch
              onPress={() => {
                voiceSend.current = true;
                voice.toggle();
              }}
              style={[styles.voiceBtn, voice.recording && voiceSend.current && { backgroundColor: colors.red }]}
            >
              {voice.busy ? <ActivityIndicator color="#FFFFFF" /> : <Icon name={voice.recording && voiceSend.current ? 'stop' : 'waveform'} size={30} color="#FFFFFF" />}
            </Touch>
          )}
        </View>
        {voice.error ? (
          <Txt size={13} color={colors.red} align="center" style={{ marginTop: 6 }}>
            {voice.error}
          </Txt>
        ) : null}
        {!store.settings.coachDisclaimerDismissed ? (
          <View style={styles.disclaimer}>
            <Txt size={15} color={colors.textSecondary}>
              {t('coach.mistakes', 'AI Coach can make mistakes.')}{' '}
            </Txt>
            <Link label={t('coach.gotIt', 'Got it')} size={15} weight="regular" onPress={() => store.updateSettings({ coachDisclaimerDismissed: true })} />
          </View>
        ) : null}
      </View>

      <PopupMenu
        anchor={plusAnchor}
        onClose={() => setPlusAnchor(null)}
        items={[
          { label: t('coach.plus.today', 'Review Today'), onPress: () => send(reviewDayPrompt(todayISO(), todayISO()), todayISO()) },
          {
            label: t('coach.plus.yesterday', 'Review Yesterday'),
            onPress: () => {
              const y = addDaysISO(todayISO(), -1);
              send(reviewDayPrompt(y, todayISO()), y);
            },
          },
          { label: t('coach.plus.meal', 'Suggest a Meal for What I Have Left'), onPress: () => send(t('coach.plus.mealQ', 'Suggest a meal that fits the calories and macros I have left today.')) },
          { label: t('coach.plus.tomorrow', "Plan Tomorrow's Meals"), onPress: () => send(t('coach.plus.tomorrowQ', 'Plan a full day of meals for tomorrow that fits my budget and macro targets.')) },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 6 },
  badge: { height: 38, minWidth: 64, paddingHorizontal: 12, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  divider: { height: 1, backgroundColor: '#2E2E2E' },
  hello: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 40 },
  analysis: { width: 208, height: 208, borderRadius: 18, backgroundColor: '#1E4A51', borderWidth: 3, borderColor: '#2C6670', marginRight: 12, overflow: 'hidden', alignItems: 'center' },
  scope: { width: 92, height: 92, borderRadius: 46, backgroundColor: '#A8F0FA', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  analysisFoot: { position: 'absolute', left: 4, right: 4, bottom: 4, height: 54, backgroundColor: '#0E0E0E', alignItems: 'center', justifyContent: 'center', borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  card: { width: 208, height: 208, borderRadius: 18, padding: 16, marginRight: 12, overflow: 'hidden' },
  cardEmoji: { position: 'absolute', right: 16, bottom: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', height: 38, borderRadius: 19, borderWidth: 1, borderColor: '#3A3A3C', paddingHorizontal: 14, marginRight: 8, maxWidth: 300 },
  userRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 12, paddingLeft: 56, marginVertical: 6 },
  assistantRow: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 12, paddingRight: 28, marginVertical: 6 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleUser: { backgroundColor: '#25475B', borderBottomRightRadius: 6 },
  bubbleAi: { backgroundColor: colors.surface, borderTopLeftRadius: 6, marginLeft: 8, flexShrink: 1 },
  limit: { margin: 16, padding: 16, borderRadius: 14, backgroundColor: colors.surface },
  inputWrap: { borderTopWidth: 1, borderTopColor: '#2E2E2E', paddingTop: 10, backgroundColor: colors.bg },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 10 },
  plus: { backgroundColor: '#2A2A2A', borderRadius: 24, marginRight: 8, marginBottom: 2 },
  inputPill: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', minHeight: 52, borderRadius: 26, backgroundColor: '#262626', paddingLeft: 18, paddingRight: 4 },
  input: { flex: 1, color: colors.textPrimary, fontSize: 17, paddingVertical: 13, maxHeight: 130 },
  voiceBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#6CB5DE', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  disclaimer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10 },
});
