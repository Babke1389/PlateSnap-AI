import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { DAY_EVENTS } from '../data/events';
import { fmtNum, shortDate } from '../lib/format';
import { useStore } from '../lib/store';
import { colors } from '../theme';
import { Field, num } from '../ui/Field';
import { PillButton } from '../ui/PillButton';
import { ProgressBar } from '../ui/ProgressBar';
import { Sheet } from '../ui/Sheet';
import { WaterPanel } from '../ui/ShortcutsSheet';
import { Icon, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

export type DaySheet = 'water' | 'steps' | 'notes' | 'events' | null;

export function DaySheets({ which, dateISO, onClose }: { which: DaySheet; dateISO: string; onClose: () => void }) {
  const { t } = useTranslation();
  const title =
    which === 'water'
      ? t('dash.water', 'Water')
      : which === 'steps'
        ? t('dash.steps', 'Steps')
        : which === 'notes'
          ? t('dash.notes', 'Notes')
          : t('dash.dayEvents', 'Day Events');
  return (
    <Sheet visible={which !== null} onClose={onClose} title={`${title} · ${shortDate(dateISO)}`}>
      {which === 'water' ? <WaterPanel dateISO={dateISO} onDone={onClose} /> : null}
      {which === 'steps' ? <StepsPanel dateISO={dateISO} onDone={onClose} /> : null}
      {which === 'notes' ? <NotesPanel dateISO={dateISO} onDone={onClose} /> : null}
      {which === 'events' ? <EventsPanel dateISO={dateISO} onDone={onClose} /> : null}
    </Sheet>
  );
}

function StepsPanel({ dateISO, onDone }: { dateISO: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { steps, setSteps, plan } = useStore();
  const [value, setValue] = useState(steps[dateISO] ? String(steps[dateISO]) : '');
  const n = Math.round(num(value));
  return (
    <View style={{ padding: 16 }}>
      <Field label={t('steps.count', 'Steps')} value={value} onChangeText={setValue} keyboardType="numeric" autoFocus notchBg={colors.surface} />
      <ProgressBar value={n} max={plan.stepsGoal} height={8} color={colors.green} style={{ marginTop: 16 }} />
      <Txt size={14} color={colors.textMuted} style={{ marginTop: 8 }}>
        {t('steps.goal', 'Daily goal: {{n}} steps', { n: fmtNum(plan.stepsGoal) })}
      </Txt>
      <Txt size={13} color={colors.textFaint} style={{ marginTop: 6 }} lh={18}>
        {t('steps.hint', 'Steps are tracked separately from exercise and are not added to your calorie budget.')}
      </Txt>
      <PillButton
        label={t('common.save')}
        style={{ marginTop: 16 }}
        onPress={() => {
          setSteps(dateISO, n);
          onDone();
        }}
      />
    </View>
  );
}

function NotesPanel({ dateISO, onDone }: { dateISO: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { dayNotes, setDayNote } = useStore();
  const [text, setText] = useState(dayNotes[dateISO] ?? '');
  useEffect(() => setText(dayNotes[dateISO] ?? ''), [dateISO]);
  return (
    <View style={{ padding: 16 }}>
      <Field
        label={t('notes.label', 'Note for this day')}
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        notchBg={colors.surface}
        placeholder={t('notes.placeholder', 'How did the day go? Anything that explains your numbers?')}
      />
      <View style={{ flexDirection: 'row', marginTop: 16 }}>
        {dayNotes[dateISO] ? (
          <PillButton
            label={t('common.remove')}
            variant="tonal"
            flex
            onPress={() => {
              setDayNote(dateISO, '');
              onDone();
            }}
          />
        ) : null}
        {dayNotes[dateISO] ? <View style={{ width: 12 }} /> : null}
        <PillButton
          label={t('common.save')}
          flex
          onPress={() => {
            setDayNote(dateISO, text.trim());
            onDone();
          }}
        />
      </View>
    </View>
  );
}

function EventsPanel({ dateISO, onDone }: { dateISO: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { dayEvents, toggleDayEvent } = useStore();
  const selected = new Set(dayEvents[dateISO] ?? []);
  return (
    <View>
      <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={styles.grid}>
        {DAY_EVENTS.map((e) => {
          const on = selected.has(e.id);
          return (
            <Touch key={e.id} onPress={() => toggleDayEvent(dateISO, e.id)} style={[styles.event, on && { borderColor: e.color, backgroundColor: 'rgba(255,255,255,0.06)' }]}>
              <Icon name={e.icon} size={26} color={e.color} />
              <Txt size={14} align="center" style={{ marginTop: 6 }} numberOfLines={2}>
                {t(`events.${e.id}`, e.label)}
              </Txt>
              {on ? <Icon name="check-circle" size={18} color={e.color} style={styles.check} /> : null}
            </Touch>
          );
        })}
      </ScrollView>
      <View style={{ paddingHorizontal: 16 }}>
        <PillButton label={t('common.done', 'Done')} onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 10, justifyContent: 'space-between' },
  event: {
    width: '31.5%',
    height: 92,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3A3A3C',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    marginBottom: 8,
  },
  check: { position: 'absolute', top: 6, right: 6 },
});
