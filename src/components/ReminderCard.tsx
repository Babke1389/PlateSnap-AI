import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { getErrorMessage } from '../lib/errors';
import { useStore } from '../lib/store';
import {
  cancelReminder,
  notificationsSupported,
  requestNotificationPermission,
  scheduleDailyReminder,
} from '../lib/notifications';
import { colors, font, spacing } from '../theme';
import { Button } from './Button';
import { Card } from './Card';
import { InlineTimePicker, TimeValue } from './InlineTimePicker';
import { TextField } from './TextField';

function to24Hour(value: TimeValue): { hour: number; minute: number } {
  let hour = value.hour12 % 12;
  if (value.period === 'PM') hour += 12;
  return { hour, minute: value.minute };
}

function formatTime(hour: number, minute: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? 'AM' : 'PM';
  return `${h}:${String(minute).padStart(2, '0')} ${ampm}`;
}

export function ReminderCard() {
  const { t } = useTranslation();
  const { reminders, addReminder, removeReminder, updateReminder } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState('');
  const [time, setTime] = useState<TimeValue>({ hour12: 9, minute: 0, period: 'AM' });
  const [saving, setSaving] = useState(false);

  const canSave = label.trim().length > 0;

  const onAdd = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(t('reminders.notificationsOffTitle'), t('reminders.notificationsOffMessage'));
        return;
      }
      const { hour: h, minute: m } = to24Hour(time);
      const notificationId = await scheduleDailyReminder(label.trim(), h, m);
      addReminder({ label: label.trim(), hour: h, minute: m, enabled: true, notificationId });
      setLabel('');
      setShowForm(false);
    } catch (err) {
      Alert.alert(t('reminders.couldNotSetTitle'), getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onToggle = async (id: string, enabled: boolean) => {
    const reminder = reminders.find((r) => r.id === id);
    if (!reminder) return;
    if (enabled) {
      const granted = await requestNotificationPermission();
      if (!granted) return;
      const notificationId = await scheduleDailyReminder(reminder.label, reminder.hour, reminder.minute);
      updateReminder(id, { enabled: true, notificationId });
    } else {
      if (reminder.notificationId) await cancelReminder(reminder.notificationId);
      updateReminder(id, { enabled: false, notificationId: null });
    }
  };

  const onDelete = (id: string) => {
    const reminder = reminders.find((r) => r.id === id);
    if (reminder?.notificationId) cancelReminder(reminder.notificationId);
    removeReminder(id);
  };

  if (!notificationsSupported) {
    return (
      <Card>
        <View style={styles.header}>
          <Text style={styles.title}>{t('reminders.title')}</Text>
        </View>
        <View style={styles.unsupportedRow}>
          <Ionicons name="information-circle-outline" size={18} color={colors.textFaint} />
          <Text style={styles.emptyText}>{t('reminders.notSupportedBody')}</Text>
        </View>
      </Card>
    );
  }

  return (
    <Card>
      <View style={styles.header}>
        <Text style={styles.title}>{t('reminders.title')}</Text>
        <Pressable onPress={() => setShowForm((v) => !v)}>
          <Ionicons name={showForm ? 'close' : 'add-circle-outline'} size={22} color={colors.lime} />
        </Pressable>
      </View>

      {reminders.length === 0 && !showForm ? (
        <Text style={styles.emptyText}>{t('reminders.noneYet')}</Text>
      ) : (
        reminders.map((r) => (
          <View key={r.id} style={styles.row}>
            <Ionicons name="notifications-outline" size={18} color={colors.textFaint} />
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <Text style={styles.rowLabel}>{r.label}</Text>
              <Text style={styles.rowTime}>{t('reminders.dailyAt', { time: formatTime(r.hour, r.minute) })}</Text>
            </View>
            <Switch
              value={r.enabled}
              onValueChange={(v) => onToggle(r.id, v)}
              trackColor={{ false: colors.cardAlt, true: colors.lime }}
              thumbColor="#fff"
            />
            <Pressable onPress={() => onDelete(r.id)} style={{ marginLeft: spacing.sm, padding: 4 }}>
              <Ionicons name="trash-outline" size={16} color={colors.red} />
            </Pressable>
          </View>
        ))
      )}

      {showForm ? (
        <View style={{ marginTop: spacing.md }}>
          <TextField
            label={t('reminders.remindMeTo')}
            placeholder={t('reminders.remindPlaceholder')}
            value={label}
            onChangeText={setLabel}
          />
          <Text style={styles.label}>{t('common.time')}</Text>
          <InlineTimePicker value={time} onChange={setTime} />
          <Button label={t('reminders.saveReminder')} onPress={onAdd} disabled={!canSave} loading={saving} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  title: { color: colors.textPrimary, fontWeight: '700', fontSize: font.size.md },
  emptyText: { color: colors.textFaint, fontSize: font.size.sm, flex: 1 },
  unsupportedRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowLabel: { color: colors.textPrimary, fontWeight: '600', fontSize: font.size.sm },
  rowTime: { color: colors.textFaint, fontSize: font.size.xs, marginTop: 2 },
  label: {
    color: colors.textSecondary,
    fontSize: font.size.sm,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
});
