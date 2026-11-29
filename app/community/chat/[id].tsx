import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchMessages, MessageRow, sendMessage, subscribeMessages } from '../../../src/community/api';
import { useAuth } from '../../../src/lib/auth';
import { currentLocaleTag } from '../../../src/lib/calories';
import { getErrorMessage } from '../../../src/lib/errors';
import { colors } from '../../../src/theme';
import { AppHeader } from '../../../src/ui/AppHeader';
import { EmptyState } from '../../../src/ui/EmptyState';
import { ErrorNote } from '../../../src/ui/ErrorNote';
import { useKeyboardHeight } from '../../../src/ui/ModalRoot';
import { IconBtn } from '../../../src/ui/Touch';
import { Txt } from '../../../src/ui/Txt';

function stamp(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? d.toLocaleTimeString(currentLocaleTag(), { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString(currentLocaleTag(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function ChatScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const auth = useAuth();
  const me = auth.user?.id;
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const list = useRef<FlatList<MessageRow>>(null);

  useEffect(() => {
    let alive = true;
    fetchMessages(String(id))
      .then((m) => alive && setMessages(m))
      .catch((e) => alive && setError(getErrorMessage(e)))
      .finally(() => alive && setLoading(false));
    const unsub = subscribeMessages(String(id), (m) => setMessages((s) => (s.some((x) => x.id === m.id) ? s : [...s, m])));
    return () => {
      alive = false;
      unsub();
    };
  }, [id]);

  useEffect(() => {
    if (messages.length) setTimeout(() => list.current?.scrollToEnd({ animated: true }), 60);
  }, [messages.length, kb]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    setText('');
    try {
      await sendMessage(String(id), body);
      // Realtime delivers it too; refetch covers projects without realtime.
      const fresh = await fetchMessages(String(id));
      setMessages(fresh);
    } catch (e) {
      setText(body);
      setError(getErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AppHeader title={name ? decodeURIComponent(name) : t('community.chat', 'Chat')} />
      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 12, flexGrow: 1 }}
          ListHeaderComponent={error ? <ErrorNote text={error} style={{ marginBottom: 10 }} /> : null}
          ListEmptyComponent={<EmptyState icon="message-text-outline" text={t('community.sayHi', 'Say hi and cheer each other on!')} />}
          renderItem={({ item: m }) => {
            const mine = m.sender_id === me;
            return (
              <View style={[styles.msgRow, mine ? { justifyContent: 'flex-end' } : null]}>
                <View style={[styles.msg, mine ? styles.mine : styles.theirs]}>
                  <Txt size={16} lh={22}>
                    {m.body}
                  </Txt>
                  <Txt size={11} color={mine ? '#CFE6F2' : colors.textMuted} align="right" style={{ marginTop: 2 }}>
                    {stamp(m.created_at)}
                  </Txt>
                </View>
              </View>
            );
          }}
        />
      )}
      <View style={[styles.inputWrap, { paddingBottom: (kb ? 8 : insets.bottom) + 8 }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('community.typeMessage', 'Message')}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={2000}
          style={styles.input}
        />
        {sending ? <ActivityIndicator color={colors.accent} style={{ width: 48, height: 48 }} /> : <IconBtn name="send" size={28} box={48} color={text.trim() ? colors.accent : colors.textFaint} disabled={!text.trim()} onPress={send} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  msgRow: { flexDirection: 'row', marginVertical: 3 },
  msg: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  mine: { backgroundColor: '#2B5F7B', borderBottomRightRadius: 6 },
  theirs: { backgroundColor: '#262626', borderBottomLeftRadius: 6 },
  inputWrap: { flexDirection: 'row', alignItems: 'flex-end', borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 8, paddingHorizontal: 10, backgroundColor: colors.bg },
  input: { flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, backgroundColor: '#262626', color: colors.textPrimary, fontSize: 16, paddingHorizontal: 16, paddingVertical: 11 },
});
