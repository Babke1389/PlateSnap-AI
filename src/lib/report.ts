import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import i18n from '../i18n';
import { addDaysISO } from './calories';
import { fmtNum, longDate } from './format';
import { getEffectiveTargets, NUTRIENT_META } from './nutrients';
import { budgetForDate, dayTotals, exerciseCalories, MEAL_TYPES, mealsOn } from './selectors';
import { AppState } from './types';

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

// Printable food log for one or more days (Day Food Report / Professional Connect).
export function reportHtml(state: AppState, endISO: string, days: number): string {
  const t = (k: string, d: string, o?: Record<string, unknown>) => i18n.t(k, d, o ?? {}) as string;
  const eff = getEffectiveTargets(state.targets, state.customGoals);
  const dates = Array.from({ length: days }, (_, i) => addDaysISO(endISO, -(days - 1 - i)));
  const name = state.profile?.name ? esc(state.profile.name) : '';
  const sections = dates
    .map((d) => {
      const meals = mealsOn(state, d);
      const tot = dayTotals(state, d);
      const rows = MEAL_TYPES.map((mt) => {
        const items = meals.filter((m) => (m.mealType ?? 'snack') === mt);
        if (!items.length) return '';
        return `<tr class="meal"><td colspan="5">${esc(t(`mealType.${mt}`, mt))}</td></tr>${items
          .map(
            (m) =>
              `<tr><td>${esc(m.description)}${m.servingLabel ? ` <span class="muted">(${fmtNum(m.servings ?? 1, 2)} × ${esc(m.servingLabel)})</span>` : ''}</td><td>${fmtNum(m.calories)}</td><td>${fmtNum(m.proteinG, 1)}</td><td>${fmtNum(m.carbsG, 1)}</td><td>${fmtNum(m.fatG, 1)}</td></tr>`
          )
          .join('')}`;
      }).join('');
      const micro = (['fiberG', 'sugarG', 'sodiumMg', 'potassiumMg', 'calciumMg', 'ironMg', 'vitaminCMg', 'vitaminDMcg'] as const)
        .filter((k) => tot.micros[k] !== undefined)
        .map((k) => `${esc(t(`nutrients.${k}`, NUTRIENT_META[k].label))}: ${fmtNum(tot.micros[k] ?? 0, 1)} ${NUTRIENT_META[k].unit}`)
        .join(' · ');
      return `<h2>${esc(longDate(d))}</h2>
<p class="muted">${t('report.budget', 'Budget')}: ${fmtNum(budgetForDate(state, d))} · ${t('report.exercise', 'Exercise')}: ${fmtNum(exerciseCalories(state, d))} ${t('report.cals', 'cals')}${state.completedDays.includes(d) ? ` · ✓ ${t('report.complete', 'complete log')}` : ''}</p>
${meals.length ? `<table><tr><th>${t('report.food', 'Food')}</th><th>${t('report.cals', 'cals')}</th><th>P</th><th>C</th><th>F</th></tr>${rows}<tr class="total"><td>${t('report.total', 'Total')}</td><td>${fmtNum(tot.calories)}</td><td>${fmtNum(tot.proteinG, 1)}</td><td>${fmtNum(tot.carbsG, 1)}</td><td>${fmtNum(tot.fatG, 1)}</td></tr></table>` : `<p class="muted">${t('report.noFood', 'No food logged.')}</p>`}
${micro ? `<p class="micro">${micro}</p>` : ''}
${state.dayNotes[d] ? `<p class="note">📝 ${esc(state.dayNotes[d])}</p>` : ''}`;
    })
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:#1b1b1b;margin:28px;font-size:12px}
h1{font-size:22px;margin:0 0 4px} h2{font-size:15px;margin:22px 0 4px;border-bottom:2px solid #6BB6DB;padding-bottom:3px}
table{width:100%;border-collapse:collapse;margin-top:6px} td,th{padding:4px 6px;border-bottom:1px solid #e6e6e6;text-align:right}
td:first-child,th:first-child{text-align:left} th{background:#f3f6f8;font-weight:600}
tr.meal td{background:#fafafa;font-weight:600;color:#3d6b85} tr.total td{font-weight:700;border-top:2px solid #999}
.muted{color:#777}.micro{color:#444;margin-top:6px}.note{background:#fff8e6;padding:6px 8px;border-radius:6px}
</style></head><body>
<h1>PlateSnap AI — ${t('report.title', 'Food Log Report')}</h1>
<p class="muted">${name ? name + ' · ' : ''}${esc(longDate(dates[0]))}${days > 1 ? ' – ' + esc(longDate(endISO)) : ''}</p>
<p class="muted">${t('report.targets', 'Daily targets')}: ${fmtNum(eff.calories)} ${t('report.cals', 'cals')} · P ${fmtNum(eff.proteinG)} g · C ${fmtNum(eff.carbsG)} g · F ${fmtNum(eff.fatG)} g</p>
${sections}
</body></html>`;
}

export async function shareReportPdf(state: AppState, endISO: string, days: number): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: reportHtml(state, endISO, days) });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: i18n.t('report.title', 'Food Log Report'), UTI: 'com.adobe.pdf' });
  } else {
    await Print.printAsync({ uri });
  }
}
