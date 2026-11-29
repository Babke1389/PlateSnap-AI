import { Advice } from '../data/advice';
import i18n from '../i18n';

// Advice copy lives in the data file in English; translations are looked up
// by id so the library can grow without touching screens.
export function adviceTitle(a: Advice): string {
  return i18n.t(`adviceLib.${a.id}.title`, a.title);
}

export function adviceBody(a: Advice): string[] {
  return a.body.map((p, i) => i18n.t(`adviceLib.${a.id}.body${i}`, p));
}

export function adviceActionLabel(a: Advice): string | undefined {
  return a.action ? i18n.t(`adviceLib.${a.id}.action`, a.action.label) : undefined;
}
