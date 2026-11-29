import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { dailyAdvice, Advice } from '../data/advice';
import { eventById } from '../data/events';
import { recipeOfTheDay } from '../data/recipes';
import { adviceTitle } from '../lib/adviceText';
import { todayISO } from '../lib/calories';
import { fmtNum, kgToDisplay, shortDate } from '../lib/format';
import { completeLogStreak, latestWeight, weighInStreakDays } from '../lib/selectors';
import { useStore } from '../lib/store';
import { DashboardCardId } from '../lib/types';
import { colors } from '../theme';
import { CardTitle, IconCircle, MCard, SectionTitle } from '../ui/Card';
import { Gradient } from '../ui/Gradient';
import { MoreMenu } from '../ui/MoreMenu';
import { PillButton } from '../ui/PillButton';
import { Icon, IconBtn, Link, Touch } from '../ui/Touch';
import { Txt } from '../ui/Txt';

function useHideCard() {
  const { dashboardCards, setDashboardCards } = useStore();
  return (id: DashboardCardId) => setDashboardCards(dashboardCards.map((c) => (c.id === id ? { ...c, visible: false } : c)));
}

function AdviceTile({ a, onPress }: { a: Advice; onPress: () => void }) {
  return (
    <Touch onPress={onPress} style={[styles.tile, { backgroundColor: a.bg }]}>
      <Txt size={13.5} weight="semibold" color={a.fg} lh={17} numberOfLines={3}>
        {adviceTitle(a)}
      </Txt>
      <Txt size={42} style={styles.tileEmoji}>
        {a.emoji}
      </Txt>
    </Touch>
  );
}

export function AdviceSection({ dateISO }: { dateISO: string }) {
  const { t } = useTranslation();
  const { adviceViews, recordAdviceView } = useStore();
  const hide = useHideCard();
  const future = dateISO > todayISO();
  const seen = new Set(adviceViews.map((v) => v.id));
  const picks = dailyAdvice(dateISO, seen);
  const recipe = recipeOfTheDay(dateISO);

  return (
    <View>
      <SectionTitle
        title={t('dash.dailyAdvice', 'My Daily Advice')}
        right={
          <MoreMenu
            items={[
              { label: t('dash.adviceHistory', 'Advice History & Favorites'), onPress: () => router.push('/advice') },
              { label: t('common.hide', 'Hide'), onPress: () => hide('advice') },
            ]}
          />
        }
      />
      {future ? (
        <Txt size={16} color={colors.textSecondary} style={{ paddingHorizontal: 12, paddingBottom: 8 }} lh={22}>
          {t('dash.futureAdvice', 'Personalized insights for future days will be available soon.')}
        </Txt>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }}>
          {picks.slice(0, 2).map((a) => (
            <AdviceTile
              key={a.id}
              a={a}
              onPress={() => {
                recordAdviceView(a.id);
                router.push(`/advice/${a.id}`);
              }}
            />
          ))}
          <Touch onPress={() => router.push(`/recipe/${recipe.id}`)} style={[styles.tile, { backgroundColor: recipe.color }]}>
            <View style={styles.rotd}>
              <Txt size={11} color="#FFFFFF" weight="medium">
                {t('dash.recipeOfDay', 'Recipe of the Day')}
              </Txt>
            </View>
            <Txt size={14} weight="semibold" color="#FFFFFF" lh={17} numberOfLines={3} style={{ marginTop: 6 }}>
              {t(`recipes.${recipe.id}.name`, recipe.name)}
            </Txt>
            <Txt size={40} style={styles.tileEmoji}>
              {recipe.emoji}
            </Txt>
          </Touch>
          {picks.slice(2).map((a) => (
            <AdviceTile
              key={a.id}
              a={a}
              onPress={() => {
                recordAdviceView(a.id);
                router.push(`/advice/${a.id}`);
              }}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

export function CoachIcon({ size = 40 }: { size?: number }) {
  return (
    <Gradient colors={['#2ED3A0', '#4FA3F7', '#A06CF5']} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="creation" size={size * 0.58} color="#FFFFFF" />
    </Gradient>
  );
}

export function CoachCard({ dateISO }: { dateISO: string }) {
  const { t } = useTranslation();
  const hide = useHideCard();
  return (
    <MCard>
      <CardTitle
        title={t('dash.aiCoach', 'AI Coach')}
        left={<CoachIcon />}
        right={
          <MoreMenu
            items={[
              { label: t('dash.coachSettings', 'AI Settings'), onPress: () => router.push('/app-settings?section=ai') },
              { label: t('common.hide', 'Hide'), onPress: () => hide('coach') },
            ]}
          />
        }
      />
      <Txt size={17} style={{ marginTop: 16, marginLeft: 14 }}>
        {t('dash.coachSub', 'Get advice, tips and support')}
      </Txt>
      <View style={styles.btnRow}>
        <PillButton label={t('dash.myAnalysis', 'My Analysis')} variant="outline" flex onPress={() => router.push(`/coach?analyze=${dateISO}`)} />
        <View style={{ width: 16 }} />
        <PillButton label={t('dash.askCoach', 'Ask AI Coach')} flex onPress={() => router.push('/coach')} />
      </View>
    </MCard>
  );
}

export function WeightCard() {
  const { t } = useTranslation();
  const store = useStore();
  const hide = useHideCard();
  const last = latestWeight(store);
  const units = store.profile?.units ?? 'metric';
  const w = last ? kgToDisplay(last.weightKg, units) : null;
  return (
    <MCard>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Icon name="scale-bathroom" size={40} color={colors.accent} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', marginLeft: 16 }}>
          <Txt size={17}>{t('dash.weightLabel', 'Weight:')} </Txt>
          {w ? (
            <>
              <Txt size={25} color={colors.accent}>
                {fmtNum(w.value, 1)}
              </Txt>
              <Txt size={17} color={colors.accent}>
                {' '}
                {w.unit}
              </Txt>
              <Txt size={17}> {t('dash.byDate', 'by {{date}}', { date: shortDate(last!.dateISO) })}</Txt>
            </>
          ) : (
            <Txt size={17} color={colors.textMuted}>
              {t('dash.noWeight', 'no weigh-ins yet')}
            </Txt>
          )}
        </View>
        <MoreMenu
          items={[
            { label: t('dash.weightDetails', 'Weight Details'), onPress: () => router.push('/weight') },
            { label: t('dash.chart', 'Chart'), onPress: () => router.push('/weight?view=chart') },
            { label: t('common.hide', 'Hide'), onPress: () => hide('weight') },
          ]}
        />
      </View>
      <View style={styles.linksRow}>
        <Link label={t('dash.weighIn', 'Weigh-in')} size={17} weight="regular" onPress={() => router.push('/weigh-in')} />
        <Link label={t('dash.weightDetails', 'Weight Details')} size={17} weight="regular" onPress={() => router.push('/weight')} style={{ marginLeft: 24 }} />
        <Link label={t('dash.chart', 'Chart')} size={17} weight="regular" onPress={() => router.push('/weight?view=chart')} style={{ marginLeft: 24 }} />
      </View>
    </MCard>
  );
}

export function PlanCard() {
  const { t } = useTranslation();
  return (
    <MCard onPress={() => router.push('/plan')}>
      <CardTitle title={t('drawer.plan', 'My Weight Goal & Plan')} left={<IconCircle name="bullseye-arrow" color="#8CE3F5" border="#5FB8CC" fill="#16323A" />} />
    </MCard>
  );
}

export function EventsCard({ dateISO, onOpen }: { dateISO: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const { dayEvents } = useStore();
  const hide = useHideCard();
  const events = (dayEvents[dateISO] ?? []).map(eventById).filter(Boolean);
  return (
    <MCard onPress={onOpen}>
      <CardTitle
        title={t('dash.dayEvents', 'Day Events')}
        left={<IconCircle name="calendar-star" color="#F5D76E" border="#B89A3A" fill="#3A3016" />}
        right={
          <MoreMenu
            items={[
              { label: t('dash.addEvent', 'Add Event'), onPress: onOpen },
              { label: t('common.hide', 'Hide'), onPress: () => hide('events') },
            ]}
          />
        }
      />
      {events.length ? (
        <View style={styles.eventRow}>
          {events.map((e) => (
            <View key={e!.id} style={[styles.eventChip, { borderColor: e!.color }]}>
              <Icon name={e!.icon} size={16} color={e!.color} />
              <Txt size={14} style={{ marginLeft: 6 }}>
                {t(`events.${e!.id}`, e!.label)}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
    </MCard>
  );
}

function StreakRow({ icon, color, label, value, unit }: { icon: 'pencil-outline' | 'scale-bathroom'; color: string; label: string; value: number; unit: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.streakRow}>
      <IconCircle name={icon} color={color} size={42} />
      <Txt size={17} color="#E3E3E8" style={{ flex: 1, marginLeft: 18 }} numberOfLines={1}>
        {label}
      </Txt>
      {value > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
          <Txt size={30} color={colors.green}>
            {value}
          </Txt>
          <Txt size={17} color={colors.green}>
            {' '}
            {unit}
          </Txt>
        </View>
      ) : (
        <Txt size={17} color={colors.accent}>
          {t('dash.noStreak', 'no streak')}
        </Txt>
      )}
    </View>
  );
}

export function StreaksCard() {
  const { t } = useTranslation();
  const store = useStore();
  const hide = useHideCard();
  const logStreak = completeLogStreak(store);
  const weighStreak = weighInStreakDays(store);
  const weekly = store.settings.weighInFrequency !== 'daily';
  return (
    <MCard>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Touch onPress={() => router.push('/streaks')} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Txt size={17} weight="medium">
            {t('dash.streaks', 'Streaks')}
          </Txt>
          <Icon name="arrow-right-thin" size={22} color={colors.textPrimary} style={{ marginLeft: 6 }} />
        </Touch>
        <MoreMenu
          items={[
            { label: t('dash.details', 'Details'), onPress: () => router.push('/streaks') },
            { label: t('dash.chart', 'Chart'), onPress: () => router.push('/streaks?view=calendar') },
            { label: t('common.hide', 'Hide'), onPress: () => hide('streaks') },
          ]}
        />
      </View>
      {store.settings.completenessStreakEnabled ? (
        <StreakRow icon="pencil-outline" color={colors.accent} label={t('dash.completeLog', 'Complete Food Log')} value={logStreak} unit={t('dash.dayUnit', { count: logStreak, defaultValue_one: 'day', defaultValue_other: 'days' })} />
      ) : null}
      {store.settings.weighInStreakEnabled ? (
        <StreakRow
          icon="scale-bathroom"
          color={colors.green}
          label={weekly ? t('dash.weighInsWeekly', 'Weigh-ins Weekly') : t('dash.weighInsDaily', 'Weigh-ins Daily')}
          value={weighStreak}
          unit={t('dash.dayUnit', { count: weighStreak, defaultValue_one: 'day', defaultValue_other: 'days' })}
        />
      ) : null}
    </MCard>
  );
}

export function InviteCard() {
  const { t } = useTranslation();
  const { update } = useStore();
  const share = () =>
    Share.share({
      message: t(
        'dash.inviteMessage',
        'I track my meals with PlateSnap AI — snap a photo and it counts calories for you. Join me and let\'s keep each other on track!'
      ),
    }).catch(() => {});
  return (
    <View style={styles.inviteWrap}>
      <Gradient colors={['#FCE9D9', '#F7D9C2']} direction="horizontal" style={styles.invite}>
        <View style={{ flex: 1 }}>
          <Txt size={19} weight="medium" color="#2B1B10" lh={24}>
            {t('dash.inviteTitle', 'Gains feel better\ntogether')}
          </Txt>
          <Touch onPress={share} style={styles.inviteBtn}>
            <Txt size={16} weight="medium" color="#FFFFFF">
              {t('dash.inviteBtn', 'Invite a friend')}
            </Txt>
          </Touch>
        </View>
        <Txt size={54}>🙌</Txt>
        <IconBtn name="close" size={26} color="#9C8A7C" style={styles.inviteClose} onPress={() => update((s) => ({ ...s, inviteDismissed: true }))} />
      </Gradient>
    </View>
  );
}

function hoursMins(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function FastingCard() {
  const { t } = useTranslation();
  const { fasting } = useStore();
  const hide = useHideCard();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!fasting.activeStart) return;
    const id = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, [fasting.activeStart]);
  const target = Number(fasting.protocolId.split(':')[0]) || 16;
  const elapsed = fasting.activeStart ? Date.now() - new Date(fasting.activeStart).getTime() : 0;
  return (
    <MCard onPress={() => router.push('/fasting')}>
      <CardTitle
        title={t('dash.fasting', 'Intermittent Fasting')}
        left={<IconCircle name="timer-sand" color="#F5C242" />}
        right={<MoreMenu items={[{ label: t('common.hide', 'Hide'), onPress: () => hide('fasting') }]} />}
      />
      <Txt size={16} color={colors.textSecondary} style={{ marginTop: 10 }}>
        {fasting.activeStart
          ? t('dash.fastingActive', 'Fasting {{time}} of {{target}} h', { time: hoursMins(elapsed), target })
          : t('dash.fastingIdle', 'Plan {{p}} · tap to start a fast', { p: fasting.protocolId })}
      </Txt>
    </MCard>
  );
}

export function BottomLinksCard() {
  const { t } = useTranslation();
  return (
    <MCard style={{ paddingBottom: 72 }}>
      <View style={styles.linksRow}>
        <Link label={t('dash.timeline', 'Dashboard Timeline')} size={17} weight="regular" onPress={() => router.push('/timelines')} />
        <Link label={t('dash.customize', 'Customize')} size={17} weight="regular" onPress={() => router.push('/customize')} style={{ marginLeft: 24 }} />
      </View>
    </MCard>
  );
}

export function fmtSteps(n: number): string {
  return fmtNum(n);
}

const styles = StyleSheet.create({
  tile: {
    width: 100,
    height: 118,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#77ABD3',
    padding: 8,
    marginHorizontal: 4,
    overflow: 'hidden',
  },
  tileEmoji: { position: 'absolute', right: 6, bottom: 2 },
  rotd: { alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  btnRow: { flexDirection: 'row', marginTop: 20, marginBottom: 4 },
  linksRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: 22, marginBottom: 2, flexWrap: 'wrap' },
  eventRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  eventChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 8,
    marginBottom: 8,
  },
  streakRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  inviteWrap: { marginHorizontal: 8, marginTop: 8, borderRadius: 12, overflow: 'hidden' },
  invite: { flexDirection: 'row', alignItems: 'center', padding: 18, paddingRight: 44, minHeight: 120 },
  inviteBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#22C55E',
    borderRadius: 18,
    paddingHorizontal: 18,
    height: 36,
    justifyContent: 'center',
    marginTop: 14,
  },
  inviteClose: { position: 'absolute', right: 2, top: 2 },
});
